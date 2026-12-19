#!/usr/bin/env node
// FEAT-040 (F-76): `pnpm build:web [-- <expo export options>]` — the web export with Expo's
// tree-shaking (still experimental in Expo 53): the parts of the libraries the app never uses are
// left out of the file (measured: about 8 % less to download). Only this web build turns it on; the
// phone builds (`build`) do not. Options such as `--clear` go to `expo export`.
import { spawnSync } from 'node:child_process';

// `pnpm build:web -- --clear` hands over a literal `--` first: dropped, so the options reach expo.
const options = process.argv.slice(2).filter((arg, i) => !(i === 0 && arg === '--'));
const result = spawnSync(
  'expo',
  ['export', '--platform', 'web', '--output-dir', 'dist-web', ...options],
  {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      EXPO_UNSTABLE_TREE_SHAKING: '1',
      EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH: '1',
    },
  },
);
process.exit(result.status ?? 1);
