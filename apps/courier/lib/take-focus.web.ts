import type { Text, View } from 'react-native';

/**
 * The few DOM members used here: the courier app is typed for React Native, without the browser's
 * own types (as `keep-awake.web.ts` reaches the Wake Lock).
 */
interface FocusableElement {
  hasAttribute(name: string): boolean;
  setAttribute(name: string, value: string): void;
  focus(): void;
}

/**
 * FEAT-046 (SPEC-046-01 « UI », SPEC-046-02 « UI »): in the browser version, the element focused
 * by script — react-native-web has no `sendAccessibilityEvent` (calling it broke the page). A
 * title, which a keyboard does not reach, takes `tabindex="-1"` first; a control (a radio, a box)
 * keeps its own place in the order of the Tab key.
 */
export function takeFocus(node: View | Text | null): void {
  if (!node) return;
  const element = node as unknown as FocusableElement;
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
  element.focus();
}
