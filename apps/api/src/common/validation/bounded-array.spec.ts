import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { boundedArray } from './bounded-array';

/**
 * B-102 — `boundedArray` must behave as `z.array(...).min().max()` for every
 * payload the contract allows or refuses cheaply, and must refuse an array
 * that is too long WITHOUT visiting its elements (zod 3 does visit them, and
 * adds one issue per invalid element: 524 269 issues for a 1 MiB body).
 */

/** An element schema that counts how many times it is asked to validate something. */
function countingElement() {
  const calls = { n: 0 };
  const element = z.custom<number>((value) => {
    calls.n += 1;
    return typeof value === 'number';
  }, 'not a number');
  return { element, calls };
}

const issuesOf = (schema: z.ZodTypeAny, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues;
};

describe('boundedArray — the length is checked before any element', () => {
  it('refuses an oversized array with ONE issue and never runs the element schema', () => {
    const { element, calls } = countingElement();
    const schema = boundedArray(element, 3);

    // 10 000 strings: each one would be an invalid element for the native schema.
    const issues = issuesOf(
      schema,
      Array.from({ length: 10_000 }, () => 'x'),
    );

    expect(issues).toEqual([
      {
        code: 'too_big',
        type: 'array',
        maximum: 3,
        inclusive: true,
        exact: false,
        message: 'Array must contain at most 3 element(s)',
        path: [],
      },
    ]);
    expect(calls.n).toBe(0);
  });

  it('premise — a plain z.array still validates every element of an oversized array (zod 3)', () => {
    // If this fails, zod stopped doing it: re-evaluate whether `boundedArray` is still needed
    // (GHSA-mrhx-c7xc-m3w5 describes the same defect in zod 4).
    const { element, calls } = countingElement();

    const issues = issuesOf(
      z.array(element).max(3),
      Array.from({ length: 1_000 }, () => 'x'),
    );

    expect(calls.n).toBe(1_000);
    expect(issues).toHaveLength(1_001); // 1 too_big + one per invalid element
  });

  it('counts the same cost whatever the oversized payload holds', () => {
    const { element, calls } = countingElement();
    const schema = boundedArray(element, 5);

    for (const filler of [1, 'x', null, {}, [[[]]]]) {
      expect(
        issuesOf(
          schema,
          Array.from({ length: 2_000 }, () => filler),
        ),
      ).toHaveLength(1);
    }
    expect(calls.n).toBe(0);
  });

  it('accepts exactly `max` elements and refuses `max + 1`', () => {
    const schema = boundedArray(z.number(), 4);
    expect(schema.safeParse([1, 2, 3, 4]).success).toBe(true);
    expect(issuesOf(schema, [1, 2, 3, 4, 5]).map((i) => i.code)).toEqual(['too_big']);
  });

  it('still validates the elements of an array within the cap, at their own path', () => {
    const { element, calls } = countingElement();
    const schema = boundedArray(element, 3);

    const issues = issuesOf(schema, [1, 'x', 3]);

    expect(calls.n).toBe(3);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'custom', message: 'not a number', path: [1] });
  });
});

describe('boundedArray — same answers as z.array(...).min().max() on ordinary input', () => {
  const element = z.object({ id: z.number().int() }).strict();
  const native = z.array(element).min(1).max(3);
  const bounded = boundedArray(element, 3, 1);

  const cases: Array<[string, unknown]> = [
    ['valid', [{ id: 1 }, { id: 2 }]],
    ['valid, at the cap', [{ id: 1 }, { id: 2 }, { id: 3 }]],
    ['empty, below the minimum', []],
    ['too long, every element valid', [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]],
    ['an invalid element within the cap', [{ id: 1 }, { id: 'x' }]],
    ['an unknown key within the cap', [{ id: 1, extra: true }]],
    ['a string', 'not an array'],
    ['an object', { 0: { id: 1 } }],
    ['null', null],
    ['undefined', undefined],
  ];

  it.each(cases)('%s', (_label, input) => {
    expect(issuesOf(bounded, input)).toEqual(issuesOf(native, input));
    const a = native.safeParse(input);
    const b = bounded.safeParse(input);
    expect(b.success).toBe(a.success);
    if (a.success && b.success) expect(b.data).toEqual(a.data);
  });

  it('applies the minimum', () => {
    expect(issuesOf(boundedArray(z.number(), 3, 2), [1]).map((i) => i.code)).toEqual(['too_small']);
    expect(boundedArray(z.number(), 3, 2).safeParse([1, 2]).success).toBe(true);
  });

  it('defaults to no minimum', () => {
    expect(boundedArray(z.number(), 3).safeParse([]).success).toBe(true);
  });
});

