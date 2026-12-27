import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageLink, isSlowConnection } from './PageLink.js';

// Records the props Next's Link receives, so the test sees what `PageLink` decides (`vi.mock` is
// hoisted above the imports).
const seen: Array<Record<string, unknown>> = [];
vi.mock('next/link', () => ({
  default: (props: Record<string, unknown>) => {
    seen.push(props);
    return <a href={String(props['href'])}>{props['children'] as string}</a>;
  },
}));

type Listener = () => void;
function fakeConnection(init: { effectiveType?: string; saveData?: boolean }) {
  const listeners = new Set<Listener>();
  const connection = {
    ...init,
    addEventListener: (_: 'change', l: Listener) => listeners.add(l),
    removeEventListener: (_: 'change', l: Listener) => listeners.delete(l),
    change(next: { effectiveType?: string; saveData?: boolean }) {
      Object.assign(connection, next);
      listeners.forEach((l) => l());
    },
  };
  Object.defineProperty(navigator, 'connection', { value: connection, configurable: true });
  return connection;
}

afterEach(() => {
  seen.length = 0;
  Reflect.deleteProperty(navigator, 'connection');
});

describe('PageLink (FEAT-038)', () => {
  it('SPEC-038-03-SC01 — slow means data saver, or 2G/3G as the phone measures it', () => {
    expect(isSlowConnection({ saveData: true, effectiveType: '4g' })).toBe(true);
    for (const t of ['slow-2g', '2g', '3g'])
      expect(isSlowConnection({ effectiveType: t })).toBe(true);
    expect(isSlowConnection({ effectiveType: '4g' })).toBe(false);
    expect(isSlowConnection({})).toBe(false);
    // Safari, Firefox: no Network Information API — not slow, the advance downloads stay.
    expect(isSlowConnection(undefined)).toBe(false);
  });

  it('SPEC-038-03-SC02 — on a slow connection the page is not downloaded in advance', () => {
    fakeConnection({ effectiveType: '3g' });
    render(<PageLink href="/panier">Panier</PageLink>);
    expect(seen.at(-1)?.['prefetch']).toBe(false);
  });

  it('SPEC-038-03-SC03 — on a good connection nothing changes', () => {
    fakeConnection({ effectiveType: '4g' });
    render(
      <>
        <PageLink href="/panier">Panier</PageLink>
        <PageLink href="/compte" prefetch={true}>
          Compte
        </PageLink>
      </>,
    );
    expect(seen.find((p) => p['href'] === '/panier')).not.toHaveProperty('prefetch');
    expect(seen.find((p) => p['href'] === '/compte')?.['prefetch']).toBe(true);
  });

  it('SPEC-038-03-SC04 — a phone that drops from 4G to 3G stops the advance downloads', () => {
    const connection = fakeConnection({ effectiveType: '4g' });
    render(<PageLink href="/commandes">Commandes</PageLink>);
    expect(seen.at(-1)).not.toHaveProperty('prefetch');
    act(() => connection.change({ effectiveType: '3g' }));
    expect(seen.at(-1)?.['prefetch']).toBe(false);
  });
});
