import { z } from 'zod';
import { EmailInputSchema } from '@djafat/validation';
import { MAX_RAW_PASSWORD } from './password-bounds.schema';

export { EmailInputSchema };

const OtpCode = z.string().regex(/^\d{6}$/, 'code must be 6 digits');

/** FEAT-020 SPEC-020-12 R1: an account with a password gives it to change its e-mail. */
export const EmailRequestSchema = z
  .object({ email: EmailInputSchema, currentPassword: z.string().max(MAX_RAW_PASSWORD).optional() })
  .strict();
export type EmailRequestInput = z.infer<typeof EmailRequestSchema>;

export const EmailVerifySchema = z.object({ email: EmailInputSchema, code: OtpCode }).strict();
export type EmailVerifyInput = z.infer<typeof EmailVerifySchema>;
