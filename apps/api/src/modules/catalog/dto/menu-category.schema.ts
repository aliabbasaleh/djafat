import { z } from 'zod';
import { CategoryKeySchema } from './category-type.schema';

/**
 * FEAT-052 (SPEC-052-01 R3): a restaurant never creates a category — it takes one of DJAFAT's list,
 * whose name and icon come with it.
 */
export const CreateMenuCategorySchema = z.object({ kind: CategoryKeySchema }).strict();
export type CreateMenuCategoryInput = z.infer<typeof CreateMenuCategorySchema>;

export const UpdateMenuCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    imageUrl: z.string().url().max(500).optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    isActive: z.boolean().optional(),
    // FEAT-052 (SPEC-052-01 R3): all its dishes go to this category of DJAFAT's list.
    kind: CategoryKeySchema.optional(),
  })
  .strict();
export type UpdateMenuCategoryInput = z.infer<typeof UpdateMenuCategorySchema>;
