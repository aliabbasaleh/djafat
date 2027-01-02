import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * The site's tsconfig keeps JSX as is for Next.js (`"jsx": "preserve"`);
 * tests that import a page (FEAT-025, `app/galerie/page.spec.tsx`) need it
 * compiled, and the `@/` alias resolved.
 */
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // The kit's compiled CommonJS files `require()` their CSS modules, which
      // bypasses Vite: tests read its TypeScript source, as its own tests do.
      // FEAT-052: its second entry first — the alias below would read it as a file of `index.ts`.
      '@djafat/ui/category-icon': fileURLToPath(
        new URL('../../packages/ui/src/icons/CategoryIcon.tsx', import.meta.url),
      ),
      '@djafat/ui': fileURLToPath(new URL('../../packages/ui/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.spec.{ts,tsx}'],
    environment: 'node',
    // FEAT-027: shared matchers and cleanup; component tests choose `jsdom` in their first line.
    setupFiles: ['./src/test/setup.ts'],
  },
});
