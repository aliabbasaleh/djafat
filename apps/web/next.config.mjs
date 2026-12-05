/**
 * D1.3.2: the API's own host, derived from `NEXT_PUBLIC_API_BASE_URL` (already
 * set for every deploy, Bloc 10) — real uploaded photos are served from there
 * (`ObjectStorage`-backed, FilesController), so `next/image` must allow it or
 * every uploaded product photo fails to render (review of D1.3.1-era gap,
 * "prepared not built").
 */
function apiRemotePattern() {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base) return null;
  try {
    const url = new URL(base);
    return {
      protocol: url.protocol.replace(':', ''),
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
    };
  } catch {
    return null;
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
    // `placehold.co`: seed fixtures only (docs/20 §47). The API's own host:
    // real restaurant/product photos, uploaded through the ObjectStorage-
    // backed path (docs/20 §37-§38, D1.3.2). `next/image` gives lazy loading
    // + responsive sizes for free, which the low-bandwidth requirement
    // (docs/20 §40) explicitly asks for.
    remotePatterns: [
      { protocol: 'https', hostname: 'placehold.co' },
      ...(apiRemotePattern() ? [apiRemotePattern()] : []),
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
    return config;
  },
};

export default nextConfig;
