import { z } from 'zod';
import { UuidSchema } from '@djafat/validation';
import { OPTION_SELECTION_TYPES } from '@djafat/types';

const MoneyMinorSchema = z
  .string()
  .regex(/^\d+$/, 'must be a plain non-negative integer string')
  .transform((v) => BigInt(v));
/** Option deltas may be negative (e.g. a smaller size costing less) — docs/20 §17. */
const MoneyDeltaMinorSchema = z
  .string()
  .regex(/^-?\d+$/, 'must be a plain integer string')
  .transform((v) => BigInt(v));

export const CreateProductSchema = z
  .object({
    categoryId: UuidSchema.optional(),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).optional(),
    imageUrl: z.string().url().max(500).optional(),
    priceMinor: MoneyMinorSchema,
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();
export type CreateProductInput = z.infer<typeof CreateProductSchema>;

export const UpdateProductSchema = z
  .object({
    categoryId: UuidSchema.nullable().optional(),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    imageUrl: z.string().url().max(500).optional(),
    priceMinor: MoneyMinorSchema.optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    isActive: z.boolean().optional(),
  })
  .strict();
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;

export const UpdateProductAvailabilitySchema = z.object({ isAvailable: z.boolean() }).strict();
export type UpdateProductAvailabilityInput = z.infer<typeof UpdateProductAvailabilitySchema>;

const CreateOptionSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    priceDeltaMinor: MoneyDeltaMinorSchema,
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();

export const CreateOptionGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    selectionType: z.enum(OPTION_SELECTION_TYPES),
    minSelections: z.number().int().min(0).max(20),
    maxSelections: z.number().int().min(1).max(20),
    isRequired: z.boolean(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    options: z.array(CreateOptionSchema).min(1).max(20),
  })
  .strict()
  .refine((v) => v.maxSelections >= v.minSelections, {
    message: 'maxSelections must be >= minSelections',
    path: ['maxSelections'],
  })
  .refine((v) => v.selectionType !== 'single' || v.maxSelections === 1, {
    message: 'a "single" selection group must have maxSelections === 1',
    path: ['maxSelections'],
  });
export type CreateOptionGroupInput = z.infer<typeof CreateOptionGroupSchema>;

/**
 * D1.3 found `UpdateOptionGroupSchema` had no cross-field check at all — a
 * `PATCH` could set `maxSelections < minSelections` (or leave a "single"
 * group with `maxSelections !== 1`) whenever only ONE of the two fields was
 * sent. A request-local `.refine` can't fix this by itself: a partial update
 * is only unsafe once merged with what's already in the database (e.g.
 * sending `minSelections: 3` alone is fine or not depending on the group's
 * CURRENT `maxSelections`). The request-local refine below still catches the
 * cheap case (both fields sent together); `ProductsManagementService.
 * updateOptionGroup` re-checks the same two invariants against the
 * merged (current + incoming) state before writing — that merged check is
 * the real fix, this one is just an early, cheaper rejection.
 */
export const UpdateOptionGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    selectionType: z.enum(OPTION_SELECTION_TYPES).optional(),
    minSelections: z.number().int().min(0).max(20).optional(),
    maxSelections: z.number().int().min(1).max(20).optional(),
    isRequired: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict()
  .refine(
    (v) =>
      v.minSelections === undefined ||
      v.maxSelections === undefined ||
      v.maxSelections >= v.minSelections,
    { message: 'maxSelections must be >= minSelections', path: ['maxSelections'] },
  )
  .refine(
    (v) => v.selectionType !== 'single' || v.maxSelections === undefined || v.maxSelections === 1,
    {
      message: 'a "single" selection group must have maxSelections === 1',
      path: ['maxSelections'],
    },
  );
export type UpdateOptionGroupInput = z.infer<typeof UpdateOptionGroupSchema>;

/** Adds one option to an existing group (D1.3.1) — the group's own fields are untouched. */
export const AddOptionSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    priceDeltaMinor: MoneyDeltaMinorSchema,
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();
export type AddOptionInput = z.infer<typeof AddOptionSchema>;

/** Edits one option in place: rename, reprice, or take it in/out of stock (D1.3.1). */
export const UpdateOptionSchema = z
  .object({
    name: z.string().trim().min(1).max(60).optional(),
    priceDeltaMinor: MoneyDeltaMinorSchema.optional(),
    isAvailable: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict();
export type UpdateOptionInput = z.infer<typeof UpdateOptionSchema>;
