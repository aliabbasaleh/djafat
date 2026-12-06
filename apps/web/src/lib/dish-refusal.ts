import { ApiClientError } from '@djafat/sdk';

/** Answers about the request, not the dish: the session (401), the right (403), a timeout (408), the pace (429). */
const NOT_ABOUT_THE_DISH = new Set([401, 403, 408, 429]);

/**
 * FEAT-027 (SPEC-027-04 R4, SPEC-027-05 R4): the server refused this dish — no longer offered, its
 * options changed: a 4xx about the dish. A failure to reach the server, or an answer about the
 * session or the pace, is not one: it stops the whole move, so nothing is lost or misnamed.
 */
export function isDishRefusal(err: unknown): boolean {
  return (
    err instanceof ApiClientError &&
    err.status >= 400 &&
    err.status < 500 &&
    !NOT_ABOUT_THE_DISH.has(err.status)
  );
}