describe('boundedArray — composes like z.array', () => {
  it('.optional() and .default() keep working, and the cap still applies', () => {
    const optional = boundedArray(z.number(), 2).optional();
    expect(optional.parse(undefined)).toBeUndefined();
    expect(issuesOf(optional, [1, 2, 3])).toHaveLength(1);

    const withDefault = boundedArray(z.number(), 2).default([]);
    expect(withDefault.parse(undefined)).toEqual([]);
    expect(issuesOf(withDefault, [1, 2, 3])).toHaveLength(1);
  });

  it('a transform on the array runs after the cap, which is measured on the RAW payload', () => {
    // The cart's `selectedOptionIds`: padding with duplicates must not slip under the cap.
    const deduped = boundedArray(z.string(), 3).transform((v) => [...new Set(v)]);
    expect(deduped.parse(['a', 'a', 'a'])).toEqual(['a']);
    expect(issuesOf(deduped, ['a', 'a', 'a', 'a']).map((i) => i.code)).toEqual(['too_big']);
  });

  it('keeps the element schema output (transforms and defaults of the elements)', () => {
    const schema = boundedArray(
      z.object({ n: z.string().transform((s) => BigInt(s)), tag: z.string().default('t') }),
      2,
    );
    expect(schema.parse([{ n: '5' }])).toEqual([{ n: 5n, tag: 't' }]);
  });

  it('nested arrays are each capped before their elements', () => {
    const { element, calls } = countingElement();
    const schema = boundedArray(z.object({ ids: boundedArray(element, 2) }), 2);

    // Outer too long: nothing below is visited.
    expect(issuesOf(schema, [{ ids: [1] }, { ids: [1] }, { ids: [1] }])).toHaveLength(1);
    expect(calls.n).toBe(0);

    // Inner too long: one issue, at the inner array's path, without visiting its elements.
    const issues = issuesOf(schema, [{ ids: ['x', 'x', 'x', 'x', 'x'] }]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'too_big', path: [0, 'ids'] });
    expect(calls.n).toBe(0);
  });

  it('inside a union (the courier location body) an oversized array gives the one too_big', () => {
    const { element, calls } = countingElement();
    const point = z.object({ lat: element }).strict();
    const schema = z.union([point, boundedArray(point, 2, 1)]);

    const issues = issuesOf(
      schema,
      Array.from({ length: 5_000 }, () => ({ lat: 'x' })),
    );

    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'too_big', maximum: 2 });
    expect(calls.n).toBe(0);
  });
});

/**
 * The regression net: the guard only protects what goes through it. A request
 * schema of the API that declares a raw `z.array(...)` brings the cost back,
 * so the sources are scanned instead of trusting every future author to know.
 */
describe('request schemas of the API declare no raw array', () => {
  const SRC = join(__dirname, '..', '..');
  const HELPER = 'common/validation/bounded-array.ts';

  function sourceFiles(): string[] {
    return readdirSync(SRC, { recursive: true })
      .map(String)
      .map((f) => f.split(sep).join('/'))
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts') && !f.endsWith('.d.ts'))
      .filter((f) => f !== HELPER);
  }

  it('finds the sources it is meant to scan', () => {
    const files = sourceFiles();
    expect(files.length).toBeGreaterThan(100);
    expect(files).toContain('modules/carts/dto/cart-item.schema.ts');
    expect(files).toContain('modules/couriers/dto/update-location.schema.ts');
  });

  it('has no `.array(` outside the helper — use boundedArray(element, max, min)', () => {
    // A call may be split over lines (`z\n  .array(`), which a one-line grep misses.
    const offenders = sourceFiles().filter((f) =>
      /\.\s*array\s*\(/.test(readFileSync(join(SRC, f), 'utf8')),
    );
    expect(
      offenders,
      'These files declare a raw zod array. zod 3 validates every element of an oversized array ' +
        'and adds one issue per invalid element (B-102): use boundedArray from ' +
        `${relative(join(SRC, '..'), join(SRC, HELPER)).split(sep).join('/')}. ` +
        '(The scan is deliberately literal: a comment that writes the call trips it too, reword it.)',
    ).toEqual([]);
  });
});
