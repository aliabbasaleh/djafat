import { cx } from '../utils/cx.js';
import { BrandLogo, type BrandImageSource } from './BrandLogo.js';
import styles from './Brand.module.css';

export interface AuthBrandProps {
  /** `djafat/logo.png`, imported by the application. */
  readonly logo: BrandImageSource;
  /** The console's name, the screen's level-1 heading: « Admin », « Restaurant ». */
  readonly appName: string;
  /** The sentence under the heading, unchanged from before (« Connexion réservée au personnel administratif. »). */
  readonly intro?: string;
  readonly className?: string | undefined;
}

/**
 * Top of a console sign-in screen (FEAT-025, SPEC-025-02 R7): the logo
 * (40 px), then the console's name as the level-1 heading, then its sentence.
 * The screen puts it on a white card (`authCard`), since the logo file has a
 * white background.
 */
export function AuthBrand({ logo, appName, intro, className }: AuthBrandProps) {
  return (
    <div className={cx(styles['authBrand'], className)}>
      <BrandLogo src={logo} height={40} priority />
      <h1 className={styles['authTitle']}>{appName}</h1>
      {intro && <p className={styles['authIntro']}>{intro}</p>}
    </div>
  );
}

/** The white card a sign-in screen sits on (logo, heading and form). */
export const authCardClassName: string = styles['authCard'] ?? '';
