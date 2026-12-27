'use client';

import { useEffect, useState } from 'react';
import { Greeting } from '@djafat/ui';
import { getStoredUser, type StoredUser } from '@/lib/auth-storage';
import styles from './HomeGreeting.module.css';

const MESSAGE = "Qu'est-ce qui vous ferait plaisir aujourd'hui ?";

/**
 * The home page itself is a Server Component (catalog data fetched server
 * side) and the session only exists in the browser's `localStorage` — so
 * the one personal, client-only line lives in its own small boundary rather
 * than forcing the whole page to opt out of server rendering.
 *
 * FEAT-043 (SPEC-043-01 v2 point 6, FEAT-043-Q16): until the session is read (the server's HTML, then
 * hydration), a hidden place stands where the greeting goes — shown only under the `data-session` mark
 * that `lib/pre-paint.ts` sets before the first paint, so a signed-in visit keeps the line and the
 * greeting no longer pushes the page down (0,077 of layout shift on 0.49.0); a visitor gets nothing.
 */
export function HomeGreeting() {
  // `undefined`: not read yet — the same on the server and at hydration, so they match.
  const [user, setUser] = useState<StoredUser | null | undefined>(undefined);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  if (user === undefined) {
    return (
      <div className={styles['place']} aria-hidden="true">
        {/* One line of the hello, then the same sentence, so the place wraps as the greeting will. */}
        <p className={styles['placeHello']}>&nbsp;</p>
        <p className={styles['placeMessage']}>{MESSAGE}</p>
      </div>
    );
  }
  if (!user) return null;

  return <Greeting name={user.fullName} message={MESSAGE} />;
}
