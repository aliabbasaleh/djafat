import type { ApplicationStatus } from '@djafat/core';

/**
 * FEAT-052 (SPEC-052-02, SPEC-052-04): the words of the welcome and of the pending page, the same in
 * the restaurant's console and in the courier's app. Pure — each portal draws them its own way.
 */

export type ApplicantType = 'courier' | 'restaurant';

/** « Mahamat Ali » → « Mahamat »: how the pages greet; null when the name is unknown. */
export function firstNameOf(fullName: string | null | undefined): string | null {
  return fullName?.trim().split(/\s+/)[0] || null;
}

export interface WelcomeView {
  readonly greeting: string;
  /** What comes next, in order. */
  readonly steps: ReadonlyArray<{ readonly title: string; readonly text: string }>;
}

/** SPEC-052-02 R1, R2: « Bienvenue chez DJAFAT, Mahamat ! », then the three steps to come. */
export function welcomeView(type: ApplicantType, fullName: string | null | undefined): WelcomeView {
  const name = firstNameOf(fullName);
  return {
    greeting: name ? `Bienvenue chez DJAFAT, ${name} !` : 'Bienvenue chez DJAFAT !',
    steps: [
      {
        title: 'Complétez votre dossier',
        text: 'À votre rythme : ce que vous remplissez est gardé.',
      },
      {
        title: 'DJAFAT vérifie',
        text: 'Vous suivez votre demande ici, et un e-mail vous donne la réponse.',
      },
      type === 'courier'
        ? {
            title: 'Recevez des courses',
            text: 'Passez « En ligne » : les courses arrivent sur votre écran.',
          }
        : {
            title: 'Recevez des commandes',
            text: 'Votre restaurant devient visible des clients.',
          },
    ],
  };
}

export type TrackState = 'done' | 'current' | 'next';

export interface TrackStage {
  readonly title: string;
  readonly detail: string;
  readonly state: TrackState;
}

export interface PendingView {
  readonly title: string;
  readonly badge: string;
  readonly stages: readonly TrackStage[];
  readonly note: string;
}

const SENT_AT = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Ndjamena',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** « 1 janvier à 21:40 », N'Djamena's time; empty when the date is unknown. */
export function sentAtText(iso: string | null): string {
  const at = iso ? new Date(iso) : null;
  return at && !Number.isNaN(at.getTime()) ? SENT_AT.format(at) : '';
}

/**
 * SPEC-052-04 R1, R2: the page after « Envoyer pour validation » — only while DJAFAT checks; null for
 * any other state, which has its own page.
 */
export function pendingView(
  type: ApplicantType,
  application: { readonly status: ApplicationStatus; readonly submittedAt: string | null },
  fullName: string | null | undefined,
): PendingView | null {
  if (application.status !== 'pending_review') return null;
  const name = firstNameOf(fullName);
  return {
    title: name ? `Merci ${name}, votre dossier est envoyé !` : 'Merci, votre dossier est envoyé !',
    badge: 'En attente de validation',
    stages: [
      {
        title: 'Dossier envoyé',
        detail: sentAtText(application.submittedAt) || 'Reçu par DJAFAT',
        state: 'done',
      },
      { title: 'DJAFAT vérifie votre dossier', detail: 'En cours', state: 'current' },
      {
        title: 'Validation',
        detail:
          type === 'courier'
            ? 'Vous pourrez passer « En ligne »'
            : 'Votre restaurant sera visible des clients',
        state: 'next',
      },
    ],
    note: 'Vous n’avez rien à faire pour le moment. DJAFAT vous écrit par e-mail dès que votre dossier est vérifié.',
  };
}

/** What a stage is, for a reader who does not see its icon. */
export const TRACK_STATE_TEXT: Readonly<Record<TrackState, string>> = {
  done: 'fait',
  current: 'en cours',
  next: 'à venir',
};
