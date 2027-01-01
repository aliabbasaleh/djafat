import { describe, expect, it, vi } from 'vitest';
import { CATEGORY_GROUPS, CATEGORY_ICON_CHOICES, placeNameKey } from '@djafat/core';
import { REFERENCE_CATEGORY_TYPES } from '../../../prisma/category-types';
import type { AuditService } from '../../common/audit/audit.service';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import { CategoryTypesService } from './category-types.service';
import { CreateCategoryTypeSchema, UpdateCategoryTypeSchema } from './dto/category-type.schema';

// FEAT-052 — docs/features/FEAT-052-inscriptions-et-categories (SPEC-052-01).

interface TypeRow {
  id: string;
  key: string;
  label: string;
  labelKey: string;
  groupKey: string;
  icon: string;
  sortOrder: number;
  active: boolean;
}

function world() {
  const row = (key: string, label: string, groupKey: string, sortOrder: number): TypeRow => ({
    id: key,
    key,
    label,
    labelKey: placeNameKey(label),
    groupKey,
    icon: 'pizza',
    sortOrder,
    active: true,
  });
  const types = [
    row('jus', 'Jus de fruits', 'boissons', 460),
    row('pizzas', 'Pizzas', 'plats', 180),
    row('burgers', 'Burgers', 'plats', 170),
  ];
  const sections = [
    { kind: 'pizzas', name: 'Pizzas' },
    { kind: 'pizzas', name: 'Le four' },
  ];
  const categoryType = {
    findMany: ({ where }: { where?: { active?: boolean; key?: { startsWith: string } } } = {}) =>
      Promise.resolve(
        types
          .filter((t) => where?.active === undefined || t.active === where.active)
          .filter((t) => t.key.startsWith(where?.key?.startsWith ?? ''))
          .map((t) => ({ ...t })),
      ),
    findUnique: ({ where }: { where: { key?: string; labelKey?: string } }) => {
      const found = types.find((t) => t.key === where.key || t.labelKey === where.labelKey);
      return Promise.resolve(found ? { ...found } : null);
    },
    create: ({ data }: { data: Omit<TypeRow, 'id' | 'active' | 'sortOrder'> }) => {
      const created = { id: 'new', active: true, sortOrder: 999, ...data };
      types.push(created);
      return Promise.resolve(created);
    },
    update: ({ where, data }: { where: { key: string }; data: Partial<TypeRow> }) =>
      Promise.resolve(Object.assign(types.find((t) => t.key === where.key)!, data)),
  };
  const menuCategory = {
    groupBy: () => Promise.resolve([{ kind: 'pizzas', _count: { _all: 2 } }]),
    updateMany: ({ where, data }: { where: { kind: string; name: string }; data: object }) => {
      sections
        .filter((s) => s.kind === where.kind && s.name === where.name)
        .forEach((s) => Object.assign(s, data));
      return Promise.resolve({ count: 0 });
    },
  };
  const client = { categoryType, menuCategory };
  const prisma = {
    ...client,
    $transaction: (run: (tx: typeof client) => unknown) => run(client),
  } as unknown as PrismaService;
  const log = vi.fn().mockResolvedValue(undefined);
  return {
    svc: new CategoryTypesService(prisma, { log } as unknown as AuditService),
    types,
    sections,
    log,
  };
}

