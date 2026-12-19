// e2e-isolation (TEST-14): `verify --full` gives the browser suite its own fresh database and Redis
// index, as CI's « parcours dans un navigateur » job does, instead of the one `test:int` just used.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import {
  createDatabaseSql,
  dropDatabaseSql,
  e2eDatabaseUrl,
  e2eRedisUrl,
  flushRedisDb,
} from '../lib/e2e-isolation.mjs';

describe('e2eDatabaseUrl', () => {
  it('names a database of its own next to the one given, keeping everything else', () => {
    const { url, name } = e2eDatabaseUrl(
      'postgresql://djafat:s3cret@localhost:55432/djafat?schema=public',
    );
    assert.equal(name, 'djafat_verify_e2e');
    assert.equal(url, 'postgresql://djafat:s3cret@localhost:55432/djafat_verify_e2e?schema=public');
  });

  it('gives the same database when given its own address (never a second suffix)', () => {
    const first = e2eDatabaseUrl('postgresql://u:p@db:5432/app?schema=public');
    assert.deepEqual(e2eDatabaseUrl(first.url), first);
  });

  it('refuses a database name it could not write safely in SQL', () => {
    for (const bad of [
      'postgresql://u:p@h:5432/',
      'postgresql://u:p@h:5432/a%22b',
      'postgresql://u:p@h:5432/a-b',
    ]) {
      assert.throws(() => e2eDatabaseUrl(bad), /database name/, bad);
    }
  });

  it('refuses a name PostgreSQL would cut (63 characters at most)', () => {
    assert.throws(() => e2eDatabaseUrl(`postgresql://u:p@h:5432/${'a'.repeat(60)}`), /63/);
  });
});

describe('database statements', () => {
  it('drops then creates the e2e database, one statement each (PostgreSQL refuses both in a transaction)', () => {
    assert.equal(
      dropDatabaseSql('djafat_verify_e2e'),
      'DROP DATABASE IF EXISTS "djafat_verify_e2e" WITH (FORCE);',
    );
    assert.equal(createDatabaseSql('djafat_verify_e2e'), 'CREATE DATABASE "djafat_verify_e2e";');
  });

  it('only for a name that ends with the e2e suffix — never the database test:int uses', () => {
    assert.throws(() => dropDatabaseSql('djafat'), /_verify_e2e/);
    assert.throws(() => createDatabaseSql('djafat'), /_verify_e2e/);
  });
});

describe('e2eRedisUrl', () => {
  it('uses index 15, keeping host, port and password', () => {
    assert.deepEqual(e2eRedisUrl('redis://localhost:6379'), {
      url: 'redis://localhost:6379/15',
      index: 15,
    });
    assert.deepEqual(e2eRedisUrl('redis://:pw@cache:6380/13'), {
      url: 'redis://:pw@cache:6380/15',
      index: 15,
    });
  });

  it('uses index 14 when the given address is already on 15', () => {
    assert.deepEqual(e2eRedisUrl('redis://localhost:6379/15'), {
      url: 'redis://localhost:6379/14',
      index: 14,
    });
  });

  it('refuses an encrypted address (rediss:) it cannot empty', () => {
    assert.throws(() => e2eRedisUrl('rediss://cache:6380/0'), /rediss/);
  });
});

describe('flushRedisDb', () => {
  const servers = [];
  after(() => servers.forEach((s) => s.close()));

  /** A fake Redis that answers each command and records what it received. */
  function fakeRedis(answer) {
    const received = [];
    const server = createServer((socket) => {
      let buffer = '';
      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        // One RESP array per command: *N\r\n then N times $len\r\nvalue\r\n.
        for (;;) {
          const match = /^\*(\d+)\r\n/.exec(buffer);
          if (!match) return;
          let rest = buffer.slice(match[0].length);
          const parts = [];
          for (let i = 0; i < Number(match[1]); i += 1) {
            const len = /^\$(\d+)\r\n/.exec(rest);
            if (!len || rest.length < len[0].length + Number(len[1]) + 2) return;
            parts.push(rest.slice(len[0].length, len[0].length + Number(len[1])));
            rest = rest.slice(len[0].length + Number(len[1]) + 2);
          }
          buffer = rest;
          received.push(parts);
          socket.write(answer(parts));
        }
      });
    });
    servers.push(server);
    return new Promise((done) =>
      server.listen(0, '127.0.0.1', () => done({ port: server.address().port, received })),
    );
  }

  it('authenticates when the address has a password, selects the index, empties it', async () => {
    const { port, received } = await fakeRedis(() => '+OK\r\n');
    await flushRedisDb(`redis://:pw@127.0.0.1:${port}/15`);
    assert.deepEqual(received, [['AUTH', 'pw'], ['SELECT', '15'], ['FLUSHDB']]);
  });

  it('without a password: SELECT then FLUSHDB only', async () => {
    const { port, received } = await fakeRedis(() => '+OK\r\n');
    await flushRedisDb(`redis://127.0.0.1:${port}/14`);
    assert.deepEqual(received, [['SELECT', '14'], ['FLUSHDB']]);
  });

  it('fails with the server error, and never empties a database it could not select', async () => {
    const { port, received } = await fakeRedis((parts) =>
      parts[0] === 'SELECT' ? '-ERR DB index is out of range\r\n' : '+OK\r\n',
    );
    await assert.rejects(flushRedisDb(`redis://127.0.0.1:${port}/15`), /out of range/);
    assert.deepEqual(received, [['SELECT', '15']]);
  });

  it('fails when nothing answers', async () => {
    const { port } = await fakeRedis(() => '+OK\r\n');
    servers.at(-1).close();
    await assert.rejects(flushRedisDb(`redis://127.0.0.1:${port}/15`));
  });
});
