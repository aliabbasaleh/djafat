import { vi } from 'vitest';

/**
 * FEAT-041: a window of `width` px for `useMediaQuery` (jsdom has no `matchMedia`) — only
 * `(min-width: N px)` queries are answered; `vi.unstubAllGlobals()` gives the test window back.
 */
export function screenWidth(width: number): void {
  vi.stubGlobal('matchMedia', (query: string) => {
    const min = /min-width:\s*(\d+(?:\.\d+)?)px/.exec(query);
    return {
      matches: min ? width >= Number(min[1]) : false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    };
  });
}
