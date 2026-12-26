// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAuthenticated } from './auth-storage';
import { PAYMENTS_KEY } from './payment-memory';
import { signOut } from './session';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';

vi.mock('./api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  // The SDK's sign-out clears this browser through the app's own `clearLocal`.
  fakeApi.auth.signOut.mockImplementation((input: { clearLocal: () => void }) => {
    input.clearLocal();
    return Promise.resolve({ revoked: true });
  });
});
afterEach(() => resetBrowser());

describe('SPEC-045-02 R7 — la mémoire des paiements et la déconnexion', () => {
  it('SPEC-045-02 R7 — « Déconnexion » : la session et les paiements gardés par ce navigateur sont oubliés', async () => {
    signIn();
    window.localStorage.setItem(
      PAYMENTS_KEY,
      JSON.stringify({ 'o-1': { changes: 0, payments: [], at: 1 } }),
    );
    await signOut();
    expect(fakeApi.auth.signOut).toHaveBeenCalledTimes(1);
    expect(isAuthenticated()).toBe(false);
    expect(window.localStorage.getItem(PAYMENTS_KEY)).toBeNull();
  });
});
