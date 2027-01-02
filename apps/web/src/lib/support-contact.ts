import { callHref, supportLinks, type SupportLinks } from '@djafat/sdk';

/** One rule for every app (FEAT-051): `packages/sdk/src/support.ts`. */
export { callHref };

/**
 * FEAT-042 (SPEC-042-01 R2): DJAFAT's numbers for help, the site's settings (FEAT-017), read in one
 * place for the « Contact » page (FEAT-031), the legal pages and an order's help. WhatsApp is the
 * order number, which takes calls too; the phone is the call number, or the order number when it is
 * not set (`supportLinks`, `callNumbers`). FEAT-030 (SPEC-030-04 R3): these are the build's; screens
 * read `useContacts`, where the contacts saved by the admin come first.
 */
export const SUPPORT_NUMBERS = {
  order: process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] ?? '',
  call: process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] ?? '',
} as const;

export interface SupportNumbers {
  readonly order: string;
  readonly call: string;
}

/** « +23567386346 » → « +235 67 38 63 46 », the way it is read aloud. */
export function spacedPhone(number: string): string {
  const chad = /^\+235(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(number.replace(/\s/g, ''));
  return chad ? `+235 ${chad.slice(1).join(' ')}` : number;
}

/**
 * SC05, SC06: the two ways to ask for help with an order. The WhatsApp message names the order by
 * its code — never the delivery code, which only the courier at the door may hear (FEAT-042-Q09).
 */
export function orderHelpLinks(
  orderCode: string,
  numbers: SupportNumbers = SUPPORT_NUMBERS,
): SupportLinks {
  return supportLinks(numbers, `Bonjour DJAFAT, j’ai un problème avec ma commande ${orderCode}.`);
}
