import type {
  CreateOptionGroupInput,
  CreateProductInput,
  ManagementOptionGroup,
  ManagementProduct,
  UpdateOptionGroupInput,
  UpdateProductInput,
} from '@djafat/sdk';
import { placeOf } from './dish-category';
import { formatMoney } from './format';

/**
 * FEAT-032 (SPEC-032-05): the menu's rules, pure — an option's price change in words, the dish panel's and the
 * option groups' messages (the API's limits, `product-management.schema.ts`), and what each « Enregistrer »
 * sends: only what changed.
 */

/** R4: « + 1 500 FCFA », « − 500 FCFA », « même prix ». */
export function deltaText(minor: string, currency: string): string {
  const value = BigInt(minor || '0');
  if (value === 0n) return 'même prix';
  const amount = formatMoney({ minor: String(value < 0n ? -value : value), currency });
  return value > 0n ? `+ ${amount}` : `− ${amount}`;
}

export interface DishForm {
  readonly name: string;
  readonly description: string;
  /** As typed, in whole FCFA. */
  readonly price: string;
  /** A section of the restaurant, or a category of the list it does not have yet (`dish-category.ts`). */
  readonly categoryId: string;
  readonly isAvailable: boolean;
  readonly isActive: boolean;
}

export type DishField = 'name' | 'description' | 'price' | 'categoryId';
export const DISH_FIELDS: readonly DishField[] = ['name', 'description', 'price', 'categoryId'];

/** The panel's starting values: the dish's, or an empty dish in its category (R2). */
export function dishFormOf(product: ManagementProduct | null, categoryId: string): DishForm {
  return product
    ? {
        name: product.name,
        description: product.description ?? '',
        price: product.price.minor,
        categoryId: product.categoryId ?? categoryId,
        isAvailable: product.isAvailable,
        isActive: product.isActive,
      }
    : {
        name: '',
        description: '',
        price: '',
        categoryId,
        isAvailable: true,
        isActive: true,
      };
}

/** A price typed with spaces (« 3 500 ») counts as its digits. */
function priceDigits(price: string): string {
  return price.replace(/[\s\u00a0\u202f]/g, '');
}

/** R3: each field's message, or null. */
export function dishProblem(field: DishField, form: DishForm): string | null {
  switch (field) {
    case 'name': {
      const name = form.name.trim();
      if (!name) return 'Donnez un nom au plat.';
      return name.length > 120 ? '120 caractères au plus.' : null;
    }
    case 'description':
      return form.description.trim().length > 1000 ? '1 000 caractères au plus.' : null;
    case 'price': {
      const digits = priceDigits(form.price);
      if (!digits) return 'Indiquez le prix.';
      return /^\d+$/.test(digits) ? null : 'Le prix est un nombre entier de FCFA, sans virgule.';
    }
    case 'categoryId':
      return form.categoryId ? null : 'Choisissez une catégorie.';
  }
}

/** R6: what changed on an existing dish — nothing else is sent. */
export function dishChanges(product: ManagementProduct, form: DishForm): UpdateProductInput {
  const name = form.name.trim();
  const description = form.description.trim();
  const priceMinor = String(BigInt(priceDigits(form.price)));
  return {
    ...(name !== product.name ? { name } : {}),
    ...(description !== (product.description ?? '') ? { description } : {}),
    ...(priceMinor !== product.price.minor ? { priceMinor } : {}),
    ...(form.categoryId !== (product.categoryId ?? '') ? placeOf(form.categoryId) : {}),
    ...(form.isActive !== product.isActive ? { isActive: form.isActive } : {}),
  };
}

/** R2: a new dish, in its category. */
export function newDishInput(form: DishForm): CreateProductInput {
  const description = form.description.trim();
  return {
    ...placeOf(form.categoryId),
    name: form.name.trim(),
    priceMinor: String(BigInt(priceDigits(form.price))),
    ...(description ? { description } : {}),
  };
}

export interface GroupRules {
  readonly name: string;
  readonly selectionType: 'single' | 'multiple';
  readonly isRequired: boolean;
  /** As typed. */
  readonly min: string;
  readonly max: string;
}

