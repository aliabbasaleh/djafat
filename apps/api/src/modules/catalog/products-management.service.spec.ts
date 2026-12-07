import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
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
  imageUrl?: string | null;
}

interface GroupRow {
  id: string;
  productId: string;
  name: string;
  selectionType: string;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
}

function prismaStub(
  products: ProductRow[],
  groups: GroupRow[] = [],
  options: { readonly failProductWrite?: boolean } = {},
) {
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
        if (options.failProductWrite) return Promise.reject(new Error('write failed'));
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
        if (!g) return Promise.resolve(null);
        const product = products.find((p) => p.id === g.productId)!;
        return Promise.resolve({ ...g, product: { restaurantId: product.restaurantId } });
      }),
      update: vi.fn((args: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = groups.find((g) => g.id === args.where.id)!;
        Object.assign(row, args.data);
        return Promise.resolve(row);
      }),
    },
    $executeRaw: vi.fn(() => Promise.resolve(1)),
    // A transaction that rolls the rows back when its work throws, as PostgreSQL would.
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

  it('updateOptionGroup() resolves restaurant id by walking group -> product -> restaurant', async () => {
    const products = [product()];
    const groups: GroupRow[] = [
      {
        id: 'g1',
        productId: 'p1',
        name: 'Taille',
        selectionType: 'single',
        minSelections: 1,
        maxSelections: 1,
        isRequired: true,
      },
    ];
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
    const groups: GroupRow[] = [
      {
        id: 'g1',
        productId: 'p1',
        name: 'Taille',
        selectionType: 'single',
        minSelections: 1,
        maxSelections: 1,
        isRequired: true,
      },
    ];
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
});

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
      prismaStub(products, [], { failProductWrite: true }),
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
