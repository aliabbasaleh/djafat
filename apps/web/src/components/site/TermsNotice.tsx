import { cx } from '@djafat/ui';
import styles from './TermsNotice.module.css';

/** Opened in another tab: the form keeps what was typed, the cart the choices made. */
function TermsLink({ href, children }: { readonly href: string; readonly children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={`${children} (nouvel onglet)`}>
      {children}
    </a>
  );
}

/**
 * FEAT-051 (SPEC-051-11, F-89): under « Créer mon compte » and « Commander », the two acts that
 * « Conditions d’utilisation » counts as agreeing to it. « Confidentialité » is given to read, not to
 * accept: it informs, and what needs an agreement asks for it where it happens (position, microphone).
 * The customer app says the same words (`apps/mobile/lib/terms.ts`): change both together.
 */
export function TermsNotice({
  act,
  className,
}: {
  readonly act: 'signup' | 'order';
  readonly className?: string | undefined;
}) {
  return (
    <p className={cx(styles['notice'], className)}>
      {act === 'signup' ? 'En créant votre compte' : 'En commandant'}, vous acceptez les{' '}
      <TermsLink href="/conditions">Conditions d’utilisation</TermsLink>. À lire aussi{'\u00a0'}:{' '}
      <TermsLink href="/confidentialite">Confidentialité</TermsLink>.
    </p>
  );
}
