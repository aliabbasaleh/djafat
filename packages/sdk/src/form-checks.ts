import type { FieldErrors } from './account-form.js';

/**
 * FEAT-029 (SPEC-029-02): WHEN a form shows its messages, shared by the web
 * site, the consoles and the courier app. The rules and their words stay
 * where they are (`account-form`, `@djafat/core`); this only decides the
 * moment:
 *
 * - R1: nothing while a field is typed for the first time;
 * - R2: a field is checked when it is left, once something was typed in it;
 * - R3: a field that showed a message is checked again at every key, and so
 *   are the other fields that already showed one (a confirmation follows its
 *   password);
 * - R4: sending checks every field of the screen, in screen order;
 * - R7: the server's field errors show at once, and go when the field changes.
 *
 * Pure: a screen keeps the state with `useState` and calls these functions.
 */

export interface FieldCheck {
  /** Something was typed (or pasted) in the field. */
  readonly touched: boolean;
  /** The field already showed a message: it is checked at every key from now on. */
  readonly live: boolean;
  /** The message under the field, or null. */
  readonly message: string | null;
}

export type FieldChecks<F extends string> = Readonly<Partial<Record<F, FieldCheck>>>;

/** One field's rule: its message for these values, or null. */
export type FieldRule<F extends string, V> = (field: F, values: V) => string | null;

const FRESH: FieldCheck = { touched: false, live: false, message: null };

function stateOf<F extends string>(checks: FieldChecks<F>, field: F): FieldCheck {
  return checks[field] ?? FRESH;
}

/** R3: every field that already showed a message, checked again with these values. */
function recheckLive<F extends string, V>(
  checks: FieldChecks<F>,
  values: V,
  rule: FieldRule<F, V>,
): FieldChecks<F> {
  const next: Partial<Record<F, FieldCheck>> = { ...checks };
  for (const field of Object.keys(checks) as F[]) {
    const state = stateOf(checks, field);
    if (state.live) next[field] = { ...state, message: rule(field, values) };
  }
  return next;
}

/** A key typed (or a value pasted) in `field`; `values` are the form's values after it (R1, R3). */
export function checkOnChange<F extends string, V>(
  checks: FieldChecks<F>,
  field: NoInfer<F>,
  values: V,
  rule: FieldRule<F, V>,
): FieldChecks<F> {
  const marked: FieldChecks<F> = {
    ...checks,
    [field]: { ...stateOf(checks, field), touched: true },
  };
  return recheckLive(marked, values, rule);
}

/** `field` was left (R2): checked when something was typed in it; an untouched field shows nothing. */
export function checkOnBlur<F extends string, V>(
  checks: FieldChecks<F>,
  field: NoInfer<F>,
  values: V,
  rule: FieldRule<F, V>,
): FieldChecks<F> {
  const state = stateOf(checks, field);
  if (!state.touched) return checks;
  const message = rule(field, values);
  return { ...checks, [field]: { touched: true, live: state.live || message !== null, message } };
}

/**
 * Sending (R4): every field of the screen is checked; `problems` are the
 * fields with a message, in the order given (the screen's order), so the
 * focus can go to the first one.
 */
export function checkOnSubmit<F extends string, V>(
  checks: FieldChecks<F>,
  fields: readonly NoInfer<F>[],
  values: V,
  rule: FieldRule<F, V>,
): { readonly checks: FieldChecks<F>; readonly problems: readonly F[] } {
  const next: Partial<Record<F, FieldCheck>> = { ...checks };
  const problems: F[] = [];
  for (const field of fields) {
    const state = stateOf(checks, field);
    const message = rule(field, values);
    next[field] = { touched: state.touched, live: state.live || message !== null, message };
    if (message !== null) problems.push(field);
  }
  return { checks: next, problems };
}

/**
 * R7: the server's answer, field by field (`fieldErrorsFromApi`,
 * `signupFieldErrors`). The message shows at once; changing the field checks
 * it again with the screen's rule, which lets it go.
 */
export function withServerErrors<F extends string>(
  checks: FieldChecks<F>,
  errors: FieldErrors<F>,
): FieldChecks<F> {
  const next: Partial<Record<F, FieldCheck>> = { ...checks };
  for (const field of Object.keys(errors) as F[]) {
    const message = errors[field];
    if (message) next[field] = { touched: true, live: true, message };
  }
  return next;
}

/** The message under `field`, for the kit's `error` prop (undefined when none). */
export function messageOf<F extends string>(
  checks: FieldChecks<F>,
  field: NoInfer<F>,
): string | undefined {
  return checks[field]?.message ?? undefined;
}

/** SPEC-029-02 R5: the box at the top shows on a form of more than 3 fields. */
export const SUMMARY_MIN_FIELDS = 4;

/** SPEC-029-02 R5: « 1 point à corriger », « 4 points à corriger ». */
export function problemsTitle(count: number): string {
  return count === 1 ? '1 point à corriger' : `${count} points à corriger`;
}
