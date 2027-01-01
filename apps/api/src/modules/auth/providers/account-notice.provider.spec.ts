import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RedisService } from '../../../common/redis/redis.service';
import { accountNoticeMessage } from './account-notice-text';
import { MockAccountNoticeProvider, mockAccountNoticeKey } from './mock-account-notice.provider';
import { SmtpAccountNoticeProvider } from './smtp-account-notice.provider';
import { closeSmtpSinks, configFake, decodedBody, smtpSink } from './smtp-test-support';

// FEAT-020 — docs/features/FEAT-020-compte-email-mot-de-passe (SPEC-020-01 R6).

afterEach(async () => {
  await closeSmtpSinks();
  vi.restoreAllMocks();
});

const AT = new Date('2026-11-21T13:05:00Z'); // 14:05 in N'Djamena (UTC+1)

describe('SPEC-020-01 — account notices without a code', () => {
  // SPEC-020-01-SC05
  it('SPEC-020-01-SC05 — in development the last notice of an address is readable in Redis', async () => {
    const set = vi.fn(async () => 'OK');
    const redis = { client: { set } } as unknown as RedisService;
    const mock = new MockAccountNoticeProvider(redis, configFake({ NODE_ENV: 'development' }));

    await mock.send({ kind: 'already_registered', to: 'awa@example.td' });
    expect(set).toHaveBeenLastCalledWith(
      mockAccountNoticeKey('awa@example.td'),
      JSON.stringify({
        kind: 'already_registered',
        subject: 'Vous avez déjà un compte DJAFAT',
      }),
      'EX',
      600,
    );

    await mock.send({ kind: 'password_changed', to: 'awa@example.td', at: AT });
    expect(set).toHaveBeenLastCalledWith(
      'mail:mock:awa@example.td',
      JSON.stringify({
        kind: 'password_changed',
        subject: 'Votre mot de passe DJAFAT a été modifié',
      }),
      'EX',
      600,
    );
  });

  // SPEC-020-01-SC05
  it('SPEC-020-01-SC05 — in production the mock sends nothing and does not fail', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const set = vi.fn();
    const redis = { client: { set } } as unknown as RedisService;
    const mock = new MockAccountNoticeProvider(redis, configFake({ NODE_ENV: 'production' }));
    await expect(mock.send({ kind: 'already_registered', to: 'awa@example.td' })).resolves.toBe(
      'unavailable',
    );
    expect(set).not.toHaveBeenCalled();
  });

  // SPEC-020-01-SC05
  it('SPEC-020-01-SC05 — by SMTP the notice arrives; a server that is down is logged, never thrown', async () => {
    const logs: string[] = [];
    for (const level of ['log', 'warn', 'error'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation((...args: unknown[]) => {
        logs.push(args.map(String).join(' '));
      });
    }
    const sink = await smtpSink();
    const outcome = await new SmtpAccountNoticeProvider(
      configFake({ SMTP_URL: sink.url, EMAIL_FROM: 'DJAFAT <no-reply@djafat.test>' }),
    ).send({ kind: 'password_changed', to: 'awa@example.td', at: AT });
    expect(outcome).toBe('sent');
    expect(sink.received).toHaveLength(1);
    expect(sink.received[0]).toMatchObject({ to: ['awa@example.td'] });
    const body = decodedBody(sink.received[0]?.raw ?? '');
    expect(body).toContain('a été modifié le 21 novembre 2026');
    expect(body).toContain('14:05');

    await expect(
      new SmtpAccountNoticeProvider(
        configFake({ SMTP_URL: 'smtp://127.0.0.1:1', EMAIL_FROM: 'DJAFAT <a@b.td>' }),
      ).send({ kind: 'already_registered', to: 'awa@example.td' }),
    ).resolves.toBe('failed');
    expect(logs.join('\n')).not.toContain('awa@example.td');
  });

  it('SPEC-020-01-SC05 — the "already registered" notice points to login and to "Mot de passe oublié ?"', () => {
    const { text } = accountNoticeMessage({ kind: 'already_registered', to: 'awa@example.td' });
    expect(text).toContain('« Se connecter »');
    expect(text).toContain('« Mot de passe oublié ? »');
  });

  // SPEC-020-12-SC04
  it('SPEC-020-12-SC04 — the "e-mail changed" alert names the masked new address and what to do', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'email_changed',
      to: 'awa@example.td',
      newAddress: 'a***@gmail.com',
      at: new Date('2026-11-21T13:05:00Z'),
    });
    expect(subject).toContain('a été changée');
    expect(text).toContain('a***@gmail.com');
    expect(text).toContain('le 21 novembre 2026');
    expect(text).toContain('contactez DJAFAT');
  });
});

