'use client';

import { useEffect, useState } from 'react';

/** FEAT-032 (SPEC-032-01 R5, SPEC-032-04 R4): the time, renewed every `everyMs` — the cards' minutes, the reminder. */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return now;
}
