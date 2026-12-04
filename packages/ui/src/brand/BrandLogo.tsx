import Image, { type StaticImageData } from 'next/image';
import { cx } from '../utils/cx.js';
import styles from './Brand.module.css';

/** Width divided by height of `djafat/logo.png` (2023 × 777). */
export const LOGO_RATIO = 2023 / 777;

/** `djafat/logo.png` or `djafat/icon.png` as the application imported it, or its URL. */
export type BrandImageSource = StaticImageData | string;

export interface BrandLogoProps {
  readonly src: BrandImageSource;
  /** Displayed height in px; the width follows the file's proportions. Never under 24 (SPEC-025-02 R3). */
  readonly height: number;
  readonly alt?: string;
  readonly priority?: boolean;
  readonly className?: string | undefined;
}

/**
 * The DJAFAT logo, shown as it is in `djafat/` (FEAT-025, SPEC-025-02): same
 * drawing, colours and proportions, always on a white surface (the file has
 * an opaque white background). Width and height are declared, so nothing
 * moves while it loads; `next/image` sends a copy reduced to the displayed
 * size, the file itself is never edited.
 */
export function BrandLogo({
  src,
  height,
  alt = 'DJAFAT',
  priority = false,
  className,
}: BrandLogoProps) {
  // The imported file knows its own size: replacing djafat/logo.png keeps the box right.
  const ratio = typeof src === 'string' ? LOGO_RATIO : src.width / src.height;
  return (
    <Image
      src={src}
      alt={alt}
      height={height}
      width={Math.round(height * ratio)}
      priority={priority}
      className={cx(styles['logo'], className)}
    />
  );
}
