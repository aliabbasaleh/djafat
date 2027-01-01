import { whatsappHelpHref } from './account-form.js';
import { whatsappNumberText } from './whatsapp-login.js';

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

/** A number to call: the link, and the number the way it is read aloud. */
export interface CallNumber {
  readonly href: string;
  readonly text: string;
}

/**
 * DJAFAT's address, the one that also sends the codes. The same in every build, so not a setting,
 * until the admin « Paramètres » give the contacts (FEAT-030).
 */
export const SUPPORT_EMAIL = 'djafat235@gmail.com';

/** A `tel:` link, or nothing for a number that is not set or does not read as one (8 to 15 digits). */
export function callHref(number: string | null | undefined): string | null {
  const digits = (number ?? '').replace(/[\s.-]/g, '');
  return /^\+?\d{8,15}$/.test(digits) ? `tel:${digits}` : null;
}

/**
 * Every number that takes calls, each once: the call number first, then the order number — WhatsApp's
 * answers the phone too. For the pages that give DJAFAT's details in full; elsewhere one « Appeler »
 * dials the first.
 */
export function callNumbers(numbers: SupportNumbers): readonly CallNumber[] {
  const hrefs = [callHref(numbers.call), callHref(numbers.order)].filter((href) => href !== null);
  return [...new Set(hrefs)].map((href) => ({
    href,
    text: whatsappNumberText(href.slice('tel:'.length)),
  }));
}

/** The two ways to reach DJAFAT; `message` is written in advance in the WhatsApp conversation. */
export function supportLinks(numbers: SupportNumbers, message?: string): SupportLinks {
  const chat = whatsappHelpHref(numbers.order);
  return {
    whatsapp: chat && message ? `${chat}?text=${encodeURIComponent(message)}` : chat,
    call: callNumbers(numbers)[0]?.href ?? null,
  };
}
