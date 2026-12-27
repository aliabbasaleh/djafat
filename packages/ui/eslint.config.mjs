import next from '@djafat/eslint-config/next';

export default [
  ...next,
  // `scripts/copy-assets.mjs` is a small standalone Node build utility, not
  // part of the typed package source (no tsconfig `include` covers it, same
  // as any other *.config.* file already exempted by the base config).
  { ignores: ['dist/**', '*.tsbuildinfo', 'scripts/**'] },
  // FEAT-038 (F-75): links go through the kit's `PageLink` (no advance download on a slow
  // connection). The rule repeats the shared one (no backend import): a later rule replaces it.
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['src/navigation/PageLink.tsx', '**/*.spec.tsx', '**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'next/link',
              message:
                'Use PageLink from @djafat/ui: it skips advance downloads on slow connections (FEAT-038).',
            },
          ],
          patterns: [
            {
              group: ['@djafat/api', '@djafat/worker', '**/apps/api/**', '**/apps/worker/**'],
              message: 'Frontends talk to the backend only through @djafat/sdk (HTTP).',
            },
          ],
        },
      ],
    },
  },
];
