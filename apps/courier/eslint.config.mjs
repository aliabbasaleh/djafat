import base from '@djafat/eslint-config/base';
import react from '@djafat/eslint-config/react';

export default [
  ...base,
  ...react,
  {
    ignores: [
      '.expo/**',
      'dist/**',
      'dist-web/**',
      'expo-env.d.ts',
      'babel.config.js',
      'metro.config.js',
      // FEAT-040: `scripts/build-web.mjs`, a small Node build utility outside the app's TypeScript
      // project (as the kit's `scripts/`).
      'scripts/**',
      '*.tsbuildinfo',
    ],
  },
  {
    files: ['**/*.tsx'],
    languageOptions: { globals: { __DEV__: 'readonly' } },
    rules: {
      // RN inline styles are idiomatic; the design-lint runs on tokens only.
      'no-restricted-syntax': 'off',
    },
  },
];