describe('SPEC-052-01 — DJAFAT’s list of categories', () => {
  it('SPEC-052-01-SC01 — sixty categories to start with, each once, with its own icon, in every group', () => {
    const icons = new Set<string>(CATEGORY_ICON_CHOICES.map((c) => c.key));
    expect(REFERENCE_CATEGORY_TYPES).toHaveLength(60);
    expect(new Set(REFERENCE_CATEGORY_TYPES.map(([key]) => key)).size).toBe(60);
    expect(new Set(REFERENCE_CATEGORY_TYPES.map(([, label]) => placeNameKey(label))).size).toBe(60);
    expect(new Set(REFERENCE_CATEGORY_TYPES.map(([, , , icon]) => icon)).size).toBe(60);
    for (const [key, label, , icon] of REFERENCE_CATEGORY_TYPES) {
      expect(key).toMatch(/^[a-z0-9_]{1,48}$/);
      expect(label.length).toBeLessThanOrEqual(40);
      expect(icons.has(icon)).toBe(true);
    }
    expect(new Set(REFERENCE_CATEGORY_TYPES.map(([, , group]) => group))).toEqual(
      new Set(CATEGORY_GROUPS.map((group) => group.key)),
    );
  });

  it('SPEC-052-01-SC02 — offered by group then in the order of the list, without the hidden ones', async () => {
    const { svc, types } = world();
    expect((await svc.listActive()).map((c) => c.key)).toEqual(['burgers', 'pizzas', 'jus']);
    types[2]!.active = false;
    expect((await svc.listActive()).map((c) => c.key)).toEqual(['pizzas', 'jus']);
    expect(await svc.listAll()).toMatchObject([
      { key: 'burgers', active: false, restaurantCount: 0 },
      { key: 'pizzas', active: true, restaurantCount: 2 },
      { key: 'jus', active: true, restaurantCount: 0 },
    ]);
  });

  it('SPEC-052-01-SC07 — an admin adds one with its icon; it is offered at once, and written in the audit log', async () => {
    const { svc, log } = world();
    const added = await svc.create('admin-1', {
      label: '  Jus   frais ',
      group: 'boissons',
      icon: 'citrus',
    });
    expect(added).toEqual({
      key: 'jus_frais',
      label: 'Jus frais',
      group: 'boissons',
      icon: 'citrus',
    });
    expect((await svc.listActive()).map((c) => c.key)).toContain('jus_frais');
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({ actorUserId: 'admin-1', action: 'CATEGORY_TYPE_CREATED' }),
    );
  });

  it('SPEC-052-01-SC07 — never twice the same name, accents and case aside', async () => {
    const { svc, types } = world();
    await expect(
      svc.create('admin-1', { label: 'PIZZAS', group: 'plats', icon: 'pizza' }),
    ).rejects.toMatchObject({ response: { code: 'CATEGORY_EXISTS' } });
    expect(types).toHaveLength(3);
  });

  it('SPEC-052-01-SC08 — a rename reaches the menus that carry the old name, not a name of the restaurant’s own', async () => {
    const { svc, sections } = world();
    const renamed = await svc.update('admin-1', 'pizzas', { label: 'Pizzas au four' });
    expect(renamed).toMatchObject({ key: 'pizzas', label: 'Pizzas au four' });
    expect(sections.map((s) => s.name)).toEqual(['Pizzas au four', 'Le four']);
    // The old name is free again; its key is not.
    const again = await svc.create('admin-1', { label: 'Pizzas', group: 'plats', icon: 'pizza' });
    expect(again.key).toBe('pizzas_2');
  });

  it('SPEC-052-01-SC08 — hidden, then offered again; an unknown one is a 404', async () => {
    const { svc } = world();
    await svc.update('admin-1', 'pizzas', { active: false });
    expect((await svc.listActive()).map((c) => c.key)).not.toContain('pizzas');
    await svc.update('admin-1', 'pizzas', { active: true });
    expect((await svc.listActive()).map((c) => c.key)).toContain('pizzas');
    await expect(svc.update('admin-1', 'inconnue', { active: false })).rejects.toMatchObject({
      response: { code: 'CATEGORY_NOT_FOUND' },
    });
  });

  it('SPEC-052-01-SC07 — an icon comes from the library, never from a web address', () => {
    const body = { label: 'Jus frais', group: 'boissons', icon: 'citrus' };
    expect(CreateCategoryTypeSchema.safeParse(body).success).toBe(true);
    for (const wrong of [
      { ...body, icon: 'https://exemple.td/jus.png' },
      { ...body, icon: 'inconnue' },
      { ...body, group: 'inconnu' },
      { ...body, label: 'J' },
      { ...body, label: 'J'.repeat(41) },
    ]) {
      expect(CreateCategoryTypeSchema.safeParse(wrong).success).toBe(false);
    }
    expect(UpdateCategoryTypeSchema.safeParse({}).success).toBe(false);
  });
});
