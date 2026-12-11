import { z } from 'zod';
import { EmailInputSchema, PhoneSchema } from '@djafat/validation';

/** A trimmed, whitespace-collapsed string, same convention as `RestaurantPapersSchema`. */
function trimmed(min: number, max: number, tooShort: string, tooLong: string) {
  return z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(min, tooShort).max(max, tooLong));
}

/**
 * FEAT-030.A (SPEC-030-03 R1): `PUT /admin/settings/company` — a full
 * replace, not a patch (every field is sent every time, nullable ones may be
 * explicitly null).
 */
export const CompanySettingsInputSchema = z
  .object({
    legalName: trimmed(
      2,
      200,
      'Indiquez la raison sociale.',
      'Raison sociale trop longue (200 caractères au plus).',
    ),
    address: trimmed(
      3,
      240,
      'Adresse trop courte.',
      'Adresse trop longue (240 caractères au plus).',
    ).nullable(),
    phone: PhoneSchema.nullable(),
    email: EmailInputSchema.nullable(),
    rccmNumber: trimmed(
      3,
      40,
      'Numéro RCCM trop court.',
      'Numéro RCCM trop long (40 caractères au plus).',
    ).nullable(),
    nifNumber: trimmed(
      3,
      40,
      'Numéro NIF trop court.',
      'Numéro NIF trop long (40 caractères au plus).',
    ).nullable(),
  })
  .strict();
export type CompanySettingsInput = z.infer<typeof CompanySettingsInputSchema>;
