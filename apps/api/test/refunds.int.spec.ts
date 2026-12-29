import 'reflect-metadata';
import type { Server } from 'node:http';
import { randomUUID } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { listenOnLoopback } from './listen-on-loopback';
import { PrismaService } from '../src/infra/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { mockOtpKey } from '../src/modules/auth/providers/mock-otp-delivery.provider';
import { MockPaymentProvider } from '../src/modules/payments/providers/mock/mock-payment.provider';
import { PaymentsService } from '../src/modules/payments/payments.service';
import { PaymentProviderRegistry } from '../src/modules/payments/payment-provider.registry';

const CUSTOMER_PHONE = '+23566000001'; // seeded (apps/api/prisma/seed.ts)
const SUPER_ADMIN_PHONE = '+23566000008'; // seeded "Super Admin Test", the refunds' requester
const SUPPORT_PHONE = '+23566000005'; // seeded "Support Test": no `payments:refund`

/**
 * Refunds against real PostgreSQL (audit finding PAY-03). The refundable
 * remainder and the final status come from `SUM(amount_minor)`, which
 * PostgreSQL returns as `numeric`: without a `::bigint` cast Prisma hands back
 * a Decimal and the bigint arithmetic throws "Cannot mix BigInt and other
 * types", so every refund failed with a 500. The unit tests could not see it:
 * their Prisma fake returns a bigint.
 *
 * The refund is called on the service: the HTTP route adds the staff step-up
 * (TOTP), which is not what this test is about. The paid order is made through
 * the real HTTP flow (cart, order, mock payment, signed webhook).
 */

let app: NestFastifyApplication;
let prisma: PrismaService;
let redis: RedisService;
let server: Server;
let payments: PaymentsService;
let customerAccess: string;

async function loginViaOtp(phone: string): Promise<string> {
  await request(server).post('/v1/auth/otp/request').send({ phone, purpose: 'login' }).expect(202);
  const code = await redis.client.get(mockOtpKey(phone));
  if (!code) throw new Error(`No mock OTP code found for ${phone}`);
  const res = await request(server)
    .post('/v1/auth/otp/verify')
    .send({ phone, code, purpose: 'login' })
    .expect(200);
  return (res.body as { access: string }).access;
}

/** A placed order paid in full by the mock provider: 3500 + 1000 + 1000 delivery = 5500 XAF. */
async function paidOrder(): Promise<{ paymentId: string; totalMinor: bigint }> {
  const auth = { Authorization: `Bearer ${customerAccess}` };
  const restaurant = await prisma.restaurant.findFirstOrThrow({ where: { slug: 'chez-fatime' } });
  const poulet = await prisma.product.findFirstOrThrow({
    where: { restaurantId: restaurant.id, name: 'Poulet braisé' },
  });
  const frites = await prisma.product.findFirstOrThrow({
    where: { restaurantId: restaurant.id, name: 'Frites' },
  });
  const portion = await prisma.productOptionGroup.findFirstOrThrow({
    where: { productId: poulet.id, name: 'Portion' },
  });
  const entier = await prisma.productOption.findFirstOrThrow({
    where: { optionGroupId: portion.id, name: 'Entier' },
  });

  await request(server).delete('/v1/carts').set(auth).expect(200);
  await request(server)
    .post('/v1/carts/items')
    .set(auth)
    .send({ productId: poulet.id, quantity: 1, selectedOptionIds: [entier.id] })
    .expect(201);
  await request(server)
    .post('/v1/carts/items')
    .set(auth)
    .send({ productId: frites.id, quantity: 1, selectedOptionIds: [] })
    .expect(201);
  const orderRes = await request(server)
    .post('/v1/orders')
    .set(auth)
    .set('idempotency-key', `int-refund-order-${randomUUID()}`)
    .send({})
    .expect(201);
  const order = orderRes.body.order as { id: string; total: { minor: string; currency: string } };

  const paymentRes = await request(server)
    .post('/v1/payments')
    .set(auth)
    .set('idempotency-key', `int-refund-payment-${randomUUID()}`)
    .send({
      orderId: order.id,
      providerCode: 'mock',
      methodCode: 'mobile_money',
      metadata: { mockOutcome: 'pending_then_succeed' },
    })
    .expect(201);
  const payment = paymentRes.body.payment as { id: string; providerRef: string };

  const webhookBody = JSON.stringify({
    eventId: `evt-${randomUUID()}`,
    providerRef: payment.providerRef,
    status: 'succeeded',
    amountMinor: order.total.minor,
    currency: order.total.currency,
  });
  await request(server)
    .post('/v1/payments/webhook/mock')
    .set('content-type', 'application/json')
    .set('x-mock-signature', MockPaymentProvider.sign(webhookBody))
    .send(webhookBody)
    .expect(200);

  const paid = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
  expect(paid.status).toBe('succeeded');
  return { paymentId: payment.id, totalMinor: paid.amountMinor };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter(), {
    rawBody: true, // webhook signatures are checked on the raw bytes, as in main.ts
  });
  configureApp(app);
  server = await listenOnLoopback(app);
  prisma = app.get(PrismaService);
  redis = app.get(RedisService);
  payments = app.get(PaymentsService);
  customerAccess = await loginViaOtp(CUSTOMER_PHONE);
});

