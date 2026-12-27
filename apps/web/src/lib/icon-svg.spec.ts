// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ICON_NODES } from '@djafat/tokens/icons';
import { Icon } from '@djafat/ui';
import { iconSvg } from './icon-svg';

/** An SVG text parsed, for comparing two drawings by their attributes and shapes. */
function svgOf(markup: string): SVGSVGElement {
  const holder = document.createElement('div');
  holder.innerHTML = markup;
  const svg = holder.querySelector('svg');
  if (!svg) throw new Error('no svg');
  return svg;
}
/** Its attributes; an empty `class` (the kit's `className` left unset) is not part of a drawing. */
const attributes = (element: Element) =>
  Object.fromEntries(
    [...element.attributes].filter((a) => a.value !== '').map((a) => [a.name, a.value]),
  );

/** FEAT-042 (SPEC-042-01-SC07): the map's markers are the kit's drawings, as SVG text for Leaflet. */

describe('icon-svg — une icône du kit en texte SVG (FEAT-042)', () => {
  it('SPEC-042-01-SC07 — le restaurant et la maison sont des dessins, sans émoji', () => {
    for (const name of ['store', 'house'] as const) {
      const svg = iconSvg(name, 22);
      expect(svg.startsWith('<svg ')).toBe(true);
      expect(svg).toContain('width="22"');
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).toContain('stroke="currentColor"');
      expect(svg.match(/<(path|rect|circle|line|polyline|polygon|ellipse) /g)?.length).toBe(
        ICON_NODES[name].length,
      );
      expect(svg).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('SPEC-042-01-SC07 — le même dessin que l’icône du kit : attributs et formes (revue n° 7)', () => {
    for (const name of ['store', 'house', 'square'] as const) {
      const ours = svgOf(iconSvg(name, 20));
      const kit = svgOf(renderToStaticMarkup(createElement(Icon, { name, size: 20 })));
      expect(attributes(ours)).toEqual(attributes(kit));
      expect(ours.innerHTML).toBe(kit.innerHTML);
    }
  });
});
