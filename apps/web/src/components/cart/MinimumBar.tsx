import { minimumTexts, type MinimumState } from '@/lib/minimum';
import styles from './Cart.module.css';

/**
 * FEAT-041 (SPEC-041-03 point 2): below the restaurant's minimum order — « Minimum de commande :
 * 5 000 FCFA », a progress bar, « Plus que 500 FCFA pour le minimum. »
 */
export function MinimumBar({
  state,
  currency,
}: {
  readonly state: MinimumState;
  readonly currency: string;
}) {
  const texts = minimumTexts(state, currency);
  return (
    <div className={styles['minimum']}>
      <p className={styles['minimumLabel']}>{texts.label}</p>
      <progress
        className={styles['minimumProgress']}
        value={state.reachedPercent}
        max={100}
        aria-label={texts.label}
      />
      <p className={styles['minimumHint']}>{texts.hint}</p>
    </div>
  );
}
