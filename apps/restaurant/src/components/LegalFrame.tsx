import type { ReactNode } from 'react';
import { BrandLogo, LegalText, cx, type LegalArticle } from '@djafat/ui';
import { logo } from '@/components/brand';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/signup';
import styles from './LegalFrame.module.css';

const TEXTS = [
  { href: TERMS_PATH, label: 'Conditions d’utilisation' },
  { href: PRIVACY_PATH, label: 'Confidentialité' },
] as const;

/** The version a restaurant accepts. To change with the texts. */
const VERSION = '1er janvier 2027';

/**
 * FEAT-053 (SPEC-053-02 R2 to R4): one of the restaurants' two texts, in the console without its menu.
 * It is read before there is an account, and in a tab of its own afterwards: the console left open
 * beside it keeps ringing. Plain links: these pages carry no script of their own.
 */
export function LegalFrame({
  path,
  lede,
  articles,
  closing,
}: {
  readonly path: (typeof TEXTS)[number]['href'];
  readonly lede: string;
  readonly articles: readonly LegalArticle[];
  readonly closing: ReactNode;
}) {
  const title = TEXTS.find((text) => text.href === path)!.label;
  return (
    <>
      <header className={cx(styles['bar'])}>
        <div className={cx(styles['inner'])}>
          <a href="/restaurant" className={cx(styles['brand'])} aria-label="DJAFAT Restaurant">
            <BrandLogo src={logo} height={28} alt="" priority />
            <span>Restaurant</span>
          </a>
          <nav aria-label="Textes" className={cx(styles['texts'])}>
            {TEXTS.map((text) => (
              <a
                key={text.href}
                href={text.href}
                aria-current={text.href === path ? 'page' : undefined}
              >
                {text.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <LegalText
        title={title}
        lede={lede}
        version={VERSION}
        articles={articles}
        closing={closing}
      />
    </>
  );
}
