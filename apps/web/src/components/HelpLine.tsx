'use client';

import { whatsappHelpHref } from '@djafat/sdk';
import { HelpLine as KitHelpLine } from '@djafat/ui';
import { useContacts } from '@/lib/use-contacts';

/**
 * FEAT-030 (SPEC-030-04 R4): the sign-in help line, with the WhatsApp number the admin saved.
 * `href` is the build's link, kept when the saved number makes none.
 */
export function HelpLine({ href }: { readonly href: string | null }) {
  const { order } = useContacts();
  return <KitHelpLine href={whatsappHelpHref(order) ?? href} />;
}
