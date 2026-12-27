import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, type AdminOrderDetail, type Order } from '@djafat/sdk';
import { orderReader } from './order-reading';

const order = { id: 'o1', code: 'DJF-8F90FE57AD', status: 'ready' } as Order;
const dropoff = { quartier: 'Moursal' } as AdminOrderDetail['dropoff'];
const refused = (status: number) =>
  new ApiClientError({ status, code: status === 404 ? 'NOT_FOUND' : 'UNKNOWN', message: 'x' });

function routes() {
  return {
    adminOrder: vi.fn(
      async (): Promise<AdminOrderDetail> =>
        ({ ...order, dropoff, history: [] }) as AdminOrderDetail,
    ),
    order: vi.fn(async (): Promise<Order> => order),
    payments: vi.fn(async () => ({ items: [] })),
  };
}

describe('orderReader — SPEC-050-01', () => {
  it('SPEC-050-01-SC01 — le serveur a les routes : l’adresse, l’historique et le paiement, sans l’ancienne lecture', async () => {
    const r = routes();
    const reader = orderReader(r);
    await expect(reader.order('o1')).resolves.toMatchObject({ dropoff, history: [] });
    await expect(reader.payments('o1')).resolves.toEqual({ kind: 'ready', items: [] });
    expect(r.order).not.toHaveBeenCalled();
  });

  it('SPEC-050-01-SC02 — le serveur ne les a pas encore : la commande comme avant, et plus de demande pour rien ensuite', async () => {
    const r = routes();
    r.adminOrder.mockRejectedValue(refused(404));
    r.payments.mockRejectedValue(refused(404));
    const reader = orderReader(r);
    for (let i = 0; i < 2; i += 1) {
      await expect(reader.order('o1')).resolves.toEqual({ order, dropoff: null, history: null });
      await expect(reader.payments('o1')).resolves.toEqual({ kind: 'absent' });
    }
    expect(r.adminOrder).toHaveBeenCalledTimes(1);
    expect(r.payments).toHaveBeenCalledTimes(1);
  });

  it('SPEC-050-01-SC03 — une commande inconnue ne fait pas croire que la route manque', async () => {
    const r = routes();
    r.adminOrder.mockRejectedValueOnce(refused(404));
    r.order.mockRejectedValueOnce(refused(404));
    const reader = orderReader(r);
    await expect(reader.order('inconnue')).rejects.toMatchObject({ status: 404 });
    await expect(reader.order('o1')).resolves.toMatchObject({ dropoff });
  });

  it('SPEC-050-01-SC04 — une panne n’est pas une route absente : la commande en erreur, le paiement dit illisible, puis relus', async () => {
    const r = routes();
    r.adminOrder.mockRejectedValueOnce(refused(500));
    r.payments.mockRejectedValueOnce(refused(503));
    const reader = orderReader(r);
    await expect(reader.order('o1')).rejects.toMatchObject({ status: 500 });
    await expect(reader.payments('o1')).resolves.toEqual({ kind: 'error' });
    expect(r.order).not.toHaveBeenCalled();
    await expect(reader.order('o1')).resolves.toMatchObject({ dropoff });
    await expect(reader.payments('o1')).resolves.toEqual({ kind: 'ready', items: [] });
  });
});
