import { whatsappHelpHref } from './account-form.js';

/**
 * FEAT-051 (SPEC-051-02 R1): DJAFAT's own numbers, for every app that says « appelez DJAFAT » —
 * WhatsApp at the order number, the phone at the call number, or at the order number when no call
 * number is set (the rule of the site's « Contact » page, FEAT-042). Pure: each app reads its
 * settings and passes them.
 */
export interface SupportNumbers {
  readonly order: string | null | undefined;
  readonly call?: string | null | undefined;
}

export interface SupportLinks {
  /** `https://wa.me/…`, or null when the number is missing or is not one. */
  readonly whatsapp: string | null;
  /** `tel:…`, or null when no number can be called. */
  readonly call: string | null;
}

/** A `tel:` link, or nothing for a number that is not set or does not read as one (8 to 15 digits). */
export function callHref(number: string | null | undefined): string | null {
  const digits = (number ?? '').replace(/[\s.-]/g, '');
  return /^\+?\d{8,15}$/.test(digits) ? `tel:${digits}` : null;
}

/** The two ways to reach DJAFAT; `message` is written in advance in the WhatsApp conversation. */
export function supportLinks(numbers: SupportNumbers, message?: string): SupportLinks {
  const chat = whatsappHelpHref(numbers.order);
  return {
    whatsapp: chat && message ? `${chat}?text=${encodeURIComponent(message)}` : chat,
    call: callHref(numbers.call) ?? callHref(numbers.order),
  };
}
