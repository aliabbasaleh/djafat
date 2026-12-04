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
});
