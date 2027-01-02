import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import { CreateProductSchema, UpdateProductSchema } from './dto/product-management.schema';
import { dishSection } from './menu-section.repository';

// FEAT-052 — docs/features/FEAT-052-inscriptions-et-categories (SPEC-052-01).

interface Section {
  id: string;
  restaurantId: string;
  kind: string | null;
  name: string;
  sortOrder: number;
}

function world(sections: Section[] = []) {
  const types = [
    { key: 'pizzas', label: 'Pizzas', sortOrder: 180, active: true },
    { key: 'glaces', label: 'Glaces', sortOrder: 370, active: false },
  ];
  const found = (where: Partial<Section>) =>
    sections.find((s) =>
      Object.entries(where).every(([field, value]) => s[field as keyof Section] === value),
    ) ?? null;
  const prisma = {
    menuCategory: {
      findFirst: ({ where }: { where: Partial<Section> }) => Promise.resolve(found(where)),
      findFirstOrThrow: ({ where }: { where: Partial<Section> }) => Promise.resolve(found(where)),
      createMany: ({ data }: { data: Array<Omit<Section, 'id'>> }) => {
        for (const row of data) {
          // The unique index (0047), `skipDuplicates`.
          if (!found({ restaurantId: row.restaurantId, kind: row.kind })) {
            sections.push({ id: `s${sections.length + 1}`, ...row });
          }
        }
        return Promise.resolve({ count: data.length });
      },
    },
    categoryType: {
      findFirst: ({ where }: { where: { key: string; active: boolean } }) =>
        Promise.resolve(
          types.find((t) => t.key === where.key && t.active === where.active) ?? null,
        ),
    },
  } as unknown as PrismaService;
  return { prisma, sections };
}

describe('SPEC-052-01 — the section a dish is saved in', () => {
  it('SPEC-052-01-SC03 — the first « Pizzas » dish makes the section, the next ones share it', async () => {
    const { prisma, sections } = world();
    const first = await dishSection(prisma, 'r1', { kind: 'pizzas' });
    const [second, third] = await Promise.all([
      dishSection(prisma, 'r1', { kind: 'pizzas' }),
      dishSection(prisma, 'r1', { kind: 'pizzas' }),
    ]);
    expect([second, third]).toEqual([first, first]);
    expect(sections).toEqual([
      { id: first, restaurantId: 'r1', kind: 'pizzas', name: 'Pizzas', sortOrder: 180 },
    ]);
    // Another restaurant has its own.
    expect(await dishSection(prisma, 'r2', { kind: 'pizzas' })).not.toBe(first);
  });

  it('SPEC-052-01-SC08 — a hidden or unknown category is refused, unless the restaurant already has it', async () => {
    const { prisma, sections } = world();
    for (const kind of ['glaces', 'inconnue']) {
      await expect(dishSection(prisma, 'r1', { kind })).rejects.toMatchObject({
        response: { code: 'CATEGORY_UNKNOWN' },
      });
    }
    expect(sections).toHaveLength(0);
    const mine = { id: 'g1', restaurantId: 'r1', kind: 'glaces', name: 'Glaces', sortOrder: 1 };
    expect(await dishSection(world([mine]).prisma, 'r1', { kind: 'glaces' })).toBe('g1');
  });

  it('SPEC-052-01-SC03 — a section of another restaurant is refused; nothing asked changes nothing', async () => {
    const theirs = { id: 'x1', restaurantId: 'r2', kind: null, name: 'Plats', sortOrder: 0 };
    const { prisma } = world([theirs]);
    await expect(dishSection(prisma, 'r1', { categoryId: 'x1' })).rejects.toMatchObject({
      response: { code: 'NOT_FOUND' },
    });
    expect(await dishSection(prisma, 'r2', { categoryId: 'x1' })).toBe('x1');
    expect(await dishSection(prisma, 'r1', {})).toBeUndefined();
    expect(await dishSection(prisma, 'r1', { categoryId: null })).toBeNull();
  });

  it('SPEC-052-01-SC03 — a dish names one place only', () => {
    const dish = { name: 'Margherita', priceMinor: '4500' };
    const categoryId = '3f0c9a52-7a0e-4f0e-9d3b-1f0a5f5b8a11';
    expect(CreateProductSchema.safeParse({ ...dish, kind: 'pizzas' }).success).toBe(true);
    expect(CreateProductSchema.safeParse({ ...dish, categoryId }).success).toBe(true);
    expect(CreateProductSchema.safeParse({ ...dish, kind: 'pizzas', categoryId }).success).toBe(
      false,
    );
    expect(UpdateProductSchema.safeParse({ kind: 'pizzas' }).success).toBe(true);
    expect(UpdateProductSchema.safeParse({ kind: 'pizzas', categoryId }).success).toBe(false);
  });
});
