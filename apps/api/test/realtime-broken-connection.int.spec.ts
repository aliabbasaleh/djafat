import 'reflect-metadata';
import { randomBytes } from 'node:crypto';
import type { Server } from 'node:http';
import { type AddressInfo, connect } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { AppConfigService } from '../src/common/config/config.service';
import { attachSocketIoRedisAdapter } from '../src/common/redis/socket-io-redis-adapter';
import { listenOnLoopback } from './listen-on-loopback';

/**
 * A caller that asks for a WebSocket and drops at once must not stop the API.
 *
 * With engine.io < 6.6.12 (GHSA-v775-f652-7rv6) it did, on any path Socket.IO
 * does not serve: the error of the dropped connection had no listener, so Node
 * ended the process. One request sent straight to the API, no account needed
 * (the proxy in front of the production API happens to absorb it). `pnpm
 * check:audit` watches the version of the library; this suite watches the
 * behaviour.
 */

/** Asks for a WebSocket on `path`, drops the connection once the API has seen it, and tells how the API took it. */
function dropUpgrade(server: Server, path: string): Promise<'closed' | Error> {
  const { port } = server.address() as AddressInfo;
  return new Promise((resolve) => {
    const settle = (outcome: 'closed' | Error): void => {
      process.off('uncaughtException', settle);
      resolve(outcome);
    };
    // What ends a real API process; Vitest keeps this one alive to report it.
    process.on('uncaughtException', settle);

    const client = connect({ host: '127.0.0.1', port });
    client.on('error', () => undefined); // the reset below ends this side too
    server.once('upgrade', (_request, socket) => {
      socket.once('close', () => settle('closed'));
      client.resetAndDestroy();
    });
    client.write(
      [
        `GET ${path} HTTP/1.1`,
        `Host: 127.0.0.1:${port}`,
        'Connection: Upgrade',
        'Upgrade: websocket',
        'Sec-WebSocket-Version: 13',
        `Sec-WebSocket-Key: ${randomBytes(16).toString('base64')}`, // a fresh one, as browsers send
        '\r\n',
      ].join('\r\n'),
    );
  });
}

let app: NestFastifyApplication;
let server: Server;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  configureApp(app);
  // The exact call `main.ts` makes — Socket.IO is what listens to these requests.
  await attachSocketIoRedisAdapter(app, app.get(AppConfigService).get('REDIS_URL'));
  server = await listenOnLoopback(app);
});

afterAll(async () => {
  await app?.close();
});

describe('a WebSocket request dropped at once', () => {
  it.each(['/not-a-socket', '/socket.io/?EIO=4&transport=websocket'])(
    'on %s, leaves the API running',
    async (path) => {
      await expect(dropUpgrade(server, path)).resolves.toBe('closed');
      await request(server).get('/v1/health').expect(200);
    },
  );
});
