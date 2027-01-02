import { render } from '@testing-library/react';
import { CATEGORY_ICONS } from '@djafat/tokens/category-icons';
import * as lucide from 'lucide';
import { describe, expect, it } from 'vitest';
import * as kit from '../index.js';
import { CategoryIcon } from './CategoryIcon.js';

describe('CategoryIcon', () => {
  it('SPEC-052-01-SC02 — chaque icône copiée est identique à celle de Lucide 1.73.0', () => {
    const library = lucide as unknown as Record<string, unknown>;
    for (const { lucide: name, node } of Object.values(CATEGORY_ICONS)) {
      expect(node).toEqual(library[name]);
    }
  });

  it('SPEC-052-01-SC02 — les couverts pour une catégorie sans icône, ou d’un nom inconnu', () => {
    const drawing = (icon: string | null) =>
      render(<CategoryIcon icon={icon} />).container.querySelector('svg')?.innerHTML;
    expect(drawing('pizza')).not.toBe(drawing('utensils-crossed'));
    expect(drawing(null)).toBe(drawing('utensils-crossed'));
    expect(drawing('toString')).toBe(drawing('utensils-crossed'));
    const { container } = render(<CategoryIcon icon="pizza" />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('SPEC-052-01-SC02 — ces dessins ne voyagent pas avec le kit', () => {
    expect(kit).not.toHaveProperty('CategoryIcon');
  });
});
