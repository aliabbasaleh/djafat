import type { Metadata } from 'next';
import { toCssRootBlock } from '@djafat/tokens';
import { brandIcons } from '@djafat/ui';
import { icon } from '@/components/brand';
import { brandFont } from './fonts';

export const metadata: Metadata = {
  title: 'DJAFAT Admin',
  description: 'Back-office DJAFAT',
  // FEAT-025 (SPEC-025-02 R10): djafat/icon.png, sent at 48 and 256 px.
  icons: brandIcons(icon),
};

/**
 * The admin app shell (Bloc 9, docs/30 §admin-web). Deliberately minimal —
 * the real navigation/auth gate lives in `app/admin/layout.tsx`, scoped to
 * the `/admin/**` segment only, so `/login` never sees it (no redirect
 * loop). This root layout is just the HTML/CSS skeleton, same pattern as
 * `apps/web`.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={brandFont.variable}>
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: `*{box-sizing:border-box}body{margin:0;font-family:var(--djafat-font-sans,var(--djafat-type-family,system-ui,sans-serif));font-size:calc(var(--djafat-type-size-body) * 1px);font-variant-numeric:tabular-nums;background:var(--djafat-color-bg-canvas);color:var(--djafat-color-text-primary)}:focus-visible{outline:3px solid var(--djafat-color-focus-ring);outline-offset:2px}button,input,select,textarea{font-family:inherit}a{color:var(--djafat-color-text-brand)}\n${toCssRootBlock()}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
