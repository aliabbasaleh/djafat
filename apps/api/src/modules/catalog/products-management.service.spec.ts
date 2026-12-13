import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ProductsManagementService } from './products-management.service';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import type { AuditService } from '../../common/audit/audit.service';
import type { RestaurantsManagementService } from './restaurants-management.service';
import type { PhotoStorage } from '../../infra/storage/photo-storage';

interface ProductRow {
  id: string;
  restaurantId: string;
  categoryId: string | null;
  slug: string;
  name: string;
  priceMinor: bigint;
  currency: string;
  isActive: boolean;
  isAvailable: boolean;
  imageUrl: string | null;
}

interface GroupRow {
  id: string;
  productId: string;
  name: string;
  selectionType: string;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
  isActive: boolean;
  sortOrder: number;
}

interface OptionRow {
  id: string;
  optionGroupId: string;
  name: string;
  priceDeltaMinor: bigint;
  currency: string;
  isAvailable: boolean;
  sortOrder: number;
}

/**
 * A single in-memory store shared by every Prisma model stub below, so a
 * write through `tx` (inside `$transaction`) is immediately visible to a
 * read through the outer `prisma` — exactly what a real transaction gives
 * the caller, without a real database. `flags.failProductWrite` simulates a
 * DB failure on `product.update` (audit TEST-09).
 */
function prismaStub(
  products: ProductRow[],
  groups: GroupRow[] = [],
  options: OptionRow[] = [],
  flags: { readonly failProductWrite?: boolean } = {},
) {
  const groupWithProduct = (g: GroupRow) => {
    const product = products.find((p) => p.id === g.productId)!;
    return {
      ...g,
      product: { restaurantId: product.restaurantId, restaurant: { currency: product.currency } },
    };
  };

  const stub = {
    product: {
      findUnique: vi.fn((args: { where: { id: string } }) => {
        const p = products.find((x) => x.id === args.where.id);
        return Promise.resolve(p ? { ...p, restaurant: { currency: p.currency } } : null);
      }),
      findUniqueOrThrow: vi.fn((args: { where: { id: string } }) => {
        const p = products.find((x) => x.id === args.where.id);
        return p
          ? Promise.resolve({ imageUrl: p.imageUrl ?? null })
          : Promise.reject(new Error('No Product found'));
      }),
      update: vi.fn((args: { where: { id: string }; data: Record<string, unknown> }) => {
        if (flags.failProductWrite) return Promise.reject(new Error('write failed'));
        const row = products.find((p) => p.id === args.where.id)!;
        Object.assign(row, args.data);
        return Promise.resolve(row);
      }),
      count: vi.fn((args: { where: { imageUrl: { endsWith: string } } }) =>
        Promise.resolve(
          products.filter((p) => (p.imageUrl ?? '').endsWith(args.where.imageUrl.endsWith)).length,
        ),
      ),
    },
    productOptionGroup: {
      findUnique: vi.fn((args: { where: { id: string } }) => {
        const g = groups.find((x) => x.id === args.where.id);
        return Promise.resolve(g ? groupWithProduct(g) : null);
      }),
      findUniqueOrThrow: vi.fn((args: { where: { id: string } }) => {
        const g = groups.find((x) => x.id === args.where.id)!;
        return Promise.resolve({ ...g, options: options.filter((o) => o.optionGroupId === g.id) });
      }),
      update: vi.fn(
        (args: {
          where: { id: string };
          data: Record<string, unknown>;
          include?: { options?: unknown };
        }) => {
          const row = groups.find((g) => g.id === args.where.id)!;
          Object.assign(row, args.data);
          return Promise.resolve(
            args.include?.options
              ? { ...row, options: options.filter((o) => o.optionGroupId === row.id) }
              : row,
          );
        },
      ),
      create: vi.fn((args: { data: Record<string, unknown> }) => {
        const row: GroupRow = {
          id: randomUUID(),
          productId: args.data['productId'] as string,
          name: args.data['name'] as string,
          selectionType: args.data['selectionType'] as string,
          minSelections: args.data['minSelections'] as number,
          maxSelections: args.data['maxSelections'] as number,
          isRequired: args.data['isRequired'] as boolean,
          isActive: (args.data['isActive'] as boolean) ?? true,
          sortOrder: (args.data['sortOrder'] as number) ?? 0,
        };
        groups.push(row);
        return Promise.resolve(row);
      }),
    },
    productOption: {
      findUnique: vi.fn((args: { where: { id: string } }) => {
        const o = options.find((x) => x.id === args.where.id);
        if (!o) return Promise.resolve(null);
        const g = groups.find((x) => x.id === o.optionGroupId)!;
        return Promise.resolve({ ...o, optionGroup: { product: groupWithProduct(g).product } });
      }),
      update: vi.fn((args: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = options.find((o) => o.id === args.where.id)!;
        Object.assign(row, args.data);
        return Promise.resolve(row);
      }),
      updateMany: vi.fn(
        (args: { where: { optionGroupId: string }; data: Record<string, unknown> }) => {
          const affected = options.filter((o) => o.optionGroupId === args.where.optionGroupId);
          for (const o of affected) Object.assign(o, args.data);
          return Promise.resolve({ count: affected.length });
        },
      ),
      create: vi.fn((args: { data: Record<string, unknown> }) => {
        const row: OptionRow = {
          id: randomUUID(),
          optionGroupId: args.data['optionGroupId'] as string,
          name: args.data['name'] as string,
          priceDeltaMinor: args.data['priceDeltaMinor'] as bigint,
          currency: args.data['currency'] as string,
          isAvailable: true,
          sortOrder: (args.data['sortOrder'] as number) ?? 0,
        };
        options.push(row);
        return Promise.resolve(row);
      }),
    },
    // A transaction that rolls the rows back when its work throws, as PostgreSQL would.
    $executeRaw: vi.fn(() => Promise.resolve(1)),
    $transaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => {
      const before = products.map((p) => ({ ...p }));
      try {
        return await work(stub);
      } catch (err) {
        products.splice(0, products.length, ...before);
        throw err;
      }
    }),
  };
  return stub as unknown as PrismaService;
}

