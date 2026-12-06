import { Icon } from '../icons/Icon.js';
import styles from './Auth.module.css';

/** FEAT-029 (SPEC-029-04 R8): « Compte créé » with its green check, announced. */
export function SuccessCheck({ text }: { readonly text: string }) {
  return (
    <p className={styles['success']} role="status">
      <span className={styles['successIcon']}>
        <Icon name="circle-check" size={24} />
      </span>
      {text}
    </p>
  );
}
