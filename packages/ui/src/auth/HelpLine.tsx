import { Icon } from '../icons/Icon.js';
import styles from './Auth.module.css';

/**
 * FEAT-029 (SPEC-029-01 R4): « Besoin d'aide ? Écrivez-nous sur WhatsApp »,
 * under a sign-in form. `href` is the WhatsApp link of DJAFAT's number
 * (`whatsappHelpHref` in `@djafat/sdk`); no link, no line.
 */
export function HelpLine({ href }: { readonly href: string | null | undefined }) {
  if (!href) return null;
  return (
    <p className={styles['helpLine']}>
      <Icon name="message-circle" size={16} />
      <span>
        Besoin d’aide ?{' '}
        <a href={href} target="_blank" rel="noopener noreferrer">
          Écrivez-nous sur WhatsApp
        </a>
      </span>
    </p>
  );
}
