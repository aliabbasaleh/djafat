import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { AuditService } from '../../common/audit/audit.service';
import { toMoneyJson } from '../../common/money/money.mapper';
import { PhotoStorage } from '../../infra/storage/photo-storage';
import { RestaurantsManagementService } from './restaurants-management.service';
import { publicKeyOf } from './restaurant-application.service';
import { slugify } from './slugify';
import type {
  AddOptionInput,
  CreateOptionGroupInput,
  CreateProductInput,
  UpdateOptionGroupInput,
  UpdateOptionInput,
  UpdateProductInput,
} from './dto/product-management.schema';

export interface ProductAdminDto {
  readonly id: string;
  readonly restaurantId: string;
  readonly categoryId: string | null;
  readonly slug: string;
  readonly name: string;
  readonly price: { minor: string; currency: string };
  readonly isActive: boolean;
  readonly isAvailable: boolean;
}

export interface OptionAdminDto {
  readonly id: string;
  readonly optionGroupId: string;
  readonly name: string;
  readonly priceDelta: { minor: string; currency: string };
  readonly isAvailable: boolean;
  readonly sortOrder: number;
}

export interface OptionGroupAdminDto {
  readonly id: string;
  readonly productId: string;
  readonly name: string;
  readonly selectionType: string;
  readonly minSelections: number;
  readonly maxSelections: number;
  readonly isRequired: boolean;
  readonly isActive: boolean;
  readonly sortOrder: number;
  readonly options: readonly OptionAdminDto[];
}

/**
 * Product + option-group/option management (docs/20 §12, §15-§18, §35).
 * Authorization always resolves up to the owning restaurant via
 * `RestaurantsManagementService.assertCanManage` (Bloc 9.1, docs/31
 * §restaurant-ownership) — a product's or option group's authority IS its
 * restaurant's, there is no separate concept.
 */
@Injectable()
export class ProductsManagementService {
  private readonly logger = new Logger(ProductsManagementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly restaurants: RestaurantsManagementService,
    private readonly photos: PhotoStorage,
  ) {}