const auditStub = () => ({ log: vi.fn().mockResolvedValue(undefined) }) as unknown as AuditService;

/** A stored public photo's key and address, as `PhotoStorage` gives them (SPEC-022-04 R4). */
const photoKey = (n: number) => `public-00000000-0000-4000-8000-${String(n).padStart(12, '0')}.jpg`;
const fileUrl = (key: string) => `http://api.test/v1/files/${key}`;
const PHOTO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

/** `PhotoStorage`: what was stored and what was removed. */
function photosStub() {
  let next = 100;
  const stored: string[] = [];
  const removed: string[] = [];
  const raw = {
    store: vi.fn((_family: 'public' | 'private', _bytes: Uint8Array) => {
      next += 1;
      const key = photoKey(next);
      stored.push(key);
      return Promise.resolve({ key });
    }),
    link: vi.fn((key: string) => Promise.resolve(fileUrl(key))),
    remove: vi.fn((key: string) => {
      removed.push(key);
      return Promise.resolve();
    }),
  };
  return { photos: raw as unknown as PhotoStorage, raw, stored, removed };
}

function restaurantsStub(allow: boolean) {
  return {
    assertCanManage: vi.fn((_actorUserId: string, _restaurantId: string, isAdminTier: boolean) => {
      if (isAdminTier || allow) return Promise.resolve({ status: 'active', ownerUserId: null });
      return Promise.reject(
        new ForbiddenException({
          code: 'FORBIDDEN',
          message: 'You do not belong to this restaurant.',
        }),
      );
    }),
  } as unknown as RestaurantsManagementService;
}

function product(overrides: Partial<ProductRow> = {}): ProductRow {
  return {
    id: 'p1',
    restaurantId: 'r1',
    categoryId: null,
    slug: 'p1',
    name: 'Original',
    priceMinor: 1000n,
    currency: 'XAF',
    isActive: true,
    isAvailable: true,
    imageUrl: null,
    ...overrides,
  };
}

function group(overrides: Partial<GroupRow> = {}): GroupRow {
  return {
    id: 'g1',
    productId: 'p1',
    name: 'Taille',
    selectionType: 'single',
    minSelections: 1,
    maxSelections: 1,
    isRequired: true,
    isActive: true,
    sortOrder: 0,
    ...overrides,
  };
}

