'use client';

import { createContext, useContext } from 'react';
import type { RestaurantOrderSummary } from '@djafat/sdk';
import type { RealtimeStatus } from './realtime';

/**
 * FEAT-032 (SPEC-032-02 R1, R6; FEAT-032-Q22): what the console's frame reads once for every page — the orders
 * in progress, the connection, the sound — and shares with the order board. One reading, one ringing.
 */

export interface ConsoleSound {
  /** The sound is chosen on this device. */
  readonly chosen: boolean;
  /** The browser lets the chime play (a gesture happened). */
  readonly ready: boolean;
  /** From a press: on primes the browser and remembers the choice; off stops the ringing. */
  readonly choose: (on: boolean) => void;
}

export interface ConsoleState {
  /** The orders in progress (`GET /orders`), or null before the first reading. */
  readonly orders: readonly RestaurantOrderSummary[] | null;
  /** The last reading failed (the orders shown are those of the reading before). */
  readonly failed: boolean;
  readonly reload: () => Promise<void>;
  readonly live: RealtimeStatus;
  /** The restaurant's preparation time, for the cards' timers (SPEC-032-01 R5); null until read. */
  readonly prepTimeMin: number | null;
  readonly sound: ConsoleSound;
}

export const ConsoleContext = createContext<ConsoleState | null>(null);

/** The frame's state; null outside the console's layout. */
export function useConsole(): ConsoleState | null {
  return useContext(ConsoleContext);
}

/** Where the sound's choice lives on the device (already used before FEAT-032). */
export const SOUND_PREF_KEY = 'djafat.restaurant.sound-enabled';
