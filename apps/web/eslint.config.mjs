import next from '@djafat/eslint-config/next';

export default [
  ...next,
  { ignores: ['.next/**', 'next-env.d.ts', '*.tsbuildinfo'] },
  // FEAT-038 (F-75): links go through the kit's `PageLink` (no advance download on a slow
  // connection). The rule repeats the shared one (no backend import): a later rule replaces it.
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['**/*.spec.tsx', '**/*.spec.ts'],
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
