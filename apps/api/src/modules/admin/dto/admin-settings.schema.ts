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

/** Same convention as `product-management.schema.ts`'s `MoneyMinorSchema` — a plain non-negative integer string. */
const MoneyMinorSchema = z
  .string()
  .regex(/^\d+$/, 'must be a non-negative integer string')
  .transform((v) => BigInt(v))
  .refine((v) => v <= BigInt(Number.MAX_SAFE_INTEGER), 'amount out of range');

/**
 * FEAT-030.C (SPEC-030-03): `PUT /admin/settings/order-rules` — the unpaid-
 * order TTL and the three COD trust-tier caps, written into
 * `platform_settings` at global scope. T1/T2/T3 are increasing trust tiers
 * (docs/15 — the FEAT-015 defaults are 10 000 / 25 000 / 60 000 XAF): the caps
 * must stay in that order, or a less-trusted customer would be allowed more
 * cash than a more-trusted one.
 */
export const OrderRulesInputSchema = z
  .object({
    unpaidOrderTtlSeconds: z
      .number()
      .int()
      .min(60, 'Au moins 60 secondes.')
      .max(86_400, 'Au plus 24 heures (86 400 secondes).'),
    codCapT1Minor: MoneyMinorSchema,
    codCapT2Minor: MoneyMinorSchema,
    codCapT3Minor: MoneyMinorSchema,
  })
  .strict()
  .refine((v) => v.codCapT1Minor <= v.codCapT2Minor && v.codCapT2Minor <= v.codCapT3Minor, {
    message: 'Les plafonds doivent croître avec la confiance : T1 ≤ T2 ≤ T3.',
    path: ['codCapT3Minor'],
  });
export type OrderRulesInput = z.infer<typeof OrderRulesInputSchema>;

/**
 * FEAT-030 (SPEC-030-04 R1): `PUT /admin/settings/contacts` — a full replace; an empty contact is an
 * explicit null, and the apps then show the one of their build.
 */
export const ContactSettingsInputSchema = z
  .object({
    whatsappOrderNumber: PhoneSchema.nullable(),
    callNumber: PhoneSchema.nullable(),
    supportEmail: EmailInputSchema.nullable(),
  })
  .strict();
export type ContactSettingsInput = z.infer<typeof ContactSettingsInputSchema>;
