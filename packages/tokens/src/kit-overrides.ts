/**
 * FEAT-025 — SPEC-025-06 R8, pure part. A page class put on a kit component must not
 * re-declare, with the same specificity (one class name), a property that one of the
 * component's own single-class rules declares: the page would then look different depending
 * on the order Next.js gives the stylesheets, and that order moves with the imports
 * (2026-11-29: `/restaurants` lost its side margins in production). A page that must win
 * doubles its class (`.main.main`). Each Next.js application's `kit-overrides.spec.ts` reads its
 * own files and the kit's CSS and calls `findKitOverrides`, so turbo's per-package test cache
 * reruns the right check when a file changes.
 */

/** A single-class rule a kit component can apply: always, or only when the JSX passes `prop`. */
export interface KitClass {
  /** Class name; `tone-*` stands for every class with that prefix. */
  readonly name: string;
  readonly prop?: string;
}

/**
 * Kit component → its CSS module (under `packages/ui/src`) and the single-class rules it applies.
 * Rules of two classes (`.text.body`) are more specific than a page class and cannot clash with it.
 */
export const KIT_COMPONENT_CLASSES: Readonly<
  Record<string, { readonly file: string; readonly classes: readonly KitClass[] }>
> = {
  Container: { file: 'foundations/Foundations.module.css', classes: [{ name: 'container' }] },
  Stack: { file: 'foundations/Foundations.module.css', classes: [{ name: 'stack' }] },
  Inline: { file: 'foundations/Foundations.module.css', classes: [{ name: 'inline' }] },
  Grid: { file: 'foundations/Foundations.module.css', classes: [{ name: 'grid' }] },
  Text: {
    file: 'typography/Typography.module.css',
    classes: [
      { name: 'text' },
      { name: 'tone-*', prop: 'tone' },
      { name: 'weight-*', prop: 'weight' },
      { name: 'truncate', prop: 'truncate' },
      { name: 'clamp', prop: 'clampLines' },
    ],
  },
  Heading: {
    file: 'typography/Typography.module.css',
    classes: [{ name: 'heading' }, { name: 'size-*' }],
  },
  Skeleton: { file: 'feedback/Feedback.module.css', classes: [{ name: 'skeleton' }] },
};

const LOGICAL: Readonly<Record<string, string>> = {
  'inline-start': 'left',
  'inline-end': 'right',
  'block-start': 'top',
  'block-end': 'bottom',
};

/** The longhands a declaration sets (logical sides read left to right). */
export function longhands(property: string): string[] {
  const box = /^(padding|margin)(?:-(.+))?$/.exec(property);
  if (box) {
    const [, name, part] = box;
    const sides =
      part === undefined
        ? ['top', 'right', 'bottom', 'left']
        : part === 'inline'
          ? ['left', 'right']
          : part === 'block'
            ? ['top', 'bottom']
            : [LOGICAL[part] ?? part];
    return sides.map((side) => `${name}-${side}`);
  }
  if (property === 'gap') return ['row-gap', 'column-gap'];
  if (property === 'flex-flow') return ['flex-direction', 'flex-wrap'];
  if (property.startsWith('background')) return ['background'];
  if (property.includes('radius')) return ['border-radius'];
  return [property];
}

/** For each selector made of one class name (`.foo`), the longhands its rules declare, media queries included. */
export function singleClassRules(css: string): Map<string, Set<string>> {
  const rules = new Map<string, Set<string>>();
  for (const [, selectors = '', body = ''] of css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const properties = body
      .split(';')
      .flatMap((declaration) =>
        declaration.includes(':')
          ? longhands((declaration.split(':')[0] ?? '').trim().toLowerCase())
          : [],
      );
    for (const selector of selectors.split(',')) {
      const name = /^\.([A-Za-z_][\w-]*)$/.exec(selector.trim())?.[1];
      if (name === undefined) continue;
      const set = rules.get(name) ?? new Set<string>();
      for (const property of properties) set.add(property);
      rules.set(name, set);
    }
  }
  return rules;
}

/** The opening tag that starts at `from` (`<Text … >`), braces and quotes skipped. */
function openingTag(tsx: string, from: number): string {
  let depth = 0;
  let quote: string | undefined;
  for (let i = from + 1; i < tsx.length; i += 1) {
    const ch = tsx[i];
    if (quote !== undefined) {
      if (ch === quote) quote = undefined;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
    } else if (ch === '>' && depth === 0) {
      return tsx.slice(from, i + 1);
    }
  }
  return tsx.slice(from);
}

/**
 * Conflicts in one `.tsx` file, given its CSS modules (import name → CSS text) and a reader of
 * the kit's CSS (path under `packages/ui/src` → text). Each conflict reads
 * `<line> <Component> .class: property, …`.
 */
export function findKitOverrides(
  tsx: string,
  modules: ReadonlyMap<string, string>,
  kitCss: (file: string) => string,
): string[] {
  const found: string[] = [];
  const names = Object.keys(KIT_COMPONENT_CLASSES).join('|');
  for (const match of tsx.matchAll(new RegExp(`<(${names})\\b`, 'g'))) {
    const component = match[1] ?? '';
    const kit = KIT_COMPONENT_CLASSES[component];
    if (kit === undefined) continue;
    const tag = openingTag(tsx, match.index ?? 0);
    const className = /\sclassName=\{/.exec(tag);
    if (className === null) continue;
    const start = className.index + className[0].length;
    let end = start;
    for (let depth = 1; end < tag.length && depth > 0; end += 1) {
      if (tag[end] === '{') depth += 1;
      if (tag[end] === '}') depth -= 1;
    }
    const passes = (prop: string) => new RegExp(`\\s${prop}(?=[\\s=/>])`).test(tag);
    const kitProperties = new Set<string>();
    for (const [name, properties] of singleClassRules(kitCss(kit.file))) {
      const applies = kit.classes.some(
        (c) =>
          (c.prop === undefined || passes(c.prop)) &&
          (c.name.endsWith('-*') ? name.startsWith(c.name.slice(0, -1)) : name === c.name),
      );
      if (applies) for (const property of properties) kitProperties.add(property);
    }
    const line = tsx.slice(0, match.index).split('\n').length;
    for (const [, module = '', quoted, dotted] of tag
      .slice(start, end - 1)
      .matchAll(/(\w+)(?:\['([\w-]+)'\]|\.(\w+))/g)) {
      const css = modules.get(module);
      const name = quoted ?? dotted;
      if (css === undefined || name === undefined) continue;
      const clash = [...(singleClassRules(css).get(name) ?? [])].filter((property) =>
        kitProperties.has(property),
      );
      if (clash.length > 0) found.push(`${line} <${component}> .${name}: ${clash.join(', ')}`);
    }
  }
  return found;
}
