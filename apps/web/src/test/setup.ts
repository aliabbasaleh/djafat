/**
 * FEAT-027: component tests opt into `jsdom` per file (`// @vitest-environment jsdom`); the
 * matchers and the cleanup are shared, as in `packages/ui`.
 */
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});
