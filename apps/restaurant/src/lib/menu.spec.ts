import { describe, expect, it } from 'vitest';
import type { ManagementOptionGroup, ManagementProduct } from '@djafat/sdk';
import type { SaveStep } from './menu';
import {
  deltaText,
  dishLine,
  dishChanges,
  dishFormOf,
  dishProblem,
  emptyNewGroup,
  groupChanges,
  groupProblem,
  newDishInput,
  newGroupInput,
  newGroupProblems,
  rulesOf,
  runSave,
  panelFieldLabel,
  panelFields,
  panelProblem,
  saveSteps,
  withRequired,
} from './menu';

const PORTION: ManagementOptionGroup = {
  id: 'g-portion',
  name: 'Portion',
  selectionType: 'single',
  minSelections: 1,
  maxSelections: 1,
  isRequired: true,
  isActive: true,
  options: [
    { id: 'o1', name: 'Demi', priceDelta: { minor: '-500', currency: 'XAF' }, isAvailable: true },
    { id: 'o2', name: 'Entier', priceDelta: { minor: '0', currency: 'XAF' }, isAvailable: true },
    {
      id: 'o3',
      name: 'Familial',
      priceDelta: { minor: '1500', currency: 'XAF' },
      isAvailable: true,
    },
  ],
};

const POULET: ManagementProduct = {
  id: 'p-poulet',
  categoryId: 'c-plats',
  slug: 'poulet-braise',
  name: 'Poulet braisé',
  description: 'Poulet mariné et braisé au feu de bois.',
  imageUrl: null,
  price: { minor: '3500', currency: 'XAF' },
  isActive: true,
  isAvailable: true,
  sortOrder: 0,
  optionGroups: [PORTION],
};

