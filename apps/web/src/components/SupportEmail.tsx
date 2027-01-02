'use client';

import { useContacts } from '@/lib/use-contacts';

/** FEAT-030 (SPEC-030-04 R4): DJAFAT's address in a text, on one line, as the admin saved it. */
export function SupportEmail() {
  const { email } = useContacts();
  return (
    <a href={`mailto:${email}`} style={{ whiteSpace: 'nowrap' }}>
      {email}
    </a>
  );
}
