import { AccessibilityInfo, type Text, type View } from 'react-native';

/**
 * FEAT-046 (SPEC-046-01 « UI », SPEC-046-02 « UI »; WCAG 2.4.3): the screen reader's focus moved
 * to a title or a control — a step's title when the step opens, the first choice of a group to
 * correct. On a phone, TalkBack's focus; the browser version is `take-focus.web.ts`.
 */
export function takeFocus(node: View | Text | null): void {
  if (node) AccessibilityInfo.sendAccessibilityEvent(node, 'focus');
}
