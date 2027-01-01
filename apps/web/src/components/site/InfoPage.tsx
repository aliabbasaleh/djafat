import type { ReactNode } from 'react';
import { ReadingPage } from '@djafat/ui';
import { FOOTER_LINKS } from './SiteFooter';

/**
 * FEAT-053 (SPEC-053-01 R8): « Accessibilité », « À propos » and « Contact », with the layout of the
 * two legal texts (`LegalText`), and named as in the footer, which is what leads to them.
 */
export function InfoPage({
  path,
  lede,
  children,
}: {
  readonly path: '/accessibilite' | '/a-propos' | '/contact';
  readonly lede: string;
  readonly children: ReactNode;
}) {
  const title = FOOTER_LINKS.find((link) => link.href === path)!.label;
  return (
    <ReadingPage title={title} lede={lede}>
      {children}
    </ReadingPage>
  );
}
