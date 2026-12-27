import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import {
  SECURITY_TEXTS,
  SIGNED_OUT_EVERYWHERE_HREF,
  disableMfa,
  loginNotice,
  securityParts,
  signOutEverywhere,
} from './security';

// FEAT-047 — docs/features/FEAT-047-admin-fin-du-plan (SPEC-047-03: « Sécurité » for the whole team).
// Expected outcomes come from the spec; the screen uses the typographic apostrophe.

const straight = (text: string | null) => text?.replace(/’/g, "'") ?? null;
const network = () =>
  new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' });
const expired = () =>
  new ApiClientError({ status: 401, code: 'UNAUTHENTICATED', message: 'expired' });

describe('securityParts — what « Sécurité » shows (SPEC-047-03 R1, R6)', () => {
  it('SPEC-047-03-SC01 — the support sees « Vos sessions » only, never the second factor', () => {
    expect(securityParts({ roles: ['support'] })).toEqual({ sessions: true, mfa: false });
  });

  it('SPEC-047-03 R6 — admins and finance see both parts; a support who is also finance too', () => {
    for (const roles of [['admin'], ['super_admin'], ['finance'], ['support', 'finance']]) {
      expect(securityParts({ roles })).toEqual({ sessions: true, mfa: true });
    }
    expect(securityParts({ roles: ['customer'] })).toEqual({ sessions: false, mfa: false });
    expect(securityParts(null)).toEqual({ sessions: false, mfa: false });
  });

  it('SPEC-047-03 R2, R3, R6, R7 — the words of the page and of its two windows', () => {
    expect(straight(SECURITY_TEXTS.sessionsIntro)).toBe(
      'Un ordinateur ou un téléphone perdu ? Fermez toutes les sessions de votre compte.',
    );
    expect(SECURITY_TEXTS.sessionsButton).toBe('Se déconnecter de tous les appareils');
    expect(SECURITY_TEXTS.sessionsTitle).toBe('Se déconnecter de tous les appareils ?');
    expect(straight(SECURITY_TEXTS.sessionsBody)).toBe(
      "Toutes les sessions de votre compte se ferment, partout où il est connecté, celle-ci comprise. Un appareil déjà ouvert peut garder l'accès jusqu'à 15 minutes, puis doit se reconnecter.",
    );
    expect(SECURITY_TEXTS.sessionsConfirm).toBe('Se déconnecter partout');
    expect(straight(SECURITY_TEXTS.disableIntro)).toBe(
      "Pour changer de téléphone, désactivez-la avec l'ancien, puis activez-la avec le nouveau.",
    );
    expect(SECURITY_TEXTS.disableTitle).toBe('Désactiver la double authentification ?');
    expect(straight(SECURITY_TEXTS.disableBody)).toBe(
      "Tant qu'elle est désactivée, les rôles, la suspension d'un compte, les remboursements et l'annulation d'une commande sont refusés, au plus tard 10 minutes après ce code.",
    );
    expect(SECURITY_TEXTS.disableConfirm).toBe('Désactiver');
  });
});

describe('signOutEverywhere — « Se déconnecter partout » (SPEC-047-03 R4, R5)', () => {
  it('SPEC-047-03-SC02 — every session closed, then this browser’s, then the sign-in with its notice', async () => {
    const order: string[] = [];
    const outcome = await signOutEverywhere({
      logoutAll: () => {
        order.push('logout-all');
        return Promise.resolve();
      },
      clearSession: () => order.push('clear'),
    });
    expect(outcome).toEqual({ kind: 'signed-out' });
    expect(order).toEqual(['logout-all', 'clear']);
    expect(SIGNED_OUT_EVERYWHERE_HREF).toBe('/login?raison=tous-les-appareils');
    expect(loginNotice('?raison=tous-les-appareils')).toBe(
      'Vous êtes déconnecté de tous les appareils.',
    );
    expect(loginNotice('')).toBeNull();
    expect(loginNotice('?raison=autre')).toBeNull();
  });

  it('SPEC-047-03-SC03 — without network: nothing changes, the session stays, the sentence of R5', async () => {
    const clearSession = vi.fn();
    const outcome = await signOutEverywhere({
      logoutAll: () => Promise.reject(network()),
      clearSession,
    });
    expect(clearSession).not.toHaveBeenCalled();
    expect(outcome.kind).toBe('failed');
    expect(straight(outcome.kind === 'failed' ? outcome.message : null)).toBe(
      "Connexion au serveur impossible : rien n'a changé, vos sessions restent ouvertes. Réessayez.",
    );
  });

  it('SPEC-047-03 R5 — a server error says its cause and keeps the session; an expired one goes to sign in', async () => {
    const clearSession = vi.fn();
    const limited = await signOutEverywhere({
      logoutAll: () =>
        Promise.reject(new ApiClientError({ status: 429, code: 'RATE_LIMITED', message: 'x' })),
      clearSession,
    });
    expect(limited).toEqual({
      kind: 'failed',
      message: 'Trop de demandes. Réessayez dans quelques minutes.',
    });
    expect(clearSession).not.toHaveBeenCalled();
    const broken = await signOutEverywhere({
      logoutAll: () =>
        Promise.reject(new ApiClientError({ status: 500, code: 'INTERNAL', message: 'x' })),
      clearSession,
    });
    expect(broken.kind).toBe('failed');
    expect(straight(broken.kind === 'failed' ? broken.message : null)).toBe(
      "Le serveur n'a pas pu fermer vos sessions : rien n'a changé, vos sessions restent ouvertes. Réessayez.",
    );
    expect(clearSession).not.toHaveBeenCalled();
    const gone = await signOutEverywhere({
      logoutAll: () => Promise.reject(expired()),
      clearSession,
    });
    expect(gone).toEqual({ kind: 'expired' });
    expect(clearSession).toHaveBeenCalledTimes(1);
  });
});

