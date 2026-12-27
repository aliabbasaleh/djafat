import { describe, expect, it, vi } from 'vitest';
import { takeFocus } from './take-focus.web';

// FEAT-046 — docs/features/FEAT-046-livreur-fin-du-plan (SPEC-046-01 « UI », SPEC-046-02 « UI »:
// the focus moved to a step's title, or to the choice to correct, in the browser version).

/** A DOM element as react-native-web draws it: a title has no tabindex, a radio has `0`. */
function element(tabindex: string | null) {
  const attributes = new Map<string, string>();
  if (tabindex !== null) attributes.set('tabindex', tabindex);
  return {
    attributes,
    hasAttribute: (name: string) => attributes.has(name),
    setAttribute: (name: string, value: string) => {
      attributes.set(name, value);
    },
    focus: vi.fn(),
  };
}

describe('SPEC-046-01 « UI » — the focus moved, in a browser', () => {
  it('a step’s title, which the Tab key does not reach, takes the focus by script', () => {
    const title = element(null);

    takeFocus(title as never);

    expect(title.attributes.get('tabindex')).toBe('-1');
    expect(title.focus).toHaveBeenCalledTimes(1);
  });

  it('a radio or a box takes the focus and keeps its place in the order of the Tab key', () => {
    const radio = element('0');

    takeFocus(radio as never);

    expect(radio.attributes.get('tabindex')).toBe('0');
    expect(radio.focus).toHaveBeenCalledTimes(1);
  });

  it('nothing on screen yet: nothing happens', () => {
    expect(() => takeFocus(null)).not.toThrow();
  });
});
