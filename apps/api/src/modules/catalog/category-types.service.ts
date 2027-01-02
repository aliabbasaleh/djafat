import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CATEGORY_GROUPS, categoryKeyOf, placeNameKey, tidyPlaceName } from '@djafat/core';
import { AuditService } from '../../common/audit/audit.service';
import { PrismaService } from '../../infra/prisma/prisma.service';
import type { CreateCategoryTypeInput, UpdateCategoryTypeInput } from './dto/category-type.schema';

/** A category as the restaurants' list offers it. */
export interface CategoryTypeDto {
  readonly key: string;
  readonly label: string;
  /** A key of `CATEGORY_GROUPS`. */
  readonly group: string;
  /** A key of `CATEGORY_ICON_CHOICES`. */
  readonly icon: string;
}

/** The admin console's view: the hidden ones too, and how many restaurants have dishes in it. */
export interface CategoryTypeAdminDto extends CategoryTypeDto {
  readonly active: boolean;
  readonly restaurantCount: number;
}

const ROW = {
  id: true,
  key: true,
  label: true,
  groupKey: true,
  icon: true,
  sortOrder: true,
  active: true,
} as const;
type Row = Prisma.CategoryTypeGetPayload<{ select: typeof ROW }>;

const exists = () =>
  new ConflictException({
    code: 'CATEGORY_EXISTS',
    message: 'Une catégorie porte déjà ce nom. Si elle est masquée, proposez-la de nouveau.',
  });

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

const groupRank = (key: string) => CATEGORY_GROUPS.findIndex((group) => group.key === key);

/** The pickers' order: by group, then the reference order, then by name (an admin's own come last). */
function inOrder(a: Row, b: Row): number {
  return (
    groupRank(a.groupKey) - groupRank(b.groupKey) ||
    a.sortOrder - b.sortOrder ||
    a.label.localeCompare(b.label, 'fr')
  );
}

const toDto = (row: Row): CategoryTypeDto => ({
  key: row.key,
  label: row.label,
  group: row.groupKey,
  icon: row.icon,
});

/**
 * FEAT-052 (SPEC-052-01): DJAFAT's list of categories — offered to the restaurants for their dishes,
 * shown to the customers with its icon, edited by the admins: added, renamed, given another icon,
 * hidden, never deleted (menus point to it). Same rules as the neighbourhoods (FEAT-022).
 */
@Injectable()
export class CategoryTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** R2: what a restaurant can choose. */
  async listActive(): Promise<CategoryTypeDto[]> {
    const rows = await this.prisma.categoryType.findMany({ where: { active: true }, select: ROW });
    return rows.sort(inOrder).map(toDto);
  }

  /** R6: every category, hidden ones too. */
  async listAll(): Promise<CategoryTypeAdminDto[]> {
    const [rows, used] = await Promise.all([
      this.prisma.categoryType.findMany({ select: ROW }),
      // One section per restaurant and category: counting the sections counts the restaurants.
      this.prisma.menuCategory.groupBy({
        by: ['kind'],
        where: { kind: { not: null }, products: { some: {} } },
        _count: { _all: true },
      }),
    ]);
    const counts = new Map(used.map((row) => [row.kind, row._count._all]));
    return rows.sort(inOrder).map((row) => ({
      ...toDto(row),
      active: row.active,
      restaurantCount: counts.get(row.key) ?? 0,
    }));
  }

  /** R6: a new category, offered at once. Its key comes from its first name. */
  async create(actorUserId: string, input: CreateCategoryTypeInput): Promise<CategoryTypeDto> {
    const label = tidyPlaceName(input.label);
    const labelKey = placeNameKey(label);
    if (await this.prisma.categoryType.findUnique({ where: { labelKey }, select: { id: true } })) {
      throw exists();
    }
    try {
      const row = await this.prisma.categoryType.create({
        data: {
          key: await this.freeKey(categoryKeyOf(label)),
          label,
          labelKey,
          groupKey: input.group,
          icon: input.icon,
        },
        select: ROW,
      });
      await this.audit.log({
        actorUserId,
        action: 'CATEGORY_TYPE_CREATED',
        entityType: 'category_type',
        entityId: row.id,
        after: { ...toDto(row) },
      });
      return toDto(row);
    } catch (err) {
      if (isUniqueViolation(err)) throw exists(); // a concurrent add of the same name
      throw err;
    }
  }

  /**
   * R6: a rename reaches every menu that carries the old name; a section a restaurant had named
   * itself keeps its own. Hidden, the category is no longer offered and the menus do not change.
   */
  async update(
    actorUserId: string,
    key: string,
    input: UpdateCategoryTypeInput,
  ): Promise<CategoryTypeDto> {
    const before = await this.prisma.categoryType.findUnique({ where: { key }, select: ROW });
    if (!before) {
      throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Catégorie inconnue.' });
    }
    const label = input.label === undefined ? before.label : tidyPlaceName(input.label);
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.categoryType.update({
          where: { key },
          data: {
            label,
            labelKey: placeNameKey(label),
            ...(input.group !== undefined ? { groupKey: input.group } : {}),
            ...(input.icon !== undefined ? { icon: input.icon } : {}),
            ...(input.active !== undefined ? { active: input.active } : {}),
            updatedAt: new Date(),
          },
          select: ROW,
        });
        if (label !== before.label) {
          await tx.menuCategory.updateMany({
            where: { kind: key, name: before.label },
            data: { name: label },
          });
        }
        return updated;
      });
      await this.audit.log({
        actorUserId,
        action: 'CATEGORY_TYPE_UPDATED',
        entityType: 'category_type',
        entityId: row.id,
        before: { ...toDto(before), active: before.active },
        after: { ...toDto(row), active: row.active },
      });
      return toDto(row);
    } catch (err) {
      if (isUniqueViolation(err)) throw exists();
      throw err;
    }
  }

  /** « pizzas » may belong to a category renamed since: « pizzas_2 » then. */
  private async freeKey(key: string): Promise<string> {
    const taken = new Set(
      (
        await this.prisma.categoryType.findMany({
          where: { key: { startsWith: key } },
          select: { key: true },
        })
      ).map((row) => row.key),
    );
    if (!taken.has(key)) return key;
    let n = 2;
    while (taken.has(`${key}_${n}`)) n += 1;
    return `${key}_${n}`;
  }
}
