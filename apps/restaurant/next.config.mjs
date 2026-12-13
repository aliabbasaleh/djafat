import { fileURLToPath } from 'node:url';

/** The API's address, as the console calls it (a build argument in production). */
const api = new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/v1');

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  // FEAT-038 (F-75): the menu's dish thumbnails go through the image optimiser (AVIF, 64/128 px)
  // instead of loading the original photo; the same hosts as the site (`apps/web/next.config.mjs`).
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'pd.w.org', pathname: '/**' },
      {
        protocol: api.protocol === 'https:' ? 'https' : 'http',
        hostname: api.hostname,
        pathname: '/v1/files/**',
      },
    ],
  },
  transpilePackages: [
    '@djafat/sdk',
    '@djafat/tokens',
    '@djafat/i18n',
    '@djafat/types',
    '@djafat/ui',
  ],
  webpack: (config) => {
    // pnpm workspace deps are symlinks; webpack follows them to their real
    // path (packages/sdk/dist/...) BEFORE testing the default
    // `exclude: /node_modules/` rule, so a pre-built CJS workspace package
    // slips past that exclusion and gets run through Next's dev-mode
    // React-Refresh loader as if it were first-party ESM source — hence
    // "Cannot use 'import.meta' outside a module" on `import.meta.webpackHot`.
    config.resolve.symlinks = false;
    // FEAT-038 (F-75): the SDK and the domain package are bundled from their ES-module sources, not
    // their CommonJS builds, so a page only ships what it imports (with `sideEffects` in their
    // package.json): 17 to 18 KiB less on each page. The kit stays on its build here: from its
    // sources its styles came as 7 small files instead of 4, which delayed the board by 1.2 s on a
    // slow phone (measured, FEAT-038 progress). The site takes the kit from its sources too.
    config.resolve.alias = {
      ...config.resolve.alias,
      '@djafat/sdk$': fileURLToPath(new URL('../../packages/sdk/src/index.ts', import.meta.url)),
      '@djafat/core$': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
    };
    // The sources import their siblings as `./x.js` (TypeScript's ES-module style).
    config.resolve.extensionAlias = { '.js': ['.ts', '.tsx', '.js'] };
    return config;
  },
};