afterAll(async () => {
  await app.close();
});

describe('refunds against real PostgreSQL (PAY-03)', () => {
  it('partial refund, over-refund refused, then the remainder: partially_refunded, 409, refunded', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    const requestedBy = (
      await prisma.user.findFirstOrThrow({
        where: { phone: SUPER_ADMIN_PHONE },
        select: { id: true },
      })
    ).id;
    const refund = (minor: bigint) =>
      payments.refundPayment(
        paymentId,
        {
          amount: { minor: minor.toString(), currency: 'XAF' },
          reason: 'integration test (PAY-03)',
        },
        `int-refund-${randomUUID()}`,
        requestedBy,
      );

    const first = await refund(2000n);
    expect(first.refund.status).toBe('succeeded');
    expect(first.payment.status).toBe('partially_refunded');

    const over = await refund(totalMinor - 2000n + 1n).catch((e: unknown) => e);
    expect(over).toBeInstanceOf(ConflictException);
    expect((over as ConflictException).getResponse()).toMatchObject({
      code: 'REFUND_EXCEEDS_PAYMENT',
    });

    const rest = await refund(totalMinor - 2000n);
    expect(rest.refund.status).toBe('succeeded');
    expect(rest.payment.status).toBe('refunded');

    const unbalanced = await prisma.$queryRaw<Array<{ entry_group: string }>>`
      SELECT entry_group FROM ledger_entries
      GROUP BY entry_group, currency
      HAVING SUM(CASE WHEN direction = 'debit' THEN amount_minor ELSE -amount_minor END) <> 0
    `;
    expect(unbalanced).toEqual([]);
  });
});

/**
 * B-101 — the refundable remainder counts what is already ENGAGED, not only
 * what already succeeded. A `pending` refund (waiting to be sent, e.g. by hand
 * to a merchant wallet) or a `processing` one (sent, not confirmed) is money
 * already promised to the customer: a second request must not be able to
 * promise it again. Every scenario runs on real PostgreSQL; "the provider was
 * asked to pay" is observed on the registered mock provider itself.
 */