const strip = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('SPEC-032-05 — le menu', () => {
  it('SPEC-032-05-SC04 — le nom et le prix changés : seulement eux partent', () => {
    const form = { ...dishFormOf(POULET, 'c-plats'), name: 'Poulet braisé entier', price: '4000' };
    expect(dishChanges(POULET, form)).toEqual({ name: 'Poulet braisé entier', priceMinor: '4000' });
    expect(dishChanges(POULET, dishFormOf(POULET, 'c-plats'))).toEqual({});
    expect(dishChanges(POULET, { ...dishFormOf(POULET, 'c-plats'), price: '3 500' })).toEqual({});
  });

  it('SPEC-032-05-SC05 — nom vidé et prix « 12,5 » : deux messages, rien ne part', () => {
    const form = { ...dishFormOf(POULET, 'c-plats'), name: '  ', price: '12,5' };
    expect(dishProblem('name', form)).toBe('Donnez un nom au plat.');
    expect(dishProblem('price', form)).toBe('Le prix est un nombre entier de FCFA, sans virgule.');
    expect(dishProblem('price', { ...form, price: '' })).toBe('Indiquez le prix.');
    expect(dishProblem('name', { ...form, name: 'x'.repeat(121) })).toBe('120 caractères au plus.');
    expect(dishProblem('description', { ...form, description: 'x'.repeat(1001) })).toBe(
      '1 000 caractères au plus.',
    );
    expect(dishProblem('categoryId', { ...form, categoryId: '' })).toBe(
      'Choisissez une catégorie.',
    );
  });

  it('SPEC-032-05-SC06 — un nouveau groupe « Taille » part tel quel ; un seul choix avec un maximum de 2 : « Un seul choix : maximum 1. »', () => {
    const form = {
      ...emptyNewGroup(),
      name: 'Taille',
      options: [
        { name: 'Petite', delta: '0' },
        { name: 'Grande', delta: '500' },
      ],
    };
    expect(newGroupProblems(form)).toEqual({});
    expect(newGroupInput(form)).toEqual({
      name: 'Taille',
      selectionType: 'single',
      isRequired: true,
      minSelections: 1,
      maxSelections: 1,
      options: [
        { name: 'Petite', priceDeltaMinor: '0' },
        { name: 'Grande', priceDeltaMinor: '500' },
      ],
    });
    expect(newGroupProblems({ ...form, max: '2' })).toEqual({ max: 'Un seul choix : maximum 1.' });
  });

  it('SPEC-032-05-SC06 — les règles d’un nouveau groupe : nom, options, minimum, maximum, écart de prix négatif permis', () => {
    expect(newGroupProblems({ ...emptyNewGroup(), options: [{ name: '', delta: '1,5' }] })).toEqual(
      {
        name: 'Donnez un nom au groupe.',
        'option-0-name': 'Donnez un nom à l’option.',
        'option-0-delta': 'Un nombre entier de FCFA (« − » pour moins cher).',
      },
    );
    expect(newGroupProblems({ ...emptyNewGroup(), name: 'Sauce', options: [] })).toEqual({
      options: 'Ajoutez au moins une option.',
    });
    const cheaper = {
      ...emptyNewGroup(),
      name: 'Portion',
      options: [{ name: 'Demi', delta: '−500' }],
    };
    expect(newGroupProblems(cheaper)).toEqual({});
    expect(newGroupInput(cheaper).options).toEqual([{ name: 'Demi', priceDeltaMinor: '-500' }]);
    const multiple = { ...emptyNewGroup(), name: 'Sauces', selectionType: 'multiple' as const };
    expect(groupProblem('min', { ...multiple, isRequired: true, min: '0' })).toBe(
      'Obligatoire : 1 choix au moins.',
    );
    expect(groupProblem('max', { ...multiple, isRequired: false, min: '3', max: '2' })).toBe(
      'Le maximum ne peut pas être sous le minimum.',
    );
    expect(groupProblem('min', { ...multiple, min: '21' })).toBe('Un nombre entier de 0 à 20.');
    expect(groupProblem('max', { ...multiple, max: '0' })).toBe('Un nombre entier de 1 à 20.');
  });

  it('SPEC-032-05-SC07 — « Portion » rendu facultatif avec un minimum de 0 : seulement ces deux règles partent', () => {
    const rules = { ...rulesOf(PORTION), isRequired: false, min: '0' };
    expect(groupProblem('min', rules)).toBeNull();
    expect(groupChanges(PORTION, rules)).toEqual({ isRequired: false, minSelections: 0 });
    expect(groupChanges(PORTION, rulesOf(PORTION))).toBeNull();
  });

  it('SPEC-032-05-SC08 — les options se lisent avec leur écart de prix', () => {
    expect(PORTION.options.map((o) => strip(deltaText(o.priceDelta.minor, 'XAF')))).toEqual([
      '− 500 FCFA',
      'même prix',
      '+ 1 500 FCFA',
    ]);
  });

  it('SPEC-032-05-SC10 — un plat nouveau part dans sa catégorie', () => {
    const form = { ...dishFormOf(null, 'c-boissons'), name: 'Jus de gingembre', price: '700' };
    expect(form.categoryId).toBe('c-boissons');
    expect(newDishInput(form)).toEqual({
      categoryId: 'c-boissons',
      name: 'Jus de gingembre',
      priceMinor: '700',
    });
  });

  it('SPEC-032-05-SC04, SC07 — « Enregistrer » envoie dans l’ordre ce qui a changé : le plat, sa disponibilité, le groupe changé, le nouveau groupe', () => {
    const form = {
      ...dishFormOf(POULET, 'c-plats'),
      name: 'Poulet braisé entier',
      price: '4000',
      isAvailable: false,
    };
    const rules = { [PORTION.id]: { ...rulesOf(PORTION), isRequired: false, min: '0' } };
    const taille = {
      ...emptyNewGroup(),
      name: 'Taille',
      options: [
        { name: 'Petite', delta: '0' },
        { name: 'Grande', delta: '500' },
      ],
    };
    expect(saveSteps(POULET, form, rules, taille)).toEqual([
      { kind: 'dish', input: { name: 'Poulet braisé entier', priceMinor: '4000' } },
      { kind: 'availability', isAvailable: false },
      { kind: 'group', groupId: 'g-portion', input: { isRequired: false, minSelections: 0 } },
      { kind: 'new-group', input: newGroupInput(taille) },
    ]);
  });

  it('SPEC-032-05 R6 — rien de changé : rien ne part', () => {
    const rules = { [PORTION.id]: rulesOf(PORTION) };
    expect(saveSteps(POULET, dishFormOf(POULET, 'c-plats'), rules, null)).toEqual([]);
  });

  it('SPEC-032-05-SC10 — un plat nouveau « Épuisé » et « Masqué » : créé, puis ces deux choix suivent', () => {
    const form = {
      ...dishFormOf(null, 'c-boissons'),
      name: 'Jus de gingembre',
      price: '700',
      isAvailable: false,
      isActive: false,
    };
    expect(saveSteps(null, form, {}, null)).toEqual([
      { kind: 'dish', input: { isActive: false } },
      { kind: 'availability', isAvailable: false },
    ]);
    expect(saveSteps(null, { ...form, isAvailable: true, isActive: true }, {}, null)).toEqual([]);
  });

  it('SPEC-032-05-SC07 — « Obligatoire » éteint : plus de minimum ; rallumé : 1 choix au moins', () => {
    const portion = rulesOf(PORTION);
    const optional = withRequired(portion, false);
    expect(optional).toEqual({ ...portion, isRequired: false, min: '0' });
    expect(groupChanges(PORTION, optional)).toEqual({ isRequired: false, minSelections: 0 });
    expect(withRequired(optional, true)).toEqual({ ...portion, isRequired: true, min: '1' });
    expect(withRequired({ ...portion, min: '2', max: '3' }, true).min).toBe('2');
  });

  it('SPEC-032-05-SC05, SC06 — « Enregistrer » vérifie tout le panneau : le plat, ses groupes, le nouveau groupe', () => {
    const values = {
      form: { ...dishFormOf(POULET, 'c-plats'), name: '', price: '12,5' },
      rules: { [PORTION.id]: { ...rulesOf(PORTION), max: '2' } },
      newGroup: { ...emptyNewGroup(), name: 'Taille', options: [{ name: '', delta: '500' }] },
    };
    const fields = panelFields([PORTION.id], values);
    expect(fields.slice(0, 4)).toEqual([
      'dish:name',
      'dish:description',
      'dish:price',
      'dish:categoryId',
    ]);
    const problems = fields
      .map((field) => [field, panelProblem(field, values)] as const)
      .filter(([, message]) => message !== null);
    expect(problems).toEqual([
      ['dish:name', 'Donnez un nom au plat.'],
      ['dish:price', 'Le prix est un nombre entier de FCFA, sans virgule.'],
      ['group:g-portion:max', 'Un seul choix : maximum 1.'],
      ['new:option-0-name', 'Donnez un nom à l’option.'],
    ]);
    expect(panelFields([], { ...values, newGroup: null })).toHaveLength(4);
  });

  it('SPEC-032-05 R6 — « N points à corriger » dit de quel champ parle chaque message', () => {
    const names = { 'g-portion': 'Portion' };
    expect(panelFieldLabel('dish:price', names)).toBe('Prix');
    expect(panelFieldLabel('group:g-portion:max', names)).toBe('Portion, maximum');
    expect(panelFieldLabel('new:name', names)).toBe('Nouveau groupe, nom');
    expect(panelFieldLabel('new:option-1-name', names)).toBe('Nouveau groupe, option 2');
    expect(panelFieldLabel('new:option-0-delta', names)).toBe(
      'Nouveau groupe, option 1, écart de prix',
    );
  });

  it('SPEC-032-05-SC01 — la liste : chaque plat montre sa photo, son nom, son prix, ses groupes et « Disponible »', () => {
    const poulet = dishLine({ ...POULET, imageUrl: 'https://cdn.test/poulet.jpg' });
    expect({ ...poulet, meta: strip(poulet.meta) }).toEqual({
      name: 'Poulet braisé',
      photo: 'https://cdn.test/poulet.jpg',
      meta: '3 500 FCFA · Portion',
      availability: 'Disponible',
      hidden: false,
    });
    const frites = dishLine({
      ...POULET,
      id: 'p-frites',
      name: 'Frites',
      price: { minor: '1000', currency: 'XAF' },
      optionGroups: [],
    });
    expect(strip(frites.meta)).toBe('1 000 FCFA');
    expect(frites.photo).toBeNull();
  });

  it('SPEC-032-05-SC02 — Frites éteint : la ligne dit « Épuisé » ; un plat masqué le dit', () => {
    expect(dishLine({ ...POULET, isAvailable: false }).availability).toBe('Épuisé');
    expect(dishLine({ ...POULET, isActive: false }).hidden).toBe(true);
  });
});

