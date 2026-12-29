import { z } from 'zod';

/**
 * `z.array(element).min(min).max(max)`, except that an array longer than
 * `max` is refused BEFORE any of its elements is looked at.
 *
 * Why it exists (B-102). zod 3's `ZodArray` records its `too_big` issue and
 * then still validates every element, adding one issue per invalid element
 * (GHSA-mrhx-c7xc-m3w5 describes the same defect in zod 4). The API's body
 * limit is 1 MiB, which holds about 524 000 elements: measured on the real
 * schemas, that is 524 269 issues, about 2 s of blocked event loop and about
 * 150 MB of heap for ONE request — and the exception filter then copies every
 * issue into the 422 body. A plain `.max()` therefore bounds what is ACCEPTED
 * but not what it COSTS to refuse.
 *
 * Here the length is checked first and, when it is too long, the element
 * schema never runs: one issue, whatever the payload holds.
 *
 * `max` is the contract's own ceiling (the number that used to be written in
 * `.max()`), never a new threshold. Everything else behaves as `z.array`:
 * same issue codes and messages, same `.default()` / `.optional()` /
 * `.transform()` composition, and the length cap still applies to the RAW
 * payload (before any de-duplication a transform does afterwards).
 *
 * Every array of the API's request schemas goes through this function — a
 * spec scans the sources and fails on a bare `z.array` — so a new schema
 * cannot reintroduce the cost.
 */
export function boundedArray<T extends z.ZodTypeAny>(
  element: T,
  max: number,
  min = 0,
): z.ZodType<Array<z.output<T>>, z.ZodTypeDef, Array<z.input<T>>> {
  const lengthFirst = z.any().superRefine((value, ctx) => {
    if (Array.isArray(value) && value.length > max) {
      ctx.addIssue({
        code: z.ZodIssueCode.too_big,
        type: 'array',
        maximum: max,
        inclusive: true,
        exact: false,
      });
    }
  });
  // A pipeline does not run its second stage when the first one reported an
  // issue: that is what keeps the elements untouched.
  return lengthFirst.pipe(z.array(element).min(min).max(max));
}
