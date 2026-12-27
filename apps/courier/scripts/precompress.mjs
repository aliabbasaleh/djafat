#!/usr/bin/env node
// FEAT-046 (F-81, SPEC-046-06): beside each text file of the web build of at least 1 024 bytes, its
// Brotli copy (`<file>.br`, quality 11, text mode) and its zstd copy (`<file>.zst`, level 19), each
// kept only when smaller than the file. Caddy's `file_server { precompressed br zstd }` sends them as
// they are, instead of compressing on the fly at a faster, weaker level: the test bench
// (`scripts/e2e/browser/run.mjs`), and production once its Caddyfile says the same (B-96, the
// server owner's). Run by `build-web.mjs` after the export, or alone:
// `node scripts/precompress.mjs <folder>`.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';

/** R1: the text files worth a copy; images and fonts already compressed are left alone. */
export const TEXT_EXTENSIONS = new Set([
  '.html',
  '.js',
  '.css',
  '.json',
  '.svg',
  '.txt',
  '.map',
  '.ttf',
]);
/** R1: below this size a copy saves too little to be worth a file. */
export const MIN_BYTES = 1024;
/** The copies this script writes, and the only files it ever removes. */
export const COPY_EXTENSIONS = ['.br', '.zst'];

function brotli(data) {
  return zlib.brotliCompressSync(data, {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
      [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length,
    },
  });
}

/**
 * zstd at level 19, or null when this Node has none (`zstdCompressSync` came with Node 22.15; the
 * repository still accepts 20.19 and 22.12): the build then writes the Brotli copies only and says
 * so (FEAT-046-Q23). `zlibModule` lets the tests stand in for such a Node.
 */
export function zstdOf(zlibModule = zlib) {
  const compress = zlibModule.zstdCompressSync;
  if (typeof compress !== 'function') return null;
  const level = zlibModule.constants.ZSTD_c_compressionLevel;
  return (data) => compress(data, { params: { [level]: 19 } });
}

function filesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path);
    return entry.isFile() ? [path] : [];
  });
}

/**
 * Writes the copies of every text file under `dir` and returns what it wrote, with its one-line
 * summary (R2). Every copy already there is removed first, so none outlives its file or a change of
 * it: a copy whose file is gone, too small or no longer smaller never stays (FEAT-046-Q23). A
 * compression that throws stops everything (the build fails; a half-compressed one never ships).
 */
export function precompress(dir, { zstd = zstdOf(), nodeVersion = process.version } = {}) {
  const files = filesUnder(dir);
  for (const file of files) {
    if (COPY_EXTENSIONS.includes(extname(file))) rmSync(file);
  }
  const written = { files: 0, bytes: 0, br: { count: 0, bytes: 0 }, zst: { count: 0, bytes: 0 } };
  for (const file of files) {
    if (!TEXT_EXTENSIONS.has(extname(file).toLowerCase())) continue;
    const data = readFileSync(file);
    if (data.length < MIN_BYTES) continue;
    const copies = [['.br', brotli(data), written.br]];
    if (zstd) copies.push(['.zst', zstd(data), written.zst]);
    let kept = false;
    for (const [extension, packed, total] of copies) {
      if (packed.length >= data.length) continue;
      writeFileSync(file + extension, packed);
      total.count += 1;
      total.bytes += packed.length;
      kept = true;
    }
    if (kept) {
      written.files += 1;
      written.bytes += data.length;
    }
  }
  const after = [`${written.br.count} .br (${written.br.bytes} bytes)`];
  if (zstd) after.push(`${written.zst.count} .zst (${written.zst.bytes} bytes)`);
  const missing = zstd ? '' : `; zstd missing in Node ${nodeVersion}: no .zst copies`;
  const line = `precompress: ${written.files} text files (${written.bytes} bytes) → ${after.join(', ')}${missing}`;
  return { ...written, zstd: Boolean(zstd), line };
}

// Run alone: `node scripts/precompress.mjs <folder>`.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: node scripts/precompress.mjs <folder>');
    process.exit(2);
  }
  try {
    console.log(precompress(resolve(dir)).line);
  } catch (err) {
    console.error(`precompress failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