export type GroupField = 'name' | 'min' | 'max';
export const GROUP_FIELDS: readonly GroupField[] = ['name', 'min', 'max'];

export function rulesOf(group: ManagementOptionGroup): GroupRules {
  return {
    name: group.name,
    selectionType: group.selectionType,
    isRequired: group.isRequired,
    min: String(group.minSelections),
    max: String(group.maxSelections),
  };
}

function wholeIn(text: string, low: number, high: number): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text.trim());
  return value >= low && value <= high ? value : null;
}

/** R4, R5: a group's messages — a name of 1 to 80, a minimum of 0 to 20, a maximum of 1 to 20, and the rules. */
export function groupProblem(field: GroupField, rules: GroupRules): string | null {
  switch (field) {
    case 'name': {
      const name = rules.name.trim();
      if (!name) return 'Donnez un nom au groupe.';
      return name.length > 80 ? '80 caractères au plus.' : null;
    }
    case 'min': {
      const min = wholeIn(rules.min, 0, 20);
      if (min === null) return 'Un nombre entier de 0 à 20.';
      return rules.isRequired && min < 1 ? 'Obligatoire : 1 choix au moins.' : null;
    }
    case 'max': {
      const max = wholeIn(rules.max, 1, 20);
      if (max === null) return 'Un nombre entier de 1 à 20.';
      if (rules.selectionType === 'single' && max !== 1) return 'Un seul choix : maximum 1.';
      const min = wholeIn(rules.min, 0, 20);
      return min !== null && max < min ? 'Le maximum ne peut pas être sous le minimum.' : null;
    }
  }
}

/** R4, R6: what changed on an existing group (its type and its options never change here), or null. */
export function groupChanges(
  group: ManagementOptionGroup,
  rules: GroupRules,
): UpdateOptionGroupInput | null {
  const name = rules.name.trim();
  const min = Number(rules.min.trim());
  const max = Number(rules.max.trim());
  const changes: UpdateOptionGroupInput = {
    ...(name !== group.name ? { name } : {}),
    ...(rules.isRequired !== group.isRequired ? { isRequired: rules.isRequired } : {}),
    ...(min !== group.minSelections ? { minSelections: min } : {}),
    ...(max !== group.maxSelections ? { maxSelections: max } : {}),
  };
  return Object.keys(changes).length > 0 ? changes : null;
}

export interface NewOption {
  readonly name: string;
  /** As typed: whole FCFA, « - » or « − » for cheaper. */
  readonly delta: string;
}

export interface NewGroupForm extends GroupRules {
  readonly options: readonly NewOption[];
}

export const MAX_OPTIONS = 20;

/** R5: a new group's starting values — a single choice, required, 1 to 1, one empty option. */
export function emptyNewGroup(): NewGroupForm {
  return {
    name: '',
    selectionType: 'single',
    isRequired: true,
    min: '1',
    max: '1',
    options: [{ name: '', delta: '0' }],
  };
}

function deltaDigits(delta: string): string {
  return delta.replace(/[\s\u00a0\u202f]/g, '').replace('−', '-');
}

/** R5: an option's messages. */
export function optionProblem(field: 'name' | 'delta', option: NewOption): string | null {
  if (field === 'name') {
    const name = option.name.trim();
    if (!name) return 'Donnez un nom à l’option.';
    return name.length > 60 ? '60 caractères au plus.' : null;
  }
  const digits = deltaDigits(option.delta);
  return digits === '' || /^-?\d+$/.test(digits)
    ? null
    : 'Un nombre entier de FCFA (« − » pour moins cher).';
}

/** R5: every message of a new group, keyed as the screen shows them (`name`, `min`, `max`, `options`, `option-N-name`…). */
export function newGroupProblems(form: NewGroupForm): Readonly<Record<string, string>> {
  const problems: Record<string, string> = {};
  for (const field of GROUP_FIELDS) {
    const message = groupProblem(field, form);
    if (message) problems[field] = message;
  }
  if (form.options.length === 0) problems['options'] = 'Ajoutez au moins une option.';
  form.options.forEach((option, index) => {
    for (const field of ['name', 'delta'] as const) {
      const message = optionProblem(field, option);
      if (message) problems[`option-${index}-${field}`] = message;
    }
  });
  return problems;
}