// FEAT-022 — docs/features/FEAT-022-inscription-par-type-de-compte (SPEC-022-07 R5).
describe('SPEC-022-07 — the e-mails of a decision', () => {
  it('SPEC-022-07-SC03 — a refused courier reads the reason and how to send again', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'application_rejected',
      to: 'abakar@example.td',
      applicant: { type: 'courier' },
      reason: 'La photo du permis est floue.',
    });
    expect(subject).toBe('Votre demande de livreur DJAFAT est refusée');
    expect(text).toContain('Motif : La photo du permis est floue.');
    expect(text).toContain('« Envoyer pour validation »');
  });

  it('SPEC-022-07-SC03 — an approved courier is told to go online', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'application_approved',
      to: 'abakar@example.td',
      applicant: { type: 'courier' },
    });
    expect(subject).toBe('Votre compte livreur DJAFAT est validé');
    expect(text).toContain('« En ligne »');
  });

  it('SPEC-022-07 R5 — « Votre restaurant est validé », named, now visible to customers', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'application_approved',
      to: 'fatime@example.td',
      applicant: { type: 'restaurant', restaurantName: 'Chez Fatimé' },
    });
    expect(subject).toBe('Votre restaurant « Chez Fatimé » est validé');
    expect(text).toContain('visible des clients');
  });

  it('a refused restaurant reads the reason and where to correct it', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'application_rejected',
      to: 'fatime@example.td',
      applicant: { type: 'restaurant', restaurantName: 'Chez Fatimé' },
      reason: 'Le numéro RCCM ne correspond pas à la photo.',
    });
    expect(subject).toBe('Le dossier de « Chez Fatimé » est refusé');
    expect(text).toContain('Motif : Le numéro RCCM ne correspond pas à la photo.');
    expect(text).toContain('console restaurant');
  });
});

// FEAT-022 part 3 — SPEC-022-07 R5, R6: a change after the approval.
describe('SPEC-022-07 R6 — the e-mails of a change after the approval', () => {
  it('SPEC-022-07-SC05 — accepted: the next earnings go to the new number', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'change_decided',
      to: 'abakar@example.td',
      applicant: { type: 'courier' },
      topic: 'mobile_money',
      status: 'approved',
    });
    expect(subject).toBe('Votre nouveau numéro Mobile Money est accepté');
    expect(text).toContain('DJAFAT a accepté le nouveau numéro Mobile Money.');
    expect(text).toContain('Vos prochains gains y seront envoyés.');
  });

  it('refused: the reason, and the approved number keeps being paid', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'change_decided',
      to: 'fatime@example.td',
      applicant: { type: 'restaurant', restaurantName: 'Chez Fatimé' },
      topic: 'mobile_money',
      status: 'rejected',
      reason: "Ce numéro n'est pas au nom du restaurant.",
    });
    expect(subject).toBe("Votre nouveau numéro Mobile Money n'est pas accepté");
    expect(text).toContain(
      "DJAFAT n'a pas accepté le nouveau numéro Mobile Money de « Chez Fatimé ».",
    );
    expect(text).toContain("Motif : Ce numéro n'est pas au nom du restaurant.");
    expect(text).toContain('Les paiements continuent vers le numéro déjà validé.');
    expect(text).toContain('console restaurant');
  });

  it('a new paper: named, and where to send another one', () => {
    const accepted = accountNoticeMessage({
      kind: 'change_decided',
      to: 'abakar@example.td',
      applicant: { type: 'courier' },
      topic: 'driving_licence',
      status: 'approved',
    });
    expect(accepted.subject).toBe('Votre nouveau papier est accepté');
    expect(accepted.text).toContain('DJAFAT a accepté la nouvelle photo du permis.');
    expect(accepted.text).toContain("Elle remplace l'ancienne dans votre dossier.");

    const refused = accountNoticeMessage({
      kind: 'change_decided',
      to: 'abakar@example.td',
      applicant: { type: 'courier' },
      topic: 'insurance',
      status: 'rejected',
      reason: "L'assurance a expiré.",
    });
    expect(refused.subject).toBe("Votre nouveau papier n'est pas accepté");
    expect(refused.text).toContain("la nouvelle photo de l'assurance");
    expect(refused.text).toContain('Le papier déjà validé reste dans votre dossier.');
    expect(refused.text).toContain("l'application DJAFAT Livreur");
  });
});