  async create(
    actorUserId: string,
    restaurantId: string,
    input: CreateProductInput,
  ): Promise<ProductAdminDto> {
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({
      where: { id: restaurantId },
      select: { currency: true },
    });
    const slug = await this.generateUniqueSlug(restaurantId, input.name);

    const product = await this.prisma.product.create({
      data: {
        restaurantId,
        slug,
        name: input.name,
        priceMinor: input.priceMinor,
        currency: restaurant.currency, // server-resolved from the restaurant, never client-supplied
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_CREATED',
      entityType: 'product',
      entityId: product.id,
      after: { name: product.name, restaurantId },
    });
    return this.toDto(product);
  }

  async update(
    actorUserId: string,
    productId: string,
    input: UpdateProductInput,
    isAdminTier: boolean,
  ): Promise<ProductAdminDto> {
    const product = await this.getProductOrThrow(productId);
    await this.restaurants.assertCanManage(actorUserId, product.restaurantId, isAdminTier);
    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.priceMinor !== undefined ? { priceMinor: input.priceMinor } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_UPDATED',
      entityType: 'product',
      entityId: productId,
    });
    return this.toDto(updated);
  }

  /**
   * `isAvailable` (temporarily out of stock) is deliberately a SEPARATE,
   * lighter-weight action from the general `update` (docs/20 §19, §35) — a
   * restaurant marking a product 86'd mid-service shouldn't need the full
   * product-write payload.
   */
  async patchAvailability(
    actorUserId: string,
    productId: string,
    isAvailable: boolean,
    isAdminTier: boolean,
  ): Promise<ProductAdminDto> {
    const product = await this.getProductOrThrow(productId);
    await this.restaurants.assertCanManage(actorUserId, product.restaurantId, isAdminTier);
    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: { isAvailable },
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_AVAILABILITY_CHANGED',
      entityType: 'product',
      entityId: productId,
      after: { isAvailable },
    });
    return this.toDto(updated);
  }

  /**
   * D1.3.2: a restaurant's own photo for one of its products — stored as a
   * PUBLIC file (`PhotoStorage.store('public', ...)`, same family and engine
   * as the restaurant's own logo/cover, SPEC-022-04 R4), checked and stripped
   * of EXIF/XMP by that same call. Follows the exact safe-replace sequence as
   * `RestaurantApplicationService.storePublicPhoto`: the new file is stored
   * BEFORE the lock (it can be large); the DB write and the "is the old file
   * still DJAFAT's and unused elsewhere" check happen together, under an
   * advisory lock scoped to this product (two concurrent uploads of the same
   * product are serialized, never a lost update); the new file is cleaned up
   * if the transaction fails, and `Product.imageUrl` never ends up pointing
   * at a file that was never actually written.
   */
  async uploadPhoto(
    actorUserId: string,
    productId: string,
    bytes: Uint8Array,
    isAdminTier: boolean,
  ): Promise<{ imageUrl: string }> {
    const product = await this.getProductOrThrow(productId);
    await this.restaurants.assertCanManage(actorUserId, product.restaurantId, isAdminTier);
    const { key } = await this.photos.store('public', bytes);
    let replaced: string | null;
    let imageUrl: string;
    try {
      [replaced, imageUrl] = await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`product-photo:${productId}`}))`;
        const before = await tx.product.findUniqueOrThrow({
          where: { id: productId },
          select: { imageUrl: true },
        });
        const url = await this.photos.link(key);
        await tx.product.update({ where: { id: productId }, data: { imageUrl: url } });
        // The replaced photo goes only when no product shows it any more —
        // a key is never reused by a NEW upload, but stays safe even if some
        // future tool ever points two products at the same stored file.
        const old = publicKeyOf(before.imageUrl);
        if (!old) return [null, url] as const;
        const stillShown = await tx.product.count({
          where: { imageUrl: { endsWith: `/files/${old}` } },
        });
        return [stillShown > 0 ? null : old, url] as const;
      });
    } catch (err) {
      await this.removeQuietly(key);
      throw err;
    }
    if (replaced && replaced !== key) await this.removeQuietly(replaced);
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_PHOTO_UPLOADED',
      entityType: 'product',
      entityId: productId,
    });
    return { imageUrl };
  }

  private async removeQuietly(key: string): Promise<void> {
    try {
      await this.photos.remove(key);
    } catch (err) {
      this.logger.warn(`photo not removed: ${err instanceof Error ? err.name : 'error'}`);
    }
  }

  async createOptionGroup(
    actorUserId: string,
    productId: string,
    input: CreateOptionGroupInput,
    isAdminTier: boolean,
  ): Promise<OptionGroupAdminDto> {
    const product = await this.getProductOrThrow(productId);
    await this.restaurants.assertCanManage(actorUserId, product.restaurantId, isAdminTier);
    const { group, options } = await this.prisma.$transaction(async (tx) => {
      const g = await tx.productOptionGroup.create({
        data: {
          productId,
          name: input.name,
          selectionType: input.selectionType,
          minSelections: input.minSelections,
          maxSelections: input.maxSelections,
          isRequired: input.isRequired,
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        },
      });
      const created = [];
      for (const [i, o] of input.options.entries()) {
        created.push(
          await tx.productOption.create({
            data: {
              optionGroupId: g.id,
              name: o.name,
              priceDeltaMinor: o.priceDeltaMinor,
              currency: product.restaurant.currency,
              sortOrder: o.sortOrder ?? i,
            },
          }),
        );
      }
      return { group: g, options: created };
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_OPTION_GROUP_CREATED',
      entityType: 'product_option_group',
      entityId: group.id,
      after: { productId, name: group.name, optionCount: input.options.length },
    });
    return this.toGroupDto(group, options);
  }

  /**
   * `minSelections`/`maxSelections`/`selectionType` are re-checked together
   * against the MERGED (current DB row + this request's fields) state, not
   * just whatever happens to be present in this one request — a `PATCH`
   * sending only `minSelections` must still be rejected if it would put the
   * group above its EXISTING `maxSelections` (D1.3 finding: the DTO-only
   * refine couldn't see the current row, so this half of the check was
   * silently skipped before).
   */
  async updateOptionGroup(
    actorUserId: string,
    groupId: string,
    input: UpdateOptionGroupInput,
    isAdminTier: boolean,
  ): Promise<OptionGroupAdminDto> {
    const group = await this.getOptionGroupOrThrow(groupId);
    await this.restaurants.assertCanManage(actorUserId, group.product.restaurantId, isAdminTier);

    const merged = {
      selectionType: input.selectionType ?? group.selectionType,
      minSelections: input.minSelections ?? group.minSelections,
      maxSelections: input.maxSelections ?? group.maxSelections,
    };
    if (merged.maxSelections < merged.minSelections) {
      throw new UnprocessableEntityException({
        code: 'VALIDATION_ERROR',
        message: 'maxSelections must be >= minSelections.',
      });
    }
    if (merged.selectionType === 'single' && merged.maxSelections !== 1) {
      throw new UnprocessableEntityException({
        code: 'VALIDATION_ERROR',
        message: 'a "single" selection group must have maxSelections === 1.',
      });
    }

    const updated = await this.prisma.productOptionGroup.update({
      where: { id: groupId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.selectionType !== undefined ? { selectionType: input.selectionType } : {}),
        ...(input.minSelections !== undefined ? { minSelections: input.minSelections } : {}),
        ...(input.maxSelections !== undefined ? { maxSelections: input.maxSelections } : {}),
        ...(input.isRequired !== undefined ? { isRequired: input.isRequired } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_OPTION_GROUP_UPDATED',
      entityType: 'product_option_group',
      entityId: groupId,
    });
    return this.toGroupDto(updated, updated.options);
  }

  /** Adds one choice to an existing group — the group itself is untouched. */
  async addOption(
    actorUserId: string,
    groupId: string,
    input: AddOptionInput,
    isAdminTier: boolean,
  ): Promise<OptionAdminDto> {
    const group = await this.getOptionGroupOrThrow(groupId);
    await this.restaurants.assertCanManage(actorUserId, group.product.restaurantId, isAdminTier);
    const option = await this.prisma.productOption.create({
      data: {
        optionGroupId: groupId,
        name: input.name,
        priceDeltaMinor: input.priceDeltaMinor,
        currency: group.product.restaurant.currency,
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_OPTION_ADDED',
      entityType: 'product_option',
      entityId: option.id,
      after: { groupId, name: option.name },
    });
    return this.toOptionDto(option);
  }

  /**
   * Edits one choice in place: rename, reprice, or take it in/out of stock
   * (`isAvailable`) — the same lightweight, single-field-friendly pattern as
   * `Product.patchAvailability`. Setting `isAvailable: false` IS how a
   * restaurant "removes" a single choice without touching order history:
   * `@djafat/core`'s `validateProductOptionSelections` already refuses an
   * unavailable option at cart/checkout time (`UNAVAILABLE_OPTION`), and
   * `order_item_options.option_id` is `ON DELETE SET NULL` — nothing here
   * ever hard-deletes a `product_options` row, so a row already referenced
   * by an open cart (`cart_item_options.option_id` has NO `ON DELETE` clause
   * — a hard delete would be rejected by Postgres anyway) is never at risk.
   */
  async updateOption(
    actorUserId: string,
    optionId: string,
    input: UpdateOptionInput,
    isAdminTier: boolean,
  ): Promise<OptionAdminDto> {
    const option = await this.getOptionOrThrow(optionId);
    await this.restaurants.assertCanManage(
      actorUserId,
      option.optionGroup.product.restaurantId,
      isAdminTier,
    );
    const updated = await this.prisma.productOption.update({
      where: { id: optionId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.priceDeltaMinor !== undefined ? { priceDeltaMinor: input.priceDeltaMinor } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });
    await this.audit.log({
      actorUserId,
      action: 'PRODUCT_OPTION_UPDATED',
      entityType: 'product_option',
      entityId: optionId,
    });
    return this.toOptionDto(updated);
  }

  /**
   * Toggles the group's own `isActive` switch (D1.3.1.C) — ONLY that column.
   * `ProductOption.isAvailable` belongs to each individual choice and is
   * never touched here: an option disabled before the group was turned off
   * must still be disabled after the group is turned back on (the D1.3.1.V
   * B5 regression this phase corrects).
   */
  async disableOptionGroup(
    actorUserId: string,
    groupId: string,
    isAdminTier: boolean,
  ): Promise<OptionGroupAdminDto> {
    return this.setGroupActive(actorUserId, groupId, isAdminTier, false);
  }

  async enableOptionGroup(
    actorUserId: string,
    groupId: string,
    isAdminTier: boolean,
  ): Promise<OptionGroupAdminDto> {
    return this.setGroupActive(actorUserId, groupId, isAdminTier, true);
  }

  private async setGroupActive(
    actorUserId: string,
    groupId: string,
    isAdminTier: boolean,
    isActive: boolean,
  ): Promise<OptionGroupAdminDto> {
    const group = await this.getOptionGroupOrThrow(groupId);
    await this.restaurants.assertCanManage(actorUserId, group.product.restaurantId, isAdminTier);
    const updated = await this.prisma.productOptionGroup.update({
      where: { id: groupId },
      data: { isActive },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
    await this.audit.log({
      actorUserId,
      action: isActive ? 'PRODUCT_OPTION_GROUP_ENABLED' : 'PRODUCT_OPTION_GROUP_DISABLED',
      entityType: 'product_option_group',
      entityId: groupId,
    });
    return this.toGroupDto(updated, updated.options);
  }

  private async getProductOrThrow(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { restaurant: { select: { currency: true } } },
    });
    if (!product)
      throw new NotFoundException({ code: 'NOT_FOUND', message: `Product ${id} not found.` });
    return product;
  }

  private async getOptionGroupOrThrow(id: string) {
    const group = await this.prisma.productOptionGroup.findUnique({
      where: { id },
      include: {
        product: { select: { restaurantId: true, restaurant: { select: { currency: true } } } },
      },
    });
    if (!group) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: `Option group ${id} not found.` });
    }
    return group;
  }

  private async getOptionOrThrow(id: string) {
    const option = await this.prisma.productOption.findUnique({
      where: { id },
      include: {
        optionGroup: { select: { product: { select: { restaurantId: true } } } },
      },
    });
    if (!option) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: `Option ${id} not found.` });
    }
    return option;
  }

  private async generateUniqueSlug(restaurantId: string, name: string): Promise<string> {
    const base = slugify(name);
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = attempt === 0 ? base : `${base}-${randomBytes(3).toString('hex')}`;
      const existing = await this.prisma.product.findFirst({
        where: { restaurantId, slug: candidate },
      });
      if (!existing) return candidate;
    }
    throw new ConflictException({
      code: 'VALIDATION_ERROR',
      message: 'Could not generate a unique product slug.',
    });
  }

  private toDto(p: {
    id: string;
    restaurantId: string;
    categoryId: string | null;
    slug: string;
    name: string;
    priceMinor: bigint;
    currency: string;
    isActive: boolean;
    isAvailable: boolean;
  }): ProductAdminDto {
    return {
      id: p.id,
      restaurantId: p.restaurantId,
      categoryId: p.categoryId,
      slug: p.slug,
      name: p.name,
      price: toMoneyJson(p.priceMinor, p.currency),
      isActive: p.isActive,
      isAvailable: p.isAvailable,
    };
  }

  private toGroupDto(
    g: {
      id: string;
      productId: string;
      name: string;
      selectionType: string;
      minSelections: number;
      maxSelections: number;
      isRequired: boolean;
      isActive: boolean;
      sortOrder: number;
    },
    options: ReadonlyArray<{
      id: string;
      optionGroupId: string;
      name: string;
      priceDeltaMinor: bigint;
      currency: string;
      isAvailable: boolean;
      sortOrder: number;
    }> = [],
  ): OptionGroupAdminDto {
    return {
      id: g.id,
      productId: g.productId,
      name: g.name,
      selectionType: g.selectionType,
      minSelections: g.minSelections,
      maxSelections: g.maxSelections,
      isRequired: g.isRequired,
      isActive: g.isActive,
      sortOrder: g.sortOrder,
      options: options.map((o) => this.toOptionDto(o)),
    };
  }

  private toOptionDto(o: {
    id: string;
    optionGroupId: string;
    name: string;
    priceDeltaMinor: bigint;
    currency: string;
    isAvailable: boolean;
    sortOrder: number;
  }): OptionAdminDto {
    return {
      id: o.id,
      optionGroupId: o.optionGroupId,
      name: o.name,
      priceDelta: toMoneyJson(o.priceDeltaMinor, o.currency),
      isAvailable: o.isAvailable,
      sortOrder: o.sortOrder,
    };
  }
}
