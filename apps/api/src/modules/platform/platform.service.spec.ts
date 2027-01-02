import { describe, expect, it, vi } from 'vitest';
import { PlatformService } from './platform.service';
import type { PrismaService } from '../../infra/prisma/prisma.service';

interface SettingRow {
  id: string;
  key: string;
  scope: string;
  value: unknown;
}

function prismaStub(initial: SettingRow[] = []) {
  const rows = [...initial];
  let nextId = 1;
  return {
    prisma: {
      platformSetting: {
        findFirst: vi.fn(({ where }: { where: { key: string; scope: string } }) =>
          Promise.resolve(rows.find((r) => r.key === where.key && r.scope === where.scope) ?? null),
        ),
        update: vi.fn(({ where, data }: { where: { id: string }; data: { value: unknown } }) => {
          const row = rows.find((r) => r.id === where.id)!;
          row.value = data.value;
          return Promise.resolve(row);
        }),
        create: vi.fn(({ data }: { data: { key: string; scope: string; value: unknown } }) => {
          const row: SettingRow = { id: `s${nextId++}`, ...data };
          rows.push(row);
          return Promise.resolve(row);
        }),
      },
    } as unknown as PrismaService,
    rows,
  };
}

describe('PlatformService.setOrderRules (FEAT-030.C)', () => {
  it('creates all four settings on first write (no prior rows)', async () => {
    const { prisma, rows } = prismaStub();
    const svc = new PlatformService(prisma);

    await svc.setOrderRules({
      unpaidOrderTtlSeconds: 600,
      codCapT1Minor: 12_000n,
      codCapT2Minor: 30_000n,
      codCapT3Minor: 70_000n,
    });

    expect(rows).toHaveLength(4);
    expect(rows.find((r) => r.key === 'unpaid_order_ttl_seconds')).toMatchObject({
      scope: 'global',
      value: 600,
    });
    expect(rows.find((r) => r.key === 'cod_cap_t1_minor')).toMatchObject({ value: 12_000 });
    expect(rows.find((r) => r.key === 'cod_cap_t2_minor')).toMatchObject({ value: 30_000 });
    expect(rows.find((r) => r.key === 'cod_cap_t3_minor')).toMatchObject({ value: 70_000 });
  });

  it('updates the existing rows in place rather than inserting duplicates on a second write', async () => {
    const { prisma, rows } = prismaStub([
      { id: 'existing-1', key: 'unpaid_order_ttl_seconds', scope: 'global', value: 900 },
      { id: 'existing-2', key: 'cod_cap_t1_minor', scope: 'global', value: 10_000 },
      { id: 'existing-3', key: 'cod_cap_t2_minor', scope: 'global', value: 25_000 },
      { id: 'existing-4', key: 'cod_cap_t3_minor', scope: 'global', value: 60_000 },
    ]);
    const svc = new PlatformService(prisma);

    await svc.setOrderRules({
      unpaidOrderTtlSeconds: 1200,
      codCapT1Minor: 15_000n,
      codCapT2Minor: 25_000n,
      codCapT3Minor: 60_000n,
    });

    // Still exactly 4 rows: the global-scope "two NULLs are never equal" trap
    // (docs on `setOrderRules`) did not produce duplicate rows.
    expect(rows).toHaveLength(4);
    expect(rows.find((r) => r.id === 'existing-1')!.value).toBe(1200);
    expect(rows.find((r) => r.id === 'existing-2')!.value).toBe(15_000);
    expect(prisma.platformSetting.create).not.toHaveBeenCalled();
  });

  it('getCodCapsMinor()/getUnpaidOrderTtlSeconds() read back exactly what setOrderRules() wrote', async () => {
    const { prisma } = prismaStub();
    const svc = new PlatformService(prisma);

    await svc.setOrderRules({
      unpaidOrderTtlSeconds: 1800,
      codCapT1Minor: 8_000n,
      codCapT2Minor: 20_000n,
      codCapT3Minor: 50_000n,
    });

    expect(await svc.getUnpaidOrderTtlSeconds()).toBe(1800);
    expect(await svc.getCodCapsMinor()).toEqual({ T1: 8_000n, T2: 20_000n, T3: 50_000n });
  });

  it('falls back to the documented defaults when nothing was ever written', async () => {
    const { prisma } = prismaStub();
    const svc = new PlatformService(prisma);

    expect(await svc.getUnpaidOrderTtlSeconds()).toBe(900);
    expect(await svc.getCodCapsMinor()).toEqual({ T1: 10_000n, T2: 25_000n, T3: 60_000n });
  });
});

describe('PlatformService — les contacts de DJAFAT (SPEC-030-04)', () => {
  const SAVED = {
    whatsappOrderNumber: '+23560000001',
    callNumber: null,
    supportEmail: 'aide@djafat.test',
  };

  it('SPEC-030-04-SC03 — rien d’enregistré : trois null, et aucune modification', async () => {
    const svc = new PlatformService(prismaStub().prisma);
    expect(await svc.getSupportContacts()).toEqual({
      whatsappOrderNumber: null,
      callNumber: null,
      supportEmail: null,
    });
    expect(await svc.getSupportContactsChange()).toBeNull();
  });

  it('SPEC-030-04-SC01, SC03 — une seule ligne, et la lecture ne dit jamais qui a modifié', async () => {
    const { prisma, rows } = prismaStub();
    const svc = new PlatformService(prisma);

    await svc.setSupportContacts('admin-1', { ...SAVED, callNumber: '+23530000002' });
    await svc.setSupportContacts('admin-2', SAVED);

    expect(rows).toHaveLength(1);
    expect(await svc.getSupportContacts()).toEqual(SAVED);
    expect(await svc.getSupportContactsChange()).toMatchObject({ byUserId: 'admin-2' });
  });
});
