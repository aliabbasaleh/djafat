import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { precompress, zstdOf } from './precompress.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'precompress.mjs');
const JS = join('_expo', 'static', 'js', 'web', 'entry-abc123.js');
const folders = [];

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), 'precompress-'));
  folders.push(dir);
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

/** Text that compresses, about `bytes` long: an app file is mostly repeated names and keywords. */
function text(bytes, line) {
  return line.repeat(Math.ceil(bytes / line.length)).slice(0, bytes);
}

/** A build as `expo export` writes it, smaller: SPEC-046-06-SC01's folder. */
function build() {
  return folder({
    [JS]: text(
      2048,
      'function courierHome(state) { return state.online ? "En ligne" : "Hors ligne"; }\n',
    ),
    'index.html': text(
      1229,
      '<div id="root"><meta name="viewport" content="width=device-width" /></div>\n',
    ),
    'metadata.json': '{"version":0,"bundler":"metro","fileMetadata":{}}',
    'assets/connexion.png': randomBytes(3000),
  });
}

const has = (dir, name) => existsSync(join(dir, name));

afterEach(() => {
  for (const dir of folders.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('SPEC-046-06 — the web build sent already compressed (F-81)', () => {
  it('SPEC-046-06-SC01 — the text files get a smaller .br and .zst that give back the exact file; the small JSON and the image none', () => {
    const dir = build();
    const result = precompress(dir);
    for (const name of [JS, 'index.html']) {
      const original = readFileSync(join(dir, name));
      const br = readFileSync(join(dir, `${name}.br`));
      const zst = readFileSync(join(dir, `${name}.zst`));
      expect(br.length).toBeLessThan(original.length);
      expect(zst.length).toBeLessThan(original.length);
      expect(zlib.brotliDecompressSync(br).equals(original)).toBe(true);
      expect(zlib.zstdDecompressSync(zst).equals(original)).toBe(true);
    }
    for (const name of ['metadata.json', 'assets/connexion.png']) {
      expect(has(dir, `${name}.br`)).toBe(false);
      expect(has(dir, `${name}.zst`)).toBe(false);
    }
    expect(result).toMatchObject({ files: 2, bytes: 2048 + 1229, zstd: true });
    expect(result.br.count).toBe(2);
    expect(result.zst.count).toBe(2);
  });

  it('SPEC-046-06-SC01 — R2: one summary line, with the file count and the bytes before and after', () => {
    const result = precompress(build());
    expect(result.line).not.toContain('\n');
    expect(result.line).toBe(
      `precompress: 2 text files (3277 bytes) → 2 .br (${result.br.bytes} bytes), 2 .zst (${result.zst.bytes} bytes)`,
    );
  });

  it('SPEC-046-06-SC01 — R1: the Brotli copy is quality 11 in text mode, the zstd copy level 19', () => {
    const dir = build();
    precompress(dir);
    const original = readFileSync(join(dir, JS));
    const best = zlib.brotliCompressSync(original, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: original.length,
      },
    });
    const level19 = zlib.zstdCompressSync(original, {
      params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 },
    });
    expect(readFileSync(join(dir, `${JS}.br`)).equals(best)).toBe(true);
    expect(readFileSync(join(dir, `${JS}.zst`)).equals(level19)).toBe(true);
  });

  it('SPEC-046-06-SC02 — a text file that does not compress keeps no copy', () => {
    const dir = folder({ 'random.txt': randomBytes(4096) });
    const result = precompress(dir);
    expect(has(dir, 'random.txt.br')).toBe(false);
    expect(has(dir, 'random.txt.zst')).toBe(false);
    expect(result).toMatchObject({ files: 0, bytes: 0 });
  });

  it('SPEC-046-06-SC05 — a Node without zstd: the .br copies only, and the line says zstd is missing', () => {
    const dir = build();
    const zstd = zstdOf({ ...zlib, zstdCompressSync: undefined });
    expect(zstd).toBeNull();
    const result = precompress(dir, { zstd, nodeVersion: 'v22.12.0' });
    expect(has(dir, `${JS}.br`)).toBe(true);
    expect(has(dir, 'index.html.br')).toBe(true);
    expect(has(dir, `${JS}.zst`)).toBe(false);
    expect(has(dir, 'index.html.zst')).toBe(false);
    expect(result.zstd).toBe(false);
    expect(result.line).toBe(
      `precompress: 2 text files (3277 bytes) → 2 .br (${result.br.bytes} bytes); zstd missing in Node v22.12.0: no .zst copies`,
    );
  });

  it('SPEC-046-06-SC06 — a copy without its file, and one beside a file now too small, are removed', () => {
    const dir = folder({
      'ancien.js.br': 'old',
      'petit.json': '{"version":0,"bundler":"metro","fileMetadata":{}}',
      'petit.json.zst': 'old',
    });
    precompress(dir);
    expect(has(dir, 'ancien.js.br')).toBe(false);
    expect(has(dir, 'petit.json.zst')).toBe(false);
    expect(has(dir, 'petit.json')).toBe(true);
  });

  it('SPEC-046-06-SC06 — R2: run again on a changed file, the copies follow the new file', () => {
    const dir = build();
    precompress(dir);
    const changed = text(
      4096,
      'export const OFFLINE = "Hors connexion : aucune course ne peut vous arriver.";\n',
    );
    writeFileSync(join(dir, JS), changed);
    precompress(dir);
    expect(zlib.brotliDecompressSync(readFileSync(join(dir, `${JS}.br`))).toString()).toBe(changed);
    expect(zlib.zstdDecompressSync(readFileSync(join(dir, `${JS}.zst`))).toString()).toBe(changed);
  });

  it('SPEC-046-06-SC01 — run alone on a folder, it writes the copies and prints its one line', () => {
    const dir = build();
    const run = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toMatch(/^precompress: 2 text files \(3277 bytes\) → 2 \.br/);
    expect(has(dir, `${JS}.br`)).toBe(true);
    expect(has(dir, 'index.html.zst')).toBe(true);
  });

  it('SPEC-046-06 Erreurs — a folder it cannot read fails the run, with no copy written', () => {
    const missing = join(tmpdir(), `precompress-missing-${process.pid}`);
    const run = spawnSync(process.execPath, [SCRIPT, missing], { encoding: 'utf8' });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('precompress failed');
    expect(existsSync(missing)).toBe(false);
  });
});
