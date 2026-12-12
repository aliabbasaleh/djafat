import { z } from 'zod';

/** Same page/limit convention as `SearchUsersQuerySchema` (`role-grant.schema.ts`). */
export const StuckOutboxQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type StuckOutboxQueryInput = z.infer<typeof StuckOutboxQuerySchema>;
