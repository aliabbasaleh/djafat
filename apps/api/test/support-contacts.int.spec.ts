import 'reflect-metadata';
import { randomInt } from 'node:crypto';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { totpCodeAt } from '@djafat/core';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { listenOnLoopback } from './listen-on-loopback';
import { RedisService } from '../src/common/redis/redis.service';
import { PrismaService } from '../src/infra/prisma/prisma.service';
import { mockOtpKey } from '../src/modules/auth/providers/mock-otp-delivery.provider';

// FEAT-030 — docs/features/FEAT-030-parametres-admin (SPEC-030-04), over HTTP on a real PostgreSQL.
// Fictitious contacts; an admin of its own, promoted in the database.

const KEY = 'support_contacts';
const EMPTY = { whatsappOrderNumber: null, callNumber: null, supportEmail: null };
const SAVED = {
  whatsappOrderNumber: '+23560000001',
  callNumber: '+23530000002',
  supportEmail: 'aide@djafat.test',
};

let app: NestFastifyApplication;
let server: Server;
let redis: RedisService;
let prisma: PrismaService;
let admin: { access: string; userId: string };
let customer: string;

async function signIn(phone: string): Promise<{ access: string; userId: string }> {
  await request(server).post('/v1/auth/otp/request').send({ phone, purpose: 'login' }).expect(202);
  const code = await redis.client.get(mockOtpKey(phone));
  const res = await request(server)
    .post('/v1/auth/otp/verify')
    .send({ phone, code, purpose: 'login' })
    .expect(200);
  const body = res.body as { access: string; user: { id: string } };
  return { access: body.access, userId: body.user.id };
}

const newPhone = () => `+23566${String(randomInt(0, 1_000_000)).padStart(6, '0')}`;
const readPublic = () => request(server).get('/v1/config/contacts').expect(200);
const save = (access: string | null, body: unknown) => {
  const call = request(server).put('/v1/admin/settings/contacts');
  return (access ? call.set('Authorization', `Bearer ${access}`) : call).send(body as object);
};
const rows = () => prisma.platformSetting.findMany({ where: { key: KEY } });

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  configureApp(app);
  server = await listenOnLoopback(app);
  redis = app.get(RedisService);
  prisma = app.get(PrismaService);
  await prisma.platformSetting.deleteMany({ where: { key: KEY } });

  customer = (await signIn(newPhone())).access;
  const phone = newPhone();
  const { userId } = await signIn(phone);
  await prisma.$executeRaw`INSERT INTO user_roles (user_id, role) VALUES (${userId}::uuid, 'admin')`;
  // Roles are read at sign-in.
  admin = await signIn(phone);
}, 60_000);

afterAll(async () => {
  await prisma?.platformSetting.deleteMany({ where: { key: KEY } });
  await app?.close();
});

describe('SPEC-030-04 — les contacts de DJAFAT', () => {
  it('SPEC-030-04-SC03 — sans compte, rien d’enregistré : trois null', async () => {
    expect((await readPublic()).body).toEqual(EMPTY);
  });

  it('SPEC-030-04-SC02 — 401, 403, puis 428 sans le code ; rien n’est enregistré', async () => {
    await save(null, SAVED).expect(401);
    await save(customer, SAVED).expect(403);
    await save(admin.access, SAVED).expect(428);
    expect(await rows()).toEqual([]);
  });

  it('SPEC-030-04-SC01, SC02, SC03 — enregistrés avec le code, relus par tous, remplacés en une ligne', async () => {
    const auth = { Authorization: `Bearer ${admin.access}` };
    const setup = await request(server).post('/v1/auth/mfa/setup').set(auth).expect(200);
    const secret = (setup.body as { secretBase32: string }).secretBase32;
    const code = await totpCodeAt(secret, Date.now());
    await request(server).post('/v1/auth/mfa/verify').set(auth).send({ code }).expect(200);

    await save(admin.access, { ...SAVED, callNumber: '31341' }).expect(422);
    await save(admin.access, { ...SAVED, supportEmail: 'aide' }).expect(422);
    expect(await rows()).toEqual([]);

    const first = await save(admin.access, SAVED).expect(200);
    expect(first.body).toMatchObject({
      contacts: SAVED,
      lastChanges: { contacts: { by: { id: admin.userId } } },
    });
    expect((await readPublic()).body).toEqual(SAVED);

    const next = { ...SAVED, callNumber: null };
    await save(admin.access, next).expect(200);
    expect((await readPublic()).body).toEqual(next);
    const settings = await request(server).get('/v1/admin/settings').set(auth).expect(200);
    expect(settings.body).toMatchObject({ contacts: next });
    expect(await rows()).toHaveLength(1);

    const history = await prisma.auditLog.findMany({
      where: { action: 'ADMIN_SETTINGS_CONTACTS_UPDATED', actorUserId: admin.userId },
      orderBy: { createdAt: 'asc' },
    });
    expect(history.map(({ before, after }) => ({ before, after }))).toEqual([
      { before: EMPTY, after: SAVED },
      { before: SAVED, after: next },
    ]);
  });
});
