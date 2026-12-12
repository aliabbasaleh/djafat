import { describe, expect, it, vi } from 'vitest';
import 'reflect-metadata';
import { REQUIRED_ROLES_KEY } from '../auth/decorators';
import { OutboxAdminController } from './outbox-admin.controller';
import type { OutboxService } from '../../infra/outbox/outbox.service';

describe('OutboxAdminController', () => {
  it('GET /admin/outbox/stuck is reachable only by admin + super_admin', () => {
    const handler = OutboxAdminController.prototype.listStuck;
    expect([...Reflect.getMetadata(REQUIRED_ROLES_KEY, handler)].sort()).toEqual([
      'admin',
      'super_admin',
    ]);
  });

  it('delegates to OutboxService.listStuck with the parsed page/limit, and returns them alongside the result', async () => {
    const outbox = {
      listStuck: vi.fn().mockResolvedValue({ rows: [{ id: 'o1' }], total: 1 }),
    } as unknown as OutboxService;
    const controller = new OutboxAdminController(outbox);

    const result = await controller.listStuck({ page: 2, limit: 10 });

    expect(outbox.listStuck).toHaveBeenCalledWith(2, 10);
    expect(result).toEqual({ rows: [{ id: 'o1' }], total: 1, page: 2, limit: 10 });
  });
});