describe('SPEC-032-05 R6 — « Enregistrer » envoie, dans l’ordre, et s’arrête au premier refus', () => {
  function writer(refuse?: SaveStep['kind'] | 'create') {
    const calls: string[] = [];
    return {
      calls,
      create: async (input: { name: string }) => {
        calls.push(`create ${input.name}`);
        if (refuse === 'create') throw new Error('422');
        return { id: 'p-new' };
      },
      send: async (productId: string, step: SaveStep) => {
        calls.push(`${step.kind} ${productId}`);
        if (refuse === step.kind) throw new Error('422');
      },
    };
  }
  const taille = {
    ...emptyNewGroup(),
    name: 'Taille',
    options: [
      { name: 'Petite', delta: '0' },
      { name: 'Grande', delta: '500' },
    ],
  };

  it('SPEC-032-05-SC10 — un plat nouveau est créé d’abord, puis ses choix suivent sur lui', async () => {
    const w = writer();
    const form = {
      ...dishFormOf(null, 'c-boissons'),
      name: 'Jus de gingembre',
      price: '700',
      isAvailable: false,
    };
    const outcome = await runSave(null, { form, rules: {}, newGroup: taille }, w);
    expect(outcome).toEqual({ ok: true, productId: 'p-new', passed: 3 });
    expect(w.calls).toEqual(['create Jus de gingembre', 'availability p-new', 'new-group p-new']);
  });

  it('SPEC-032-05 « Erreurs et cas limites » — le premier refus arrête : ce qui est passé reste, rien après ne part', async () => {
    const w = writer('group');
    const values = {
      form: { ...dishFormOf(POULET, 'c-plats'), price: '4000' },
      rules: { [PORTION.id]: { ...rulesOf(PORTION), isRequired: false, min: '0' } },
      newGroup: taille,
    };
    const outcome = await runSave(POULET, values, w);
    expect(outcome).toMatchObject({ ok: false, productId: 'p-poulet', passed: 1 });
    expect(w.calls).toEqual(['dish p-poulet', 'group p-poulet']);
  });

  it('SPEC-032-05 « Erreurs et cas limites » — la création refusée : rien d’autre ne part', async () => {
    const w = writer('create');
    const form = { ...dishFormOf(null, 'c-boissons'), name: 'Jus', price: '700' };
    const outcome = await runSave(null, { form, rules: {}, newGroup: taille }, w);
    expect(outcome).toMatchObject({ ok: false, productId: null, passed: 0 });
    expect(w.calls).toEqual(['create Jus']);
  });
});
