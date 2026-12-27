import * as lucide from 'lucide';
import { describe, expect, it } from 'vitest';
import { ICON_NODES, LUCIDE_NAMES, type IconName } from './icon-nodes.js';

describe('icon nodes', () => {
  it('SPEC-025-04-SC08 — chaque icône copiée est identique à celle de Lucide 1.73.0', () => {
    const library = lucide as unknown as Record<string, unknown>;
    for (const [name, lucideName] of Object.entries(LUCIDE_NAMES)) {
      expect(ICON_NODES[name as IconName]).toEqual(library[lucideName]);
    }
    expect(Object.keys(LUCIDE_NAMES).sort()).toEqual(Object.keys(ICON_NODES).sort());
  });

  it('SPEC-042-04-SC04 — la toque, le réseau coupé, le micro et le carré sont ceux de Lucide', () => {
    const library = lucide as unknown as Record<string, unknown>;
    const added = { 'chef-hat': 'ChefHat', 'wifi-off': 'WifiOff', mic: 'Mic', square: 'Square' };
    for (const [name, lucideName] of Object.entries(added)) {
      expect(LUCIDE_NAMES[name as IconName]).toBe(lucideName);
      expect(ICON_NODES[name as IconName]).toEqual(library[lucideName]);
    }
  });
});
