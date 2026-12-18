import { fileURLToPath } from 'node:url';

/**
 * FEAT-022 photos (restaurant logos and covers) are served by the API itself
 * (`<API>/v1/files/public-…`): `next/image` must accept that host, read from
 * the address the site calls — `https://api.<domaine>/v1` in production (a
 * build argument, `infra/deploy/next.Dockerfile`). No port is pinned, so a
 * development API on another port works too.
 */
const api = new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001/v1');

/**
 * FEAT-025 (SPEC-025-05 R2): `*.dev.tsx` files are routes in development only —
 * the design gallery (`app/galerie/page.dev.tsx`) does not exist in a production
 * build, which answers 404 like any unknown address. (A `notFound()` inside the
 * page answers 200: the root `loading.tsx` has already sent the page shell.)
 */
const devOnlyPages = process.env.NODE_ENV === 'production' ? [] : ['dev.tsx'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  pageExtensions: [...devOnlyPages, 'tsx', 'ts', 'jsx', 'js'],
  poweredByHeader: false,
  // Shared workspace packages ship TS/CJS — let Next transpile them.
  transpilePackages: [
    '@djafat/core',
    '@djafat/sdk',
    '@djafat/tokens',
    '@djafat/i18n',
    '@djafat/types',
    '@djafat/ui',
  ],
  // Stable since Next.js 15.5 (was `experimental.typedRoutes`).
  typedRoutes: true,
  images: {
    // FEAT-038 (F-75): AVIF first, WebP otherwise — photos about half the size of WebP for the same
    // look (home 185 → 93 KiB, a restaurant 101 → 54 KiB on a phone). The server encodes each size
    // once, slower than WebP, then keeps it.
    formats: ['image/avif', 'image/webp'],
    // FEAT-037 (F-72): 192 added to Next's list — an 88 px dish photo on a phone (×1.75 to ×2) took
    // the 256 px file; it now takes 192 px, about 45 % fewer pixels (Lighthouse « responsive images »).
    imageSizes: [16, 32, 48, 64, 96, 128, 192, 256, 384],
    // Seed fixtures only (docs/20 §47) — real restaurant photos go through
    // the ObjectStorage-backed upload path prepared (not built) in Bloc 2
    // (docs/20 §37-§38). `next/image` gives lazy loading + responsive
    // sizes for free, which the low-bandwidth requirement (docs/20 §40)
    // explicitly asks for.
    remotePatterns: [
      { protocol: 'https', hostname: 'placehold.co' },
      // FEAT-031 (SPEC-031-01 R1): the demo's dish photos, free (CC0), on the WordPress Photo Directory's CDN.
      { protocol: 'https', hostname: 'pd.w.org', pathname: '/**' },
      {
        protocol: api.protocol === 'https:' ? 'https' : 'http',
        hostname: api.hostname,
        pathname: '/v1/files/**',
      },
    ],
  },
  webpack: (config) => {
    // pnpm workspace deps are symlinks; webpack follows them to their real
    // path (packages/sdk/dist/...) BEFORE testing the default
    // `exclude: /node_modules/` rule, so a pre-built CJS workspace package
    // slips past that exclusion and gets run through Next's dev-mode
    // React-Refresh loader as if it were first-party ESM source — hence
    // "Cannot use 'import.meta' outside a module" on `import.meta.webpackHot`.
    config.resolve.symlinks = false;
    // FEAT-038 (F-75): the kit, the SDK and the domain package are bundled from their ES-module
    // sources, not their CommonJS builds, so a page only ships what it imports (with `sideEffects`
    // in their package.json). From the builds, every page carried the whole kit (24 KiB compressed),
    // the whole SDK (28 KiB) and the whole domain package (14 KiB: ledger, dispatch…). The API and
    // the tests keep using the builds.
    config.resolve.alias = {
      ...config.resolve.alias,
      '@djafat/ui$': fileURLToPath(new URL('../../packages/ui/src/index.ts', import.meta.url)),
      '@djafat/sdk$': fileURLToPath(new URL('../../packages/sdk/src/index.ts', import.meta.url)),
      '@djafat/core$': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
    };
    // The sources import their siblings as `./x.js` (TypeScript's ES-module style).
    config.resolve.extensionAlias = { '.js': ['.ts', '.tsx', '.js'] };
    return config;
  },
};

export default nextConfig;