/** R5: the new group as the API takes it. */
export function newGroupInput(form: NewGroupForm): CreateOptionGroupInput {
  return {
    name: form.name.trim(),
    selectionType: form.selectionType,
    isRequired: form.isRequired,
    minSelections: Number(form.min.trim()),
    maxSelections: Number(form.max.trim()),
    options: form.options.map((option) => ({
      name: option.name.trim(),
      priceDeltaMinor: String(BigInt(deltaDigits(option.delta) || '0')),
    })),
  };
}

/** R6: one sending of « Enregistrer ». */
export type SaveStep =
  | { readonly kind: 'dish'; readonly input: UpdateProductInput }
  | { readonly kind: 'availability'; readonly isAvailable: boolean }
  | { readonly kind: 'group'; readonly groupId: string; readonly input: UpdateOptionGroupInput }
  | { readonly kind: 'new-group'; readonly input: CreateOptionGroupInput };

/**
 * R6: what « Enregistrer » sends, in order — the dish, its availability, each group changed, the new group — and
 * only what changed. A new dish (`product` null) is created first (`newDishInput`); these steps then follow on it:
 * « Épuisé » or « Masqué » when chosen, and its first group.
 */
export function saveSteps(
  product: ManagementProduct | null,
  form: DishForm,
  rules: Readonly<Record<string, GroupRules>>,
  newGroup: NewGroupForm | null,
): readonly SaveStep[] {
  const steps: SaveStep[] = [];
  if (product) {
    const changes = dishChanges(product, form);
    if (Object.keys(changes).length > 0) steps.push({ kind: 'dish', input: changes });
    if (form.isAvailable !== product.isAvailable) {
      steps.push({ kind: 'availability', isAvailable: form.isAvailable });
    }
    for (const group of product.optionGroups) {
      const groupRules = rules[group.id];
      const changed = groupRules ? groupChanges(group, groupRules) : null;
      if (changed) steps.push({ kind: 'group', groupId: group.id, input: changed });
    }
  } else {
    if (!form.isActive) steps.push({ kind: 'dish', input: { isActive: false } });
    if (!form.isAvailable) steps.push({ kind: 'availability', isAvailable: false });
  }
  if (newGroup) steps.push({ kind: 'new-group', input: newGroupInput(newGroup) });
  return steps;
}

/** R4, R5: « Obligatoire » turned on asks for 1 choice at least; turned off, it asks for none. */
export function withRequired<T extends GroupRules>(rules: T, isRequired: boolean): T {
  const min = rules.min.trim();
  const nextMin = isRequired ? (min === '' || min === '0' ? '1' : rules.min) : '0';
  return { ...rules, isRequired, min: nextMin };
}

/** R6: everything the panel checks — the dish, its groups' rules, the new group. */
export interface PanelValues {
  readonly form: DishForm;
  readonly rules: Readonly<Record<string, GroupRules>>;
  readonly newGroup: NewGroupForm | null;
}

/** The new group's fields, as `newGroupProblems` keys them. */
function newGroupKeys(form: NewGroupForm): readonly string[] {
  return [
    ...GROUP_FIELDS,
    'options',
    ...form.options.flatMap((_, index) => [`option-${index}-name`, `option-${index}-delta`]),
  ];
}

/**
 * R6: every field of the panel, in the screen's order — `dish:name`…, `group:<id>:name`…, `new:name`,
 * `new:option-0-name`… — for the FEAT-029 checks and the « N points à corriger » box.
 */
export function panelFields(groupIds: readonly string[], values: PanelValues): readonly string[] {
  return [
    ...DISH_FIELDS.map((field) => `dish:${field}`),
    ...groupIds.flatMap((id) => GROUP_FIELDS.map((field) => `group:${id}:${field}`)),
    ...(values.newGroup ? newGroupKeys(values.newGroup).map((key) => `new:${key}`) : []),
  ];
}