describe('disableMfa — the code, then off (SPEC-047-03 R7 to R9)', () => {
  function deps(
    verify: () => Promise<unknown>,
    disable: () => Promise<unknown> = () => Promise.resolve(),
  ) {
    const calls: string[] = [];
    return {
      calls,
      verify: (code: string) => {
        calls.push(`verify ${code}`);
        return verify();
      },
      disable: () => {
        calls.push('disable');
        return disable();
      },
      clearSession: vi.fn(),
    };
  }

  it('SPEC-047-03-SC04 — the code checked, then the second factor turned off', async () => {
    const d = deps(() => Promise.resolve({ justEnabled: false }));
    await expect(disableMfa('123456', d)).resolves.toEqual({ kind: 'disabled' });
    expect(d.calls).toEqual(['verify 123456', 'disable']);
    expect(SECURITY_TEXTS.disabled).toBe(
      'Double authentification désactivée. Activez-la avec votre nouveau téléphone.',
    );
  });

  it('SPEC-047-03-SC06 — the code is asked even with the protected actions open: verify always goes first', async () => {
    // `disable` alone would pass (the window is open); the code is still checked before it.
    const d = deps(() => Promise.resolve({ justEnabled: false }));
    await disableMfa('654321', d);
    expect(d.calls[0]).toBe('verify 654321');
  });

  it('SPEC-047-03-SC05 — a wrong code, too many tries: said in the window, nothing turned off, the code cleared', async () => {
    const wrong = deps(() =>
      // The API answers a wrong code with 409 MFA_INVALID (mfa.service.ts), never a 401.
      Promise.reject(
        new ApiClientError({ status: 409, code: 'MFA_INVALID', message: 'Invalid MFA code.' }),
      ),
    );
    const outcome = await disableMfa('000000', wrong);
    expect(outcome).toEqual({
      kind: 'failed',
      message: SECURITY_TEXTS.invalidCode,
      clearCode: true,
    });
    expect(straight(SECURITY_TEXTS.invalidCode)).toBe(
      "Code incorrect. Vérifiez l'heure de votre téléphone et réessayez.",
    );
    expect(wrong.calls).toEqual(['verify 000000']);
    expect(wrong.clearSession).not.toHaveBeenCalled();

    const limited = deps(() =>
      Promise.reject(new ApiClientError({ status: 429, code: 'RATE_LIMITED', message: 'x' })),
    );
    expect(await disableMfa('111111', limited)).toEqual({
      kind: 'failed',
      message: SECURITY_TEXTS.rateLimited,
      clearCode: true,
    });
    expect(straight(SECURITY_TEXTS.rateLimited)).toBe(
      "Trop d'essais. Attendez quelques minutes avant de réessayer.",
    );
    expect(limited.calls).toEqual(['verify 111111']);
  });

  it('SPEC-047-03-SC05 — the network, before or after the code: « reste activée », the window stays', async () => {
    const before = deps(() => Promise.reject(network()));
    const after = deps(
      () => Promise.resolve({ justEnabled: false }),
      () => Promise.reject(network()),
    );
    for (const d of [before, after]) {
      const outcome = await disableMfa('222222', d);
      expect(outcome).toEqual({
        kind: 'failed',
        message: SECURITY_TEXTS.disableFailed,
        clearCode: false,
      });
    }
    expect(straight(SECURITY_TEXTS.disableFailed)).toBe(
      "La désactivation n'a pas abouti : la double authentification reste activée. Réessayez.",
    );
    expect(after.calls).toEqual(['verify 222222', 'disable']);
  });

  it('SPEC-047-03 R5 — a session expired meanwhile: cleared, to the sign-in', async () => {
    const d = deps(() => Promise.reject(expired()));
    await expect(disableMfa('333333', d)).resolves.toEqual({ kind: 'expired' });
    expect(d.clearSession).toHaveBeenCalledTimes(1);
  });
});
