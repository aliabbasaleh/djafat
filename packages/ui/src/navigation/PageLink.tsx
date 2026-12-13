'use client';

import NextLink from 'next/link';
import { useSyncExternalStore, type ComponentProps } from 'react';

/**
 * FEAT-038 (F-75): Next's `Link`, without downloading the page in advance when the phone says its
 * connection is slow. On slow 3G those advance downloads competed with the page being opened
 * (FEAT-037's measurement); on a good connection nothing changes and a tap stays instant.
 *
 * The phone tells through the Network Information API (Chrome, Android's web view, Samsung
 * Internet): `saveData` is the data saver, `effectiveType` the speed it measures. A browser without
 * it (Safari, Firefox) keeps the advance downloads, as before.
 */
export interface ConnectionInfo {
  readonly effectiveType?: string;
  readonly saveData?: boolean;
  addEventListener?(type: 'change', listener: () => void): void;
  removeEventListener?(type: 'change', listener: () => void): void;
}

const SLOW_TYPES = new Set(['slow-2g', '2g', '3g']);

function currentConnection(): ConnectionInfo | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: ConnectionInfo }).connection;
}

/** True with the data saver on, or a connection the phone measures as 2G or 3G. */
export function isSlowConnection(connection: ConnectionInfo | undefined = currentConnection()) {
  if (!connection) return false;
  return connection.saveData === true || SLOW_TYPES.has(connection.effectiveType ?? '');
}

function subscribe(onChange: () => void) {
  const connection = currentConnection();
  connection?.addEventListener?.('change', onChange);
  return () => connection?.removeEventListener?.('change', onChange);
}

/** Follows the connection: a phone that moves from 4G to 3G stops the advance downloads. */
export function useSlowConnection(): boolean {
  // The server renders as « not slow »: the attribute only matters in the browser, the HTML is the same.
  return useSyncExternalStore(
    subscribe,
    () => isSlowConnection(),
    () => false,
  );
}

export type PageLinkProps = ComponentProps<typeof NextLink>;

/** Use instead of `next/link` (an ESLint rule says so in the site and the kit). */
export function PageLink({ prefetch, ...props }: PageLinkProps) {
  const slow = useSlowConnection();
  // `exactOptionalPropertyTypes`: pass `prefetch` only when it has a value.
  const advance = slow ? { prefetch: false } : prefetch === undefined ? {} : { prefetch };
  return <NextLink {...props} {...advance} />;
}
