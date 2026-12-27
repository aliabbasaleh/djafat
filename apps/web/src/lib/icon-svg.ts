import { ICON_NODES, type IconName } from '@djafat/tokens/icons';

/**
 * FEAT-042 (SPEC-042-01 point 5): one of the kit's drawings as SVG text, for what is not React —
 * the map's markers (Leaflet `divIcon`). The same attributes as the kit's `Icon`; decorative.
 */
export function iconSvg(name: IconName, size: number): string {
  const shapes = ICON_NODES[name]
    .map(([tag, attrs]) => {
      const written = Object.entries(attrs)
        .map(([key, value]) => `${key}="${value}"`)
        .join(' ');
      return `<${tag} ${written}/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${shapes}</svg>`;
}
