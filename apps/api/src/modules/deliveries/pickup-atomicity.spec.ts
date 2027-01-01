import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  buildDeliveriesServices,
  makeDeliveriesRaceDb,
  seedAssignedOffer,
  seedDeliveryCode,
  seedOnlineCourier,
  seedSearchingDelivery,
} from './deliveries-test-support';

/**
 * B-60 (DLV-03) — the pickup used to perform FOUR separate writes outside any
 * transaction (`status = 'picked_up'`, then `status = 'on_the_way'`, then the
 * customer's delivery code, then the outbox event) and its replay branch
 * returned early. Two real consequences, both of which left a delivery nobody
 * could finish:
 *
 *   - a crash between the first two writes left the delivery stuck at
 *     `picked_up`, a status the courier route could no longer accept;
 *   - a crash between the status and the code left it `on_the_way` with NO
 *     `delivery_proofs` row, and `confirmDelivered` can only ever answer
 *     INVALID_PROOF without one — uncompletable by the courier, the customer
 *     AND the team.
 *
 * What this file can and cannot prove is deliberate. The fake DB runs
 * `$transaction`'s callback but does NOT roll its in-memory rows back, so a
 * unit test here can prove the STRUCTURE (every write goes through one
 * transaction) and the RECOVERY LOGIC, never the rollback itself. Real
 * rollback is proved against a real PostgreSQL in
 * `apps/api/test/pickup-atomicity.int.spec.ts`.
 *
 * The structural proof is not an assertion but the harness itself: since this
 * fix the fake's top-level `$executeRaw` has NO branch for the pickup UPDATE
 * and throws `Unhandled top-level $executeRaw` instead. Every test below that
 * simply completes therefore proves the statement ran inside `$transaction` —
 * if the write ever escapes it again, these tests reject.
 */
