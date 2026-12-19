// Non-regression for the Windows `spawn()` bug in `run.mjs`: `start()` used `shell: isWin` for every
// child, including `process.execPath` itself — on Windows, `shell: true` runs the command through
// `cmd.exe`, which splits an unquoted path on its spaces (`C:\Program Files\nodejs\node.exe` becomes
// `'C:\Program'`, `'Files\nodejs\node.exe'`). `start()` now takes an explicit `shell` argument (still
// defaulting to `isWin`, needed for the `next.cmd` launchers), and the API/worker callers pass
// `shell: false` — a direct executable path never needs a shell, on either OS.
//
// The fixture is a copy of this machine's own `process.execPath` placed under a directory whose name
// contains a space, so the test reproduces the exact real-world layout (Node under `C:\Program
// Files\nodejs\node.exe`) instead of a path that merely looks risky.
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { start, stopAll, children } from './run.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const LOGS = path.join(ROOT, '.cache/e2e/logs');
const isWin = process.platform === 'win32';

let spacedDir;
let spacedNode;

before(() => {
  fs.mkdirSync(LOGS, { recursive: true });
  spacedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'djafat e2e spawn test '));
  spacedNode = path.join(spacedDir, path.basename(process.execPath));
  fs.copyFileSync(process.execPath, spacedNode);
  if (!isWin) fs.chmodSync(spacedNode, 0o755);
  assert.ok(spacedNode.includes(' '), 'the fixture path must actually contain a space');
});

after(() => {
  // Anything still tracked got a real chance to exit in its own test; this only catches leftovers.
  stopAll();
  children.length = 0;
  fs.rmSync(spacedDir, { recursive: true, force: true });
});

function readLog(name) {
  return fs.readFileSync(path.join(LOGS, `${name}.log`), 'utf8');
}

function waitForExit(p, ms = 10_000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`did not exit within ${ms}ms`)), ms);
    p.on('exit', (code) => {
      clearTimeout(timer);
      resolve(code);
    });
  });
}

describe('start() against a Node executable copied to a path containing a space', () => {
  it('passes arguments, environment and cwd through correctly, with shell: false', async () => {
    const name = 'spawn-fixture-ok';
    const cwd = os.tmpdir();
    const script =
      'console.log(JSON.stringify({argv: process.argv.slice(1), cwd: process.cwd(), v: process.env.DJAFAT_TEST_VAR ?? null}))';
    const p = start(
      name,
      spacedNode,
      ['-e', script, 'arg1', 'arg two'],
      { DJAFAT_TEST_VAR: 'hello' },
      cwd,
      false,
    );
    const code = await waitForExit(p);
    assert.equal(code, 0);
    const out = JSON.parse(readLog(name));
    assert.deepEqual(out.argv, ['arg1', 'arg two']);
    assert.equal(out.v, 'hello');
    assert.equal(path.resolve(out.cwd), path.resolve(cwd));
  });

  it('would fail under the previous shell: true behaviour on Windows (the bug this fixes)', async (t) => {
    if (!isWin) {
      t.skip('the historical bug only manifests on Windows (shell: true routes through cmd.exe)');
      return;
    }
    const name = 'spawn-fixture-old-bug';
    const p = start(
      name,
      spacedNode,
      ['-e', 'console.log("should never run")'],
      {},
      os.tmpdir(),
      true,
    );
    const code = await waitForExit(p);
    assert.notEqual(
      code,
      0,
      'cmd.exe should have failed to resolve the unquoted, space-split path',
    );
  });

  it('propagates a non-zero exit code', async () => {
    const name = 'spawn-fixture-exit-code';
    const p = start(name, spacedNode, ['-e', 'process.exit(7)'], {}, os.tmpdir(), false);
    const code = await waitForExit(p);
    assert.equal(code, 7);
  });

  it('surfaces a startup error for a nonexistent executable instead of hanging', async () => {
    const missing = path.join(spacedDir, 'does-not-exist.exe');
    const errored = await new Promise((resolve) => {
      const p = start('spawn-fixture-missing', missing, [], {}, os.tmpdir(), false);
      p.on('error', () => resolve(true));
      p.on('exit', () => resolve(false));
      setTimeout(() => resolve(false), 5000);
    });
    assert.equal(errored, true);
  });

  it('stopAll() actually terminates a still-running child', async () => {
    const name = 'spawn-fixture-long-running';
    const p = start(
      name,
      spacedNode,
      ['-e', 'setInterval(() => {}, 1000)'],
      {},
      os.tmpdir(),
      false,
    );
    // Give it a moment to actually be up before killing it.
    await new Promise((r) => setTimeout(r, 300));
    const exited = waitForExit(p, 10_000);
    stopAll();
    const code = await exited;
    assert.notEqual(code, 0); // killed, not a clean exit(0) it never called itself
    children.length = 0; // stopAll() doesn't clear the list itself; avoid double-kill in after()
  });
});
