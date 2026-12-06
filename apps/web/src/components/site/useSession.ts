'use client';

import { useEffect, useState } from 'react';
import { getStoredUser, isAuthenticated, type StoredUser } from '@/lib/auth-storage';

export interface SiteSession {
  /** False until the browser has been read (the server renders the visitor's bar). */
  readonly ready: boolean;
  readonly authed: boolean;
  readonly user: StoredUser | null;
}

/** FEAT-027: who is browsing — read in the browser, then on every `djafat:auth-changed`. */
export function useSession(): SiteSession {
  const [session, setSession] = useState<SiteSession>({ ready: false, authed: false, user: null });
  useEffect(() => {
    const read = () =>
      setSession({ ready: true, authed: isAuthenticated(), user: getStoredUser() });
    read();
    window.addEventListener('djafat:auth-changed', read);
    return () => window.removeEventListener('djafat:auth-changed', read);
  }, []);
  return session;
}
