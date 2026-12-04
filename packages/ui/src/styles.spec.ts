import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tokens } from '@djafat/tokens';

/** Reads a CSS module of this package. */
const css = (path: string) => readFileSync(join(process.cwd(), 'src', path), 'utf8');

/** The declarations of the first rule whose selector is exactly `selector`. */
function rule(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No rule « ${selector} »`);
  return source.slice(start, source.indexOf('}', start));
}

const button = css('buttons/Button.module.css');
const navigation = css('navigation/Navigation.module.css');
const catalog = css('catalog/Catalog.module.css');
const form = css('form/Form.module.css');

/** Every CSS module of the kit, as paths under `src/`. */
function cssModules(dir = join(process.cwd(), 'src')): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return cssModules(path);
    return name.endsWith('.css') ? [relative(join(process.cwd(), 'src'), path)] : [];
  });
}

describe('FEAT-025 — styles of the kit', () => {
  it('SPEC-025-01-SC03 — bouton principal : fond orange (survol, appui), texte bleu marine', () => {
    expect(rule(button, '.variant-primary')).toMatch(
      /background:\s*var\(--djafat-color-brand-primary\);/,
    );
    expect(rule(button, '.variant-primary')).toMatch(
      /color:\s*var\(--djafat-color-brand-on-primary\);/,
    );
    expect(rule(button, '.variant-primary:not([disabled]):not(.loading):hover')).toMatch(
      /background:\s*var\(--djafat-color-brand-primary-hover\);/,
    );
    expect(rule(button, '.variant-primary:not([disabled]):not(.loading):active')).toMatch(
      /background:\s*var\(--djafat-color-brand-primary-strong\);/,
    );
    expect(tokens.color.brand.onPrimary).toBe('#051C3C');
  });

  it('SPEC-025-01-SC04 — bouton secondaire : fond blanc, texte bleu marine, bordure border.strong, bleu marine au survol', () => {
    const secondary = rule(button, '.variant-secondary');
    expect(secondary).toMatch(/background:\s*var\(--djafat-color-bg-surface\);/);
    expect(secondary).toMatch(/color:\s*var\(--djafat-color-text-primary\);/);
    expect(secondary).toMatch(/border-color:\s*var\(--djafat-color-border-strong\);/);
    expect(rule(button, '.variant-secondary:not([disabled]):not(.loading):hover')).toMatch(
      /border-color:\s*var\(--djafat-color-text-primary\);/,
    );
  });

  it('SPEC-025-01 R5 — contour de focus bleu marine de 3 px, décalé de 2 px', () => {
    for (const selector of ['.button:focus-visible', '.iconButton:focus-visible']) {
      expect(rule(button, selector)).toMatch(
        /outline:\s*3px solid var\(--djafat-color-focus-ring\);/,
      );
      expect(rule(button, selector)).toMatch(/outline-offset:\s*2px;/);
    }
    // The tab list scrolls sideways and would clip an outline drawn outside: tabs keep it inside.
    expect(rule(navigation, '.tab:focus-visible')).toMatch(
      /outline:\s*3px solid var\(--djafat-color-focus-ring\);/,
    );
    expect(rule(navigation, '.tab:focus-visible')).toMatch(/outline-offset:\s*-3px;/);
    expect(tokens.color.focusRing).toBe('#051C3C');
  });

  it("SPEC-025-04-SC05 — l'onglet actif de la barre du bas est bleu marine et en gras, avec un repère orange", () => {
    expect(rule(navigation, '.mobileNavItem')).toMatch(
      /color:\s*var\(--djafat-color-text-muted\);/,
    );
    expect(rule(navigation, '.mobileNavItem.active')).toMatch(
      /color:\s*var\(--djafat-color-text-primary\);/,
    );
    expect(rule(navigation, '.mobileNavItem.active')).toMatch(
      /font-weight:\s*var\(--djafat-type-weight-bold\);/,
    );
    expect(rule(navigation, '.mobileNavItem.active::before')).toMatch(
      /background:\s*var\(--djafat-color-brand-primary\);/,
    );
  });

  it('SPEC-025-01-SC11 — bouton danger : texte blanc (text.inverse) sur state.danger', () => {
    expect(rule(button, '.variant-danger')).toMatch(
      /background:\s*var\(--djafat-color-state-danger\);/,
    );
    expect(rule(button, '.variant-danger')).toMatch(/color:\s*var\(--djafat-color-text-inverse\);/);
    expect(tokens.color.text.inverse).toBe('#FFFFFF');
  });

  it('SPEC-025-01-SC12 — une puce choisie prend text.brand, avec du blanc dessus', () => {
    const selected = rule(catalog, '.chip.selected');
    expect(selected).toMatch(/background:\s*var\(--djafat-color-text-brand\);/);
    expect(selected).toMatch(/border-color:\s*var\(--djafat-color-text-brand\);/);
    expect(selected).toMatch(/color:\s*var\(--djafat-color-text-inverse\);/);
  });

  it('SPEC-025-03-SC07 — les boutons et les champs du kit prennent la police de la page', () => {
    // `--djafat-type-family` names « Plus Jakarta Sans », a family next/font never registers
    // under that name: a control using it falls back to the system font.
    const named = cssModules().filter((path) =>
      /font-family:\s*var\(--djafat-type-family\)/.test(css(path)),
    );
    expect(named).toEqual([]);
    expect(rule(button, '.button')).toMatch(/font-family:\s*inherit;/);
    expect(rule(form, '.searchField')).toMatch(/font-family:\s*inherit;/);
  });

  it('SPEC-025-02 R6 — le pied de page du site passe sur fond blanc', () => {
    expect(rule(navigation, '.footer')).toMatch(/background:\s*var\(--djafat-color-bg-surface\);/);
  });
});
