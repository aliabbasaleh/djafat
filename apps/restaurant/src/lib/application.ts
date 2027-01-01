'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, refusalText, type RestaurantApplication } from '@djafat/sdk';
import { api } from './api';

/** How often a file being checked is read again. */
const WAITING_READ_MS = 60_000;

/**
 * FEAT-022 (SPEC-022-05): the restaurant's application, for the pages of the
 * four steps. `undefined` while loading; `null` when there is none — a
 * restaurant created by the team (404) or a staff account, which never sees
 * the papers (403) — and the console then works as before FEAT-022.
 */
export function useRestaurantApplication() {
  const [application, setApplication] = useState<RestaurantApplication | null | undefined>(
    undefined,
  );
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setApplication(await api.restaurant.application.get());
    } catch (err) {
      if (err instanceof ApiClientError && (err.status === 404 || err.status === 403)) {
        setApplication(null);
        return;
      }
      setFailed(true);
      setApplication(null);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // FEAT-052 (SPEC-052-04 R4): while DJAFAT checks, the decision shows by itself — read again each
  // minute and when the tab comes back; a failed reading keeps the page as it is.
  const waiting = application?.status === 'pending_review';
  useEffect(() => {
    if (!waiting) return;
    const read = () => {
      if (document.visibilityState !== 'visible') return;
      api.restaurant.application.get().then(setApplication, () => undefined);
    };
    const id = window.setInterval(read, WAITING_READ_MS);
    document.addEventListener('visibilitychange', read);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', read);
    };
  }, [waiting]);

  return { application, setApplication, reload, failed };
}

/** R5: while DJAFAT checks the application, the steps are readable but do not change. */
export function underReview(application: RestaurantApplication | null | undefined): boolean {
  return application?.status === 'pending_review';
}

export const UNDER_REVIEW_TEXT =
  'Votre dossier est en vérification par DJAFAT : cette étape se lit, mais ne se modifie plus pour le moment.';

/** The message of a refused request, in French: the API's own when it wrote it so (FEAT-051, SPEC-051-06). */
export const errorText = (err: unknown, fallback: string): string => refusalText(err, fallback);
