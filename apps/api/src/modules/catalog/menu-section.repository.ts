import { NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { PrismaService } from '../../infra/prisma/prisma.service';

/** Where a dish goes: a category of DJAFAT's list, or a section the restaurant already has. */
export interface DishPlace {
  readonly kind?: string | undefined;
  readonly categoryId?: string | null | undefined;
}

/**
 * FEAT-052 (SPEC-052-01 R3): the restaurant's section for a category of DJAFAT's list, made the first
 * time a dish takes it — a restaurant never creates a category. Two dishes saved together share it
 * (unique index, 0047). A hidden category is refused, except where the restaurant already has it.
 */
export async function menuSectionFor(
  prisma: PrismaService,
  restaurantId: string,
  kind: string,
): Promise<string> {
  const mine = { restaurantId, kind };
  const existing = await prisma.menuCategory.findFirst({ where: mine, select: { id: true } });
  if (existing) return existing.id;
  const type = await prisma.categoryType.findFirst({
    where: { key: kind, active: true },
    select: { label: true, sortOrder: true },
  });
  if (!type) {
    throw new UnprocessableEntityException({
      code: 'CATEGORY_UNKNOWN',
      message: 'Cette catégorie n’est plus proposée. Choisissez-en une autre.',
    });
  }
  await prisma.menuCategory.createMany({
    data: [{ ...mine, name: type.label, sortOrder: type.sortOrder }],
    skipDuplicates: true,
  });
  return (await prisma.menuCategory.findFirstOrThrow({ where: mine, select: { id: true } })).id;
}

/**
 * The section a dish is saved in; undefined leaves it where it is. A section of another restaurant is
 * refused: the dish would have shown on that restaurant's menu.
 */
export async function dishSection(
  prisma: PrismaService,
  restaurantId: string,
  place: DishPlace,
): Promise<string | null | undefined> {
  if (place.kind !== undefined) return menuSectionFor(prisma, restaurantId, place.kind);
  if (!place.categoryId) return place.categoryId;
  const own = await prisma.menuCategory.findFirst({
    where: { id: place.categoryId, restaurantId },
    select: { id: true },
  });
  if (!own) {
    throw new NotFoundException({ code: 'NOT_FOUND', message: 'Catégorie introuvable.' });
  }
  return own.id;
}