/** R3 to R5: the message of one field of the panel (a key of `panelFields`), or null. */
export function panelProblem(field: string, values: PanelValues): string | null {
  const [scope, first = '', second = ''] = field.split(':');
  if (scope === 'dish') {
    return DISH_FIELDS.includes(first as DishField)
      ? dishProblem(first as DishField, values.form)
      : null;
  }
  if (scope === 'group') {
    const rules = values.rules[first];
    return rules && GROUP_FIELDS.includes(second as GroupField)
      ? groupProblem(second as GroupField, rules)
      : null;
  }
  if (scope === 'new' && values.newGroup) return newGroupProblems(values.newGroup)[first] ?? null;
  return null;
}

const DISH_LABELS: Readonly<Record<DishField, string>> = {
  name: 'Nom du plat',
  description: 'Description',
  price: 'Prix',
  categoryId: 'Catégorie',
};
const GROUP_LABELS: Readonly<Record<string, string>> = {
  name: 'nom',
  min: 'minimum',
  max: 'maximum',
  options: 'options',
};

/** R6: the field a message of « N points à corriger » is about — « Prix », « Portion, maximum », « Nouveau groupe, option 2 ». */
export function panelFieldLabel(
  field: string,
  groupNames: Readonly<Record<string, string>>,
): string {
  const [scope, first = '', second = ''] = field.split(':');
  if (scope === 'dish') return DISH_LABELS[first as DishField] ?? first;
  if (scope === 'group')
    return `${groupNames[first] ?? 'Groupe'}, ${GROUP_LABELS[second] ?? second}`;
  const option = /^option-(\d+)-(name|delta)$/.exec(first);
  if (option) {
    const label = `Nouveau groupe, option ${Number(option[1]) + 1}`;
    return option[2] === 'delta' ? `${label}, écart de prix` : label;
  }
  return `Nouveau groupe, ${GROUP_LABELS[first] ?? first}`;
}

/** R1: one dish of the list — its photo, its name, its price and groups, « Disponible » or « Épuisé », « Masqué ». */
export interface DishLine {
  readonly name: string;
  readonly photo: string | null;
  /** « 3 500 FCFA · Portion ». */
  readonly meta: string;
  readonly availability: 'Disponible' | 'Épuisé';
  readonly hidden: boolean;
}

export function dishLine(product: ManagementProduct): DishLine {
  return {
    name: product.name,
    photo: product.imageUrl,
    meta: [formatMoney(product.price), ...product.optionGroups.map((group) => group.name)].join(
      ' · ',
    ),
    availability: product.isAvailable ? 'Disponible' : 'Épuisé',
    hidden: !product.isActive,
  };
}

/** What « Enregistrer » needs from the API (`api.restaurant.products`): create a dish, send one step. */
export interface MenuWriter {
  readonly create: (input: CreateProductInput) => Promise<{ readonly id: string }>;
  readonly send: (productId: string, step: SaveStep) => Promise<unknown>;
}

export interface SaveOutcome {
  /** Every sending passed. */
  readonly ok: boolean;
  /** The dish saved, or created — null when its creation was refused. */
  readonly productId: string | null;
  /** How many sendings passed: what passed stays on the server. */
  readonly passed: number;
  /** The first refusal; nothing after it was sent. */
  readonly error?: unknown;
}

/**
 * R6 and « Erreurs et cas limites »: a new dish is created first, then what changed leaves in order; the first
 * refusal stops the rest — what passed stays, the failure is said, and the panel keeps what was not sent.
 */
export async function runSave(
  baseline: ManagementProduct | null,
  values: PanelValues,
  writer: MenuWriter,
): Promise<SaveOutcome> {
  const steps = saveSteps(baseline, values.form, values.rules, values.newGroup);
  let productId = baseline?.id ?? null;
  let passed = 0;
  try {
    if (!productId) {
      productId = (await writer.create(newDishInput(values.form))).id;
      passed += 1;
    }
    for (const step of steps) {
      await writer.send(productId, step);
      passed += 1;
    }
    return { ok: true, productId, passed };
  } catch (error) {
    return { ok: false, productId, passed, error };
  }
}
