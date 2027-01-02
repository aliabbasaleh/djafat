import { z } from 'zod';
import {
  CATEGORY_GROUPS,
  CATEGORY_ICON_CHOICES,
  type CategoryGroup,
  type CategoryIconKey,
} from '@djafat/core';

/** FEAT-052 (SPEC-052-01): DJAFAT's list of categories. */

/** The key of a category, as the menus and the links carry it. */
export const CategoryKeySchema = z.string().regex(/^[a-z0-9_]{1,48}$/, 'Catégorie inconnue.');

const LabelSchema = z
  .string()
  .trim()
  .min(2, 'Au moins 2 caractères.')
  .max(40, 'Au plus 40 caractères.');
const GroupSchema = z.enum(
  CATEGORY_GROUPS.map((group) => group.key) as [CategoryGroup, ...CategoryGroup[]],
);
const IconSchema = z.enum(
  CATEGORY_ICON_CHOICES.map((icon) => icon.key) as [CategoryIconKey, ...CategoryIconKey[]],
);

/** `POST /admin/category-types`. */
export const CreateCategoryTypeSchema = z
  .object({ label: LabelSchema, group: GroupSchema, icon: IconSchema })
  .strict();
export type CreateCategoryTypeInput = z.infer<typeof CreateCategoryTypeSchema>;

/** `PATCH /admin/category-types/:key`: at least one change. */
export const UpdateCategoryTypeSchema = z
  .object({
    label: LabelSchema.optional(),
    group: GroupSchema.optional(),
    icon: IconSchema.optional(),
    active: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.values(v).some((value) => value !== undefined), {
    message: 'Indiquez ce qui change.',
  });
export type UpdateCategoryTypeInput = z.infer<typeof UpdateCategoryTypeSchema>;