describe('B-101 — refunds reserve their amount (real PostgreSQL)', () => {
  let requestedBy: string;
  const providerRefunds = (): bigint[] => {
    const mock = app.get(PaymentProviderRegistry).get('mock');
    return (vi.mocked(mock.refund).mock.calls as Array<[{ amount: { minor: bigint } }]>).map(
      ([input]) => input.amount.minor,
    );
  };
  const refund = (paymentId: string, minor: bigint, key = `int-b101-${randomUUID()}`) =>
    payments.refundPayment(
      paymentId,
      { amount: { minor: minor.toString(), currency: 'XAF' }, reason: 'integration test (B-101)' },
      key,
      requestedBy,
    );
  const engagedRow = (paymentId: string, minor: bigint, status: string) =>
    prisma.refund.create({
      data: {
        paymentId,
        amountMinor: minor,
        currency: 'XAF',
        reason: `integration test (B-101): a ${status} refund already there`,
        status,
        idempotencyKey: `int-b101-fixture-${randomUUID()}`,
        requestedBy,
      },
    });
  const codeOf = (e: unknown) =>
    e instanceof ConflictException
      ? (e.getResponse() as { code?: string }).code
      : `not a 409: ${String(e)}`;
  const ledgerBalanced = async () =>
    expect(
      await prisma.$queryRaw<Array<{ entry_group: string }>>`
        SELECT entry_group FROM ledger_entries
        GROUP BY entry_group, currency
        HAVING SUM(CASE WHEN direction = 'debit' THEN amount_minor ELSE -amount_minor END) <> 0
      `,
    ).toEqual([]);
  const refundsOf = (paymentId: string) =>
    prisma.refund.findMany({ where: { paymentId }, orderBy: { createdAt: 'asc' } });

  beforeAll(async () => {
    requestedBy = (
      await prisma.user.findFirstOrThrow({
        where: { phone: SUPER_ADMIN_PHONE },
        select: { id: true },
      })
    ).id;
  });
  afterEach(() => vi.restoreAllMocks());
  const spyProvider = () => vi.spyOn(app.get(PaymentProviderRegistry).get('mock'), 'refund');

  it('SC01 — a PENDING refund of the whole payment: a second request is refused, nothing is sent', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    await engagedRow(paymentId, totalMinor, 'pending');
    spyProvider();

    const second = await refund(paymentId, totalMinor).catch((e: unknown) => e);

    expect(codeOf(second)).toBe('REFUND_EXCEEDS_PAYMENT');
    expect(providerRefunds()).toEqual([]);
    expect((await refundsOf(paymentId)).map((r) => r.status)).toEqual(['pending']);
  });

  it('SC02 — a PROCESSING refund reserves its amount: only the rest can still be refunded', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    await engagedRow(paymentId, 3000n, 'processing');
    spyProvider();

    const tooMuch = await refund(paymentId, totalMinor - 3000n + 1n).catch((e: unknown) => e);
    expect(codeOf(tooMuch)).toBe('REFUND_EXCEEDS_PAYMENT');

    const rest = await refund(paymentId, totalMinor - 3000n);
    expect(rest.refund.status).toBe('succeeded');
    expect(providerRefunds()).toEqual([totalMinor - 3000n]);
    await ledgerBalanced();
  });

  it('SC03 — two WHOLE refunds at the same instant: exactly one goes to the provider', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    spyProvider();

    const results = await Promise.allSettled([
      refund(paymentId, totalMinor),
      refund(paymentId, totalMinor),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(rejected.map((r) => codeOf(r.reason))).toEqual(['REFUND_EXCEEDS_PAYMENT']);
    // The money question: the provider was asked to pay the payment ONCE.
    expect(providerRefunds()).toEqual([totalMinor]);
    const rows = await refundsOf(paymentId);
    expect(rows.map((r) => r.status)).toEqual(['succeeded']);
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } })).status).toBe(
      'refunded',
    );
    await ledgerBalanced();
  });

  it('SC04 — three PARTIAL refunds at the same instant: what reaches the provider never exceeds the payment', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    const part = (totalMinor * 4n) / 10n; // 40 %: two fit, the third does not
    spyProvider();

    const results = await Promise.allSettled([
      refund(paymentId, part),
      refund(paymentId, part),
      refund(paymentId, part),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(2);
    const sent = providerRefunds();
    expect(sent).toEqual([part, part]);
    expect(sent.reduce((a, b) => a + b, 0n) <= totalMinor).toBe(true);
    expect((await refundsOf(paymentId)).map((r) => r.status)).toEqual(['succeeded', 'succeeded']);
    await ledgerBalanced();
  });

  it('SC05 — a FAILED refund frees its amount: a new request is accepted; reviving the old one by hand is then refused and leaves it failed', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    const failed = await engagedRow(paymentId, totalMinor, 'failed');
    spyProvider();

    const retry = await refund(paymentId, totalMinor);
    expect(retry.refund.status).toBe('succeeded');
    expect(providerRefunds()).toEqual([totalMinor]);

    // The failed one is still in operations' list: recording it as sent by
    // hand now would pay the customer twice. Refused, with the same 409.
    const revived = await payments
      .completeRefundByHand(failed.id, 'INT-B101-SC05')
      .catch((e: unknown) => e);
    expect(codeOf(revived)).toBe('REFUND_EXCEEDS_PAYMENT');
    const after = await prisma.refund.findUniqueOrThrow({ where: { id: failed.id } });
    expect(after.status).toBe('failed');
    expect(after.entryGroup).toBeNull();
    await ledgerBalanced();
  });

  it('SC06 — a failed refund revived by hand while nothing else took its place: completed, posted once', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    const failed = await engagedRow(paymentId, totalMinor, 'failed');

    const done = await payments.completeRefundByHand(failed.id, 'INT-B101-SC06');

    expect(done.status).toBe('succeeded');
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } })).status).toBe(
      'refunded',
    );
    await ledgerBalanced();
  });

  it('SC07 — the same Idempotency-Key sent twice at once: one refund row, one provider call', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    spyProvider();
    const key = `int-b101-same-${randomUUID()}`;

    await Promise.allSettled([
      refund(paymentId, totalMinor, key),
      refund(paymentId, totalMinor, key),
    ]);

    expect(providerRefunds()).toEqual([totalMinor]);
    expect(await refundsOf(paymentId)).toHaveLength(1);
    await ledgerBalanced();
  });

  it('SC09 — intermediate state: while another transaction holds the payment lock, a manual request WAITS, then sees what it created', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    spyProvider();
    let releaseLock!: () => void;
    const lockHeld = new Promise<void>((resolve) => (releaseLock = resolve));
    let lockTaken!: () => void;
    const taken = new Promise<void>((resolve) => (lockTaken = resolve));

    // Another writer (as the automatic refund does) locks the payment and
    // engages the whole amount, then keeps its transaction open.
    const holder = prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM payments WHERE id = ${paymentId}::uuid FOR UPDATE`;
        await tx.refund.create({
          data: {
            paymentId,
            amountMinor: totalMinor,
            currency: 'XAF',
            reason: 'integration test (B-101): concurrent writer',
            status: 'pending',
            idempotencyKey: `int-b101-holder-${randomUUID()}`,
            requestedBy,
          },
        });
        lockTaken();
        await lockHeld;
      },
      { timeout: 20_000 },
    );
    await taken;

    let settled = false;
    const manual = refund(paymentId, totalMinor)
      .catch((e: unknown) => e)
      .finally(() => (settled = true));
    await new Promise((r) => setTimeout(r, 1500));

    // Intermediate state: blocked on the lock — nothing sent, nothing written.
    expect(settled).toBe(false);
    expect(providerRefunds()).toEqual([]);
    expect(await refundsOf(paymentId)).toHaveLength(0); // the holder's row is not committed yet

    releaseLock();
    await holder;
    expect(codeOf(await manual)).toBe('REFUND_EXCEEDS_PAYMENT');
    expect(providerRefunds()).toEqual([]);
    expect((await refundsOf(paymentId)).map((r) => r.status)).toEqual(['pending']);
  });

  it('SC08 — the HTTP route: support and the customer are refused before anything is reserved', async () => {
    const { paymentId, totalMinor } = await paidOrder();
    const supportAccess = await loginViaOtp(SUPPORT_PHONE);
    const body = {
      amount: { minor: totalMinor.toString(), currency: 'XAF' },
      reason: 'B-101 rbac',
    };

    for (const access of [supportAccess, customerAccess]) {
      await request(server)
        .post(`/v1/payments/${paymentId}/refund`)
        .set('Authorization', `Bearer ${access}`)
        .set('idempotency-key', `int-b101-rbac-${randomUUID()}`)
        .send(body)
        .expect(403);
    }
    expect(await refundsOf(paymentId)).toEqual([]);
  });
});