describe('pickup is one transaction, and an interrupted pickup can be finished (B-60 DLV-03)', () => {
  it('writes the status, the customer code and the outbox event in ONE transaction', async () => {
    const { db, deliveries, offers, couriers, proofs, outboxEvents, ledgerGroups } =
      makeDeliveriesRaceDb();
    const { delivery } = seedAssignedOffer(deliveries, offers, couriers, 'courier-A', {
      status: 'courier_accepted',
      acceptedAt: new Date(),
    });
    const { deliveries: service, emitted } = buildDeliveriesServices(db, ledgerGroups);

    const result = await service.markPickedUp(delivery.id, 'courier-A', randomUUID());

    expect(result.status).toBe('created');
    // ONE write lands on the end status: `picked_up` was only ever an
    // intermediate value, and nothing outside the transaction could observe it.
    expect(delivery.status).toBe('on_the_way');
    expect(delivery.pickedUpAt).not.toBeNull();
    expect(delivery.onTheWayAt).not.toBeNull();
    expect(proofs.filter((p) => p.type === 'delivery_code')).toHaveLength(1);
    expect(outboxEvents.filter((e) => e['eventType'] === 'delivery.picked_up')).toHaveLength(1);
    // The raw code reaches the CUSTOMER on an in-process event, never the
    // courier and never the persisted payload.
    expect(emitted.filter((e) => e.name === 'delivery.code_issued')).toHaveLength(1);
    expect(emitted.map((e) => e.name)).toContain('delivery.on_the_way');
  });

  it('carries an interrupted pickup forward from picked_up, KEEPING the real pickup time', async () => {
    const { db, deliveries, couriers, proofs, ledgerGroups } = makeDeliveriesRaceDb();
    // Exactly what a crash between the two old status writes left behind.
    const interruptedAt = new Date(Date.now() - 9 * 60_000);
    const delivery = seedSearchingDelivery(deliveries, {
      status: 'picked_up',
      courierId: 'courier-A',
      assignedAt: new Date(),
      acceptedAt: new Date(),
      pickedUpAt: interruptedAt,
    });
    seedOnlineCourier(couriers, 'courier-A');
    const { deliveries: service, emitted } = buildDeliveriesServices(db, ledgerGroups);

    await service.markPickedUp(delivery.id, 'courier-A', randomUUID());

    expect(delivery.status).toBe('on_the_way');
    // `coalesce(picked_up_at, now())` — the courier left the restaurant nine
    // minutes ago, not at the moment of the retry. Back-dating it to the retry
    // would corrupt every delivery-time measurement built on this column.
    expect(delivery.pickedUpAt).toEqual(interruptedAt);
    expect(delivery.onTheWayAt).not.toBeNull();
    // And the code the interrupted attempt never got to write now exists.
    expect(proofs.filter((p) => p.type === 'delivery_code')).toHaveLength(1);
    expect(emitted.filter((e) => e.name === 'delivery.code_issued')).toHaveLength(1);
  });

  it('issues the missing code for a delivery already on_the_way with NO code — the uncompletable case', async () => {
    const { db, deliveries, couriers, proofs, ledgerGroups } = makeDeliveriesRaceDb();
    const delivery = seedSearchingDelivery(deliveries, {
      status: 'on_the_way',
      courierId: 'courier-A',
      assignedAt: new Date(),
      acceptedAt: new Date(),
      pickedUpAt: new Date(),
      onTheWayAt: new Date(),
    });
    seedOnlineCourier(couriers, 'courier-A');
    const { deliveries: service, emitted } = buildDeliveriesServices(db, ledgerGroups);

    await service.markPickedUp(delivery.id, 'courier-A', randomUUID());

    expect(proofs.filter((p) => p.type === 'delivery_code')).toHaveLength(1);
    expect(emitted.filter((e) => e.name === 'delivery.code_issued')).toHaveLength(1);
    // A replay is NOT a second pickup: the order must not be told twice.
    expect(emitted.filter((e) => e.name === 'delivery.picked_up')).toHaveLength(0);
  });

  it('a replay on a delivery that already holds a usable code issues nothing and notifies nobody', async () => {
    const { db, deliveries, couriers, proofs, ledgerGroups } = makeDeliveriesRaceDb();
    const delivery = seedSearchingDelivery(deliveries, {
      status: 'on_the_way',
      courierId: 'courier-A',
      assignedAt: new Date(),
      acceptedAt: new Date(),
      pickedUpAt: new Date(),
      onTheWayAt: new Date(),
    });
    seedOnlineCourier(couriers, 'courier-A');
    const existing = seedDeliveryCode(proofs, delivery.id, '4242');
    const { deliveries: service, emitted } = buildDeliveriesServices(db, ledgerGroups);

    await service.markPickedUp(delivery.id, 'courier-A', randomUUID());

    // Still the customer's ONE code: a second row would make the first one
    // stop working (`confirmDelivered` reads the newest), so a courier retry
    // would silently invalidate the code the customer was already given.
    expect(proofs.filter((p) => p.type === 'delivery_code')).toEqual([existing]);
    expect(emitted.filter((e) => e.name === 'delivery.code_issued')).toHaveLength(0);
  });

  it('does NOT silently re-issue a code that expired in flight — that stays a team decision', async () => {
    const { db, deliveries, couriers, proofs, ledgerGroups } = makeDeliveriesRaceDb();
    const delivery = seedSearchingDelivery(deliveries, {
      status: 'on_the_way',
      courierId: 'courier-A',
      assignedAt: new Date(),
      acceptedAt: new Date(),
      pickedUpAt: new Date(),
      onTheWayAt: new Date(),
    });
    seedOnlineCourier(couriers, 'courier-A');
    const expired = seedDeliveryCode(proofs, delivery.id, '4242', {
      expiresAt: new Date(Date.now() - 60_000),
    });
    const { deliveries: service, emitted } = buildDeliveriesServices(db, ledgerGroups);

    await service.markPickedUp(delivery.id, 'courier-A', randomUUID());

    // The boundary of this fix, asserted on purpose rather than left implicit:
    // extending a window the customer was already given needs a reason, a
    // step-up and a trace (B-60 DLV-02). A courier's retry is none of those, so
    // the delivery stays blocked here instead of being quietly unblocked.
    expect(proofs.filter((p) => p.type === 'delivery_code')).toEqual([expired]);
    expect(emitted.filter((e) => e.name === 'delivery.code_issued')).toHaveLength(0);
  });

  it('still refuses a pickup from a status the machine does not allow, and never leaks another courier’s delivery', async () => {
    const { db, deliveries, offers, couriers, ledgerGroups } = makeDeliveriesRaceDb();
    const { delivery } = seedAssignedOffer(deliveries, offers, couriers, 'courier-A', {
      status: 'delivered',
      deliveredAt: new Date(),
    });
    const { deliveries: service } = buildDeliveriesServices(db, ledgerGroups);

    await expect(
      service.markPickedUp(delivery.id, 'courier-A', randomUUID()),
    ).rejects.toMatchObject({ response: { code: 'DELIVERY_INVALID_STATE' } });
    // A courier who does not own it is told the delivery does not exist —
    // never that it exists and belongs to someone else.
    await expect(
      service.markPickedUp(delivery.id, 'courier-B', randomUUID()),
    ).rejects.toMatchObject({ response: { code: 'DELIVERY_NOT_FOUND' } });
  });
});
