// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// FEAT-046 (SPEC-046-05-SC05): the module now lives in the SDK, shared with the courier app.
import {
  CONNECTIVITY_BACK_FOR_MS,
  CONNECTIVITY_CHECK_EVERY_MS,
  resetConnectivity,
  watchedFetch,
} from '@djafat/sdk';
import { OfflineBanner } from './OfflineBanner';

/** FEAT-042 (SPEC-042-03): the offline banner, in the site's bar. */

const fake = vi.hoisted(() => ({ health: vi.fn() }));
vi.mock('@/lib/api', () => ({ api: { health: fake.health } }));

const OFFLINE = 'Vous êtes hors connexion. Vérifiez votre réseau.';
const BACK = 'De nouveau en ligne';

function goOffline(): void {
  act(() => {
    window.dispatchEvent(new Event('offline'));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  resetConnectivity();
  fake.health.mockReset();
});
afterEach(() => {
  resetConnectivity();
  vi.useRealTimers();
});

describe('OfflineBanner — le bandeau hors connexion (FEAT-042)', () => {
  it('SPEC-042-03-SC01 — le réseau se coupe : le message, dans la région de statut présente dès le départ', () => {
    render(<OfflineBanner />);
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();
    goOffline();
    expect(region).toHaveTextContent(OFFLINE);
    expect(region.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('SPEC-042-03-SC02 — une demande du site sans réponse : le bandeau', async () => {
    render(<OfflineBanner />);
    const fetchNoAnswer = watchedFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await act(async () => {
      await fetchNoAnswer('https://api.test/v1/orders/mine').catch(() => undefined);
    });
    expect(screen.getByRole('status')).toHaveTextContent(OFFLINE);
  });

  it('SPEC-042-03-SC04 — le réseau revient et la vérification répond : « De nouveau en ligne », puis rien 3 s plus tard', async () => {
    fake.health.mockResolvedValue({ status: 'ok' });
    render(<OfflineBanner />);
    goOffline();
    await act(async () => {
      window.dispatchEvent(new Event('online'));
      await Promise.resolve();
    });
    expect(fake.health).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(BACK);
    act(() => {
      vi.advanceTimersByTime(CONNECTIVITY_BACK_FOR_MS);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('SPEC-042-03-SC05 — sans signe du navigateur, la vérification des 15 s rend « De nouveau en ligne »', async () => {
    fake.health.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fake.health.mockResolvedValue({ status: 'ok' });
    render(<OfflineBanner />);
    goOffline();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_EVERY_MS);
    });
    expect(screen.getByRole('status')).toHaveTextContent(OFFLINE);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_EVERY_MS);
    });
    expect(fake.health).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('status')).toHaveTextContent(BACK);
  });

  it('SPEC-042-03-SC01 — ouvert sans réseau (navigator.onLine faux) : le bandeau d’emblée', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    render(<OfflineBanner />);
    expect(screen.getByRole('status')).toHaveTextContent(OFFLINE);
  });
});