// FEAT-022 — SPEC-022-02 R8, SPEC-022-03 R6 (FEAT-022-Q13).
describe('SPEC-022-02 R8, SPEC-022-03 R6 — « Bienvenue sur DJAFAT »', () => {
  it('SPEC-022-02-SC07 — the courier: the items to complete in the courier app, then « Envoyer pour validation »', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'welcome',
      to: 'awa@example.td',
      applicant: { type: 'courier' },
    });
    expect(subject).toBe('Bienvenue sur DJAFAT : votre compte livreur est créé');
    for (const item of [
      'DJAFAT Livreur',
      'photo de votre visage',
      "pièce d'identité",
      'permis et les papiers du véhicule',
      'Mobile Money',
      "contact en cas d'urgence",
      '« Envoyer pour validation »',
    ]) {
      expect(text).toContain(item);
    }
  });

  it('SPEC-022-03-SC06 — the restaurant: not visible yet, the five steps of the console', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'welcome',
      to: 'awa@example.td',
      applicant: { type: 'restaurant', restaurantName: 'Chez Fatimé' },
    });
    expect(subject).toBe('Bienvenue sur DJAFAT : « Chez Fatimé » est inscrit');
    expect(text).toContain("Il n'est pas encore visible des clients.");
    for (const step of [
      '1. Emplacement',
      '2. Horaires d’ouverture',
      '3. Menu',
      '4. Logo et photo de couverture',
      '5. Papiers',
      '« Envoyer pour validation »',
    ]) {
      expect(text).toContain(step);
    }
  });
});

// FEAT-052 — docs/features/FEAT-052-inscriptions-et-categories (SPEC-052-03).
describe('SPEC-052-03 — « dossier reçu »', () => {
  const at = new Date('2027-01-01T20:40:00Z');

  it('SPEC-052-03-SC03 — the courier: when it arrived, the three stages, nothing to do meanwhile', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'application_received',
      to: 'awa@example.td',
      applicant: { type: 'courier' },
      at,
    });
    expect(subject).toBe('Votre dossier de livreur DJAFAT est bien arrivé');
    for (const part of [
      '1 janvier 2027',
      '21:40',
      '1. Dossier envoyé : fait',
      '2. Vérification par DJAFAT : en cours',
      '3. Validation : à venir',
      "l'application DJAFAT Livreur",
    ]) {
      expect(text).toContain(part);
    }
  });

  it('SPEC-052-03-SC03 — the restaurant: named, and told where to follow it', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'application_received',
      to: 'awa@example.td',
      applicant: { type: 'restaurant', restaurantName: 'Chez Fatimé' },
      at,
    });
    expect(subject).toBe('Le dossier de « Chez Fatimé » est bien arrivé');
    expect(text).toContain('Votre restaurant sera alors visible des clients.');
    expect(text).toContain('la console restaurant');
  });
});

// FEAT-023 — docs/features/FEAT-023-whatsapp-gratuit (SPEC-023-04 R3, R4).
describe('SPEC-023-04 — « Nouvelle connexion par WhatsApp »', () => {
  // SPEC-023-04-SC01
  it('SPEC-023-04-SC01 — when and on which device, what to do if it was not you; no code, no link, no address', () => {
    const { subject, text } = accountNoticeMessage({
      kind: 'whatsapp_login',
      to: 'awa@example.com',
      at: new Date('2026-11-25T14:05:00Z'),
      device: 'Chrome sur Android',
    });
    expect(subject).toBe('Nouvelle connexion par WhatsApp');
    expect(text).toContain(
      "Votre compte DJAFAT vient d'être ouvert par WhatsApp le 25 novembre 2026 à 15:05 (heure de N'Djamena), sur : Chrome sur Android.",
    );
    expect(text).toContain("Si c'est vous, il n'y a rien à faire.");
    expect(text).toContain("n'envoyez jamais un code DJAFAT pour une autre personne");
    expect(text).toContain('« Mot de passe oublié ? »');
    expect(text).toContain('déconnecte tous les appareils');
    expect(text).not.toMatch(/https?:|\b\d{6}\b|awa@example\.com/);
  });
});