function option(overrides: Partial<OptionRow> = {}): OptionRow {
  return {
    id: 'o1',
    optionGroupId: 'g1',
    name: 'Petit',
    priceDeltaMinor: 0n,
    currency: 'XAF',
    isAvailable: true,
    sortOrder: 0,
    ...overrides,
  };
}

describe('ProductsManagementService — authorization delegates to the restaurant (Bloc 9.1, docs/31 §restaurant-ownership)', () => {
  it('update() resolves the product’s restaurant id and asks RestaurantsManagementService', async () => {
    const products = [product()];
    const prisma = prismaStub(products);
    const restaurants = restaurantsStub(true);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurants,
      photosStub().photos,
    );

    await svc.update('staff-1', 'p1', { name: 'New Name' }, false);
    expect(restaurants.assertCanManage).toHaveBeenCalledWith('staff-1', 'r1', false);
  });

  it('update() rejects a non-member — the product is left untouched', async () => {
    const products = [product()];
    const prisma = prismaStub(products);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurantsStub(false),
      photosStub().photos,
    );

    await expect(svc.update('intruder', 'p1', { name: 'Hijacked' }, false)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(products[0]!.name).toBe('Original');
  });

  it('patchAvailability() enforces the SAME authorization as update()', async () => {
    const products = [product()];
    const prisma = prismaStub(products);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurantsStub(false),
      photosStub().photos,
    );

    await expect(svc.patchAvailability('intruder', 'p1', false, false)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(products[0]!.isAvailable).toBe(true); // untouched
  });

  it('createOptionGroup() checks the PARENT product’s restaurant before creating anything', async () => {
    const products = [product()];
    const prisma = prismaStub(products);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurantsStub(false),
      photosStub().photos,
    );

    await expect(
      svc.createOptionGroup(
        'intruder',
        'p1',
        {
          name: 'Taille',
          selectionType: 'single',
          minSelections: 1,
          maxSelections: 1,
          isRequired: true,
          options: [{ name: 'Petit', priceDeltaMinor: 0n }],
        },
        false,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('createOptionGroup() returns the group WITH its freshly-created options', async () => {
    const products = [product()];
    const prisma = prismaStub(products);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurantsStub(true),
      photosStub().photos,
    );

    const result = await svc.createOptionGroup(
      'staff-1',
      'p1',
      {
        name: 'Portion',
        selectionType: 'single',
        minSelections: 1,
        maxSelections: 1,
        isRequired: true,
        options: [
          { name: 'Demi', priceDeltaMinor: -500n },
          { name: 'Entier', priceDeltaMinor: 0n },
          { name: 'Familial', priceDeltaMinor: 1500n },
        ],
      },
      false,
    );
    expect(result.options).toHaveLength(3);
    expect(result.options.map((o) => o.name)).toEqual(['Demi', 'Entier', 'Familial']);
    expect(result.options[0]!.priceDelta.minor).toBe('-500');
  });

  it('updateOptionGroup() resolves restaurant id by walking group -> product -> restaurant', async () => {
    const products = [product()];
    const groups: GroupRow[] = [group()];
    const prisma = prismaStub(products, groups);
    const restaurants = restaurantsStub(true);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurants,
      photosStub().photos,
    );

    await svc.updateOptionGroup('staff-1', 'g1', { name: 'Taille (updated)' }, false);
    expect(restaurants.assertCanManage).toHaveBeenCalledWith('staff-1', 'r1', false);
  });

  it('updateOptionGroup() rejects a non-member of the GRANDPARENT restaurant', async () => {
    const products = [product()];
    const groups: GroupRow[] = [group()];
    const prisma = prismaStub(products, groups);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurantsStub(false),
      photosStub().photos,
    );

    await expect(
      svc.updateOptionGroup('intruder', 'g1', { name: 'Hijacked' }, false),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(groups[0]!.name).toBe('Taille');
  });

  it('throws NotFound for an unknown product/option-group before ever checking authorization', async () => {
    const prisma = prismaStub([], []);
    const restaurants = restaurantsStub(true);
    const svc = new ProductsManagementService(
      prisma,
      auditStub(),
      restaurants,
      photosStub().photos,
    );

    await expect(svc.update('anyone', 'missing', { name: 'X' }, false)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      svc.updateOptionGroup('anyone', 'missing', { name: 'X' }, false),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(restaurants.assertCanManage).not.toHaveBeenCalled();
  });

  // ── D1.3.1 — the min/max gap D1.3 found: a PARTIAL update must be checked
  // against the group's CURRENT (merged) state, not just this one request ──
  describe('updateOptionGroup() — merged min/max/selectionType invariant (D1.3 fix)', () => {
    it('rejects a partial update that would leave maxSelections < the row’s CURRENT minSelections', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group({ minSelections: 2, maxSelections: 3 })];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      // Only maxSelections is sent; the DTO-local refine can't see minSelections=2 here.
      await expect(
        svc.updateOptionGroup('staff-1', 'g1', { maxSelections: 1 }, false),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
      expect(groups[0]!.maxSelections).toBe(3); // untouched
    });

    it('rejects a partial update that would leave minSelections > the row’s CURRENT maxSelections', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group({ minSelections: 0, maxSelections: 1 })];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      await expect(
        svc.updateOptionGroup('staff-1', 'g1', { minSelections: 2 }, false),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
      expect(groups[0]!.minSelections).toBe(0); // untouched
    });

    it('rejects switching selectionType to "single" while the row’s CURRENT maxSelections stays > 1', async () => {
      const products = [product()];
      const groups: GroupRow[] = [
        group({ selectionType: 'multiple', minSelections: 1, maxSelections: 3 }),
      ];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      await expect(
        svc.updateOptionGroup('staff-1', 'g1', { selectionType: 'single' }, false),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
      expect(groups[0]!.selectionType).toBe('multiple'); // untouched
    });

    it('accepts a partial update that stays consistent with the CURRENT row', async () => {
      const products = [product()];
      const groups: GroupRow[] = [
        group({ selectionType: 'multiple', minSelections: 0, maxSelections: 3 }),
      ];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const result = await svc.updateOptionGroup('staff-1', 'g1', { minSelections: 2 }, false);
      expect(result.minSelections).toBe(2);
      expect(result.maxSelections).toBe(3);
    });
  });

  // ── D1.3.1 — new: add/edit a single choice, and the "remove a group" ──
  // soft-disable path (no ProductOptionGroup.isActive column, no migration).
  describe('addOption() / updateOption()', () => {
    it('addOption() checks the GRANDPARENT restaurant before creating anything', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group()];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(false),
        photosStub().photos,
      );

      await expect(
        svc.addOption('intruder', 'g1', { name: 'Fromage', priceDeltaMinor: 500n }, false),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('addOption() creates a new choice under the restaurant’s own currency', async () => {
      const products = [product({ currency: 'XAF' })];
      const groups: GroupRow[] = [group()];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const added = await svc.addOption(
        'staff-1',
        'g1',
        { name: 'Fromage', priceDeltaMinor: 500n },
        false,
      );
      expect(added.name).toBe('Fromage');
      expect(added.priceDelta).toEqual({ minor: '500', currency: 'XAF' });
      expect(added.isAvailable).toBe(true);
    });

    it('updateOption() rejects a non-member of the restaurant three levels up (option -> group -> product -> restaurant)', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group()];
      const options: OptionRow[] = [option()];
      const prisma = prismaStub(products, groups, options);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(false),
        photosStub().photos,
      );

      await expect(
        svc.updateOption('intruder', 'o1', { name: 'Hijacked' }, false),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(options[0]!.name).toBe('Petit');
    });

    it('updateOption() can rename, reprice, and take a choice out of stock independently', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group()];
      const options: OptionRow[] = [option()];
      const prisma = prismaStub(products, groups, options);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const updated = await svc.updateOption(
        'staff-1',
        'o1',
        { name: 'Petit (renommé)', priceDeltaMinor: -300n, isAvailable: false },
        false,
      );
      expect(updated.name).toBe('Petit (renommé)');
      expect(updated.priceDelta.minor).toBe('-300');
      expect(updated.isAvailable).toBe(false);
    });
  });

  // ── D1.3.1.C — correction of the B5 regression found in D1.3.1.V:
  // disable/enable must flip ONLY ProductOptionGroup.isActive and must NEVER
  // touch any ProductOption.isAvailable. ──
  describe('disableOptionGroup() / enableOptionGroup() (D1.3.1.C — group.isActive, independent from option.isAvailable)', () => {
    it('disableOptionGroup() sets isActive=false on the group and does NOT touch any option', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group()];
      const options: OptionRow[] = [
        option({ id: 'o1', name: 'Demi' }),
        option({ id: 'o2', name: 'Familial' }),
      ];
      const prisma = prismaStub(products, groups, options);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const disabled = await svc.disableOptionGroup('staff-1', 'g1', false);
      expect(disabled.isActive).toBe(false);
      expect(disabled.options.every((o) => o.isAvailable)).toBe(true); // untouched
      expect(options.every((o) => o.isAvailable === true)).toBe(true); // untouched in the DB too
      expect(groups[0]!.isActive).toBe(false);

      const enabled = await svc.enableOptionGroup('staff-1', 'g1', false);
      expect(enabled.isActive).toBe(true);
      expect(enabled.options.every((o) => o.isAvailable)).toBe(true); // still untouched
    });

    it('reference scenario (D1.3.1.V B5 / D1.3.1.C §4): an individually-disabled choice survives a disable+re-enable of its group', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group({ name: 'Portion' })];
      const options: OptionRow[] = [
        option({ id: 'o1', name: 'Demi', isAvailable: false }),
        option({ id: 'o2', name: 'Entier', isAvailable: true }),
        option({ id: 'o3', name: 'Familial', isAvailable: true }),
      ];
      const prisma = prismaStub(products, groups, options);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const byName = (os: readonly { name: string; isAvailable: boolean }[], name: string) =>
        os.find((o) => o.name === name)!.isAvailable;

      const disabled = await svc.disableOptionGroup('staff-1', 'g1', false);
      expect(disabled.isActive).toBe(false);
      expect(byName(disabled.options, 'Demi')).toBe(false);
      expect(byName(disabled.options, 'Entier')).toBe(true);
      expect(byName(disabled.options, 'Familial')).toBe(true);

      const enabled = await svc.enableOptionGroup('staff-1', 'g1', false);
      expect(enabled.isActive).toBe(true);
      expect(byName(enabled.options, 'Demi')).toBe(false); // still disabled individually
      expect(byName(enabled.options, 'Entier')).toBe(true);
      expect(byName(enabled.options, 'Familial')).toBe(true);
    });

    it('disableOptionGroup() rejects a non-member — the group is left untouched', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group()];
      const options: OptionRow[] = [option()];
      const prisma = prismaStub(products, groups, options);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(false),
        photosStub().photos,
      );

      await expect(svc.disableOptionGroup('intruder', 'g1', false)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(groups[0]!.isActive).toBe(true);
      expect(options[0]!.isAvailable).toBe(true);
    });
  });

  describe('createOptionGroup() / updateOptionGroup() — isActive (D1.3.1.C)', () => {
    it('createOptionGroup() defaults a new group to isActive=true', async () => {
      const products = [product()];
      const prisma = prismaStub(products);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const result = await svc.createOptionGroup(
        'staff-1',
        'p1',
        {
          name: 'Portion',
          selectionType: 'single',
          minSelections: 1,
          maxSelections: 1,
          isRequired: true,
          options: [{ name: 'Demi', priceDeltaMinor: 0n }],
        },
        false,
      );
      expect(result.isActive).toBe(true);
    });

    it('updateOptionGroup() (name/selection rules) leaves isActive untouched', async () => {
      const products = [product()];
      const groups: GroupRow[] = [group({ isActive: false })];
      const prisma = prismaStub(products, groups);
      const svc = new ProductsManagementService(
        prisma,
        auditStub(),
        restaurantsStub(true),
        photosStub().photos,
      );

      const result = await svc.updateOptionGroup(
        'staff-1',
        'g1',
        { name: 'Taille (updated)' },
        false,
      );
      expect(result.isActive).toBe(false);
      expect(groups[0]!.isActive).toBe(false);
    });
  });
});

