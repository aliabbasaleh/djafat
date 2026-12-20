import { whatsappHelpHref } from './account';

/**
 * FEAT-042 (SPEC-042-01 R2): DJAFAT's numbers for help, the site's settings (FEAT-017), read in one
 * place for the « Contact » page (FEAT-031) and an order's help. WhatsApp is the order number;
 * the phone is the call number, or the order number when it is not set.
 */
export const SUPPORT_NUMBERS = {
  order: process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] ?? '',
  call:
    process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] ||
    (process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] ?? ''),
} as const;

export interface SupportNumbers {
  readonly order: string;
  readonly call: string;
}

/** « +23566868973 » → « +235 66 86 89 73 », the way it is read aloud. */
export function spacedPhone(number: string): string {
  const chad = /^\+235(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(number.replace(/\s/g, ''));
  return chad ? `+235 ${chad.slice(1).join(' ')}` : number;
}

/** A `tel:` link, or nothing for a number that is not set or does not read as one (8 to 15 digits). */
export function callHref(number: string): string | null {
  const digits = number.replace(/[\s.-]/g, '');
  return /^\+?\d{8,15}$/.test(digits) ? `tel:${digits}` : null;
}

/**
 * SC05, SC06: the two ways to ask for help with an order. The WhatsApp message names the order by
 * its code — never the delivery code, which only the courier at the door may hear (FEAT-042-Q09).
 */
export function orderHelpLinks(
  orderCode: string,
  numbers: SupportNumbers = SUPPORT_NUMBERS,
): { readonly whatsapp: string | null; readonly call: string | null } {
  const chat = whatsappHelpHref(numbers.order);
  const text = `Bonjour DJAFAT, j’ai un problème avec ma commande ${orderCode}.`;
  return {
    whatsapp: chat ? `${chat}?text=${encodeURIComponent(text)}` : null,
    call: callHref(numbers.call),
  };
}
