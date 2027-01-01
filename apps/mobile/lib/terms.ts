/** The two acts that « Conditions d’utilisation » counts as agreeing to it. */
export type TermsAct = 'signup' | 'order';

/** A piece of the line; with an address, a link to that page of the site. */
export interface NoticePart {
  readonly text: string;
  readonly url: string | null;
}

/**
 * FEAT-051 (SPEC-051-11 R6, F-89): the line under « Créer mon compte » and « Commander », in the
 * site's own words (`apps/web/src/components/site/TermsNotice.tsx`): change both together. When the
 * site's address is not known, the words stay, without links. Pure.
 */
export function termsNotice(act: TermsAct, siteUrl: string | null): readonly NoticePart[] {
  const page = (path: string) => (siteUrl ? `${siteUrl}${path}` : null);
  const before = act === 'signup' ? 'En créant votre compte' : 'En commandant';
  return [
    { text: `${before}, vous acceptez les `, url: null },
    { text: 'Conditions d’utilisation', url: page('/conditions') },
    { text: '. À lire aussi\u00a0: ', url: null },
    { text: 'Confidentialité', url: page('/confidentialite') },
    { text: '.', url: null },
  ];
}