// D1.3.2's own uploadPhoto() coverage (authorization, storage, safe replacement,
// DB-failure cleanup, unknown product) is the TEST-09 block below — same scenarios,
// written against the shared `photosStub()`/`prismaStub()` convention above.
describe('ProductsManagementService.uploadPhoto — a dish photo (D1.3.2, audit TEST-09)', () => {
  it('refuses a non-member before storing anything; the dish keeps its photo', async () => {
    const products = [product({ imageUrl: fileUrl(photoKey(1)) })];
    const ph = photosStub();
    const svc = new ProductsManagementService(
      prismaStub(products),
      auditStub(),
      restaurantsStub(false),
      ph.photos,
    );

    await expect(svc.uploadPhoto('intruder', 'p1', PHOTO, false)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(ph.raw.store).not.toHaveBeenCalled();
    expect(ph.removed).toEqual([]);
    expect(products[0]!.imageUrl).toBe(fileUrl(photoKey(1)));
  });

  it('throws NotFound for an unknown dish before checking authorization or storing anything', async () => {
    const ph = photosStub();
    const restaurants = restaurantsStub(true);
    const svc = new ProductsManagementService(prismaStub([]), auditStub(), restaurants, ph.photos);

    await expect(svc.uploadPhoto('owner-1', 'missing', PHOTO, false)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(restaurants.assertCanManage).not.toHaveBeenCalled();
    expect(ph.raw.store).not.toHaveBeenCalled();
  });

  it('stores the owner’s photo as a public file and points the dish at it', async () => {
    const products = [product({ imageUrl: null })];
    const ph = photosStub();
    const restaurants = restaurantsStub(true);
    const audit = auditStub();
    const svc = new ProductsManagementService(prismaStub(products), audit, restaurants, ph.photos);

    const result = await svc.uploadPhoto('owner-1', 'p1', PHOTO, false);

    expect(restaurants.assertCanManage).toHaveBeenCalledWith('owner-1', 'r1', false);
    expect(ph.raw.store).toHaveBeenCalledWith('public', PHOTO);
    expect(result.imageUrl).toBe(fileUrl(ph.stored[0]!));
    expect(products[0]!.imageUrl).toBe(result.imageUrl);
    expect(ph.removed).toEqual([]);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'PRODUCT_PHOTO_UPLOADED', entityId: 'p1' }),
    );
  });

  it('removes the replaced photo when no other dish shows it', async () => {
    const products = [
      product({ imageUrl: fileUrl(photoKey(1)) }),
      product({ id: 'p2', slug: 'p2', imageUrl: fileUrl(photoKey(2)) }),
    ];
    const ph = photosStub();
    const svc = new ProductsManagementService(
      prismaStub(products),
      auditStub(),
      restaurantsStub(true),
      ph.photos,
    );

    await svc.uploadPhoto('owner-1', 'p1', PHOTO, false);

    expect(ph.removed).toEqual([photoKey(1)]);
    expect(products[1]!.imageUrl).toBe(fileUrl(photoKey(2)));
  });

  it('keeps the replaced photo while another dish still shows it', async () => {
    const shared = fileUrl(photoKey(1));
    const products = [
      product({ imageUrl: shared }),
      product({ id: 'p2', slug: 'p2', imageUrl: shared }),
    ];
    const ph = photosStub();
    const svc = new ProductsManagementService(
      prismaStub(products),
      auditStub(),
      restaurantsStub(true),
      ph.photos,
    );

    await svc.uploadPhoto('owner-1', 'p1', PHOTO, false);

    expect(ph.removed).toEqual([]);
    expect(products[1]!.imageUrl).toBe(shared);
  });

  it('never deletes a replaced address that is not one of DJAFAT’s photos', async () => {
    const products = [product({ imageUrl: 'https://placehold.co/600x400.png' })];
    const ph = photosStub();
    const svc = new ProductsManagementService(
      prismaStub(products),
      auditStub(),
      restaurantsStub(true),
      ph.photos,
    );

    await svc.uploadPhoto('owner-1', 'p1', PHOTO, false);

    expect(ph.removed).toEqual([]);
  });

  it('removes the new file when saving fails; the dish keeps its old photo and nothing is logged', async () => {
    const products = [product({ imageUrl: fileUrl(photoKey(1)) })];
    const ph = photosStub();
    const audit = auditStub();
    const svc = new ProductsManagementService(
      prismaStub(products, [], [], { failProductWrite: true }),
      audit,
      restaurantsStub(true),
      ph.photos,
    );

    await expect(svc.uploadPhoto('owner-1', 'p1', PHOTO, false)).rejects.toThrow('write failed');

    expect(ph.removed).toEqual([ph.stored[0]]);
    expect(products[0]!.imageUrl).toBe(fileUrl(photoKey(1)));
    expect(audit.log).not.toHaveBeenCalled();
  });
});
