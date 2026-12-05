import { createElement, type ComponentType } from 'react';
import { Circle, Line, Path, Rect, Svg } from 'react-native-svg';
import { ICON_NODES, type IconName } from '@djafat/tokens/icons';

const SHAPES: Readonly<Record<string, ComponentType<Record<string, string>>>> = {
  circle: Circle as unknown as ComponentType<Record<string, string>>,
  line: Line as unknown as ComponentType<Record<string, string>>,
  path: Path as unknown as ComponentType<Record<string, string>>,
  rect: Rect as unknown as ComponentType<Record<string, string>>,
};

/**
 * One icon of the interface's single set (FEAT-026, SPEC-026-04): Lucide's drawing from
 * `@djafat/tokens/icons`, the same as the web's, 1.75 px stroke, in `color`. Decorative: the
 * words beside it say what it means, so screen readers skip it.
 */
export function Icon({
  name,
  color,
  size = 24,
}: {
  name: IconName;
  color: string;
  size?: 16 | 20 | 24;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      {ICON_NODES[name].map(([tag, attributes], index) => {
        const shape = SHAPES[tag];
        return shape ? createElement(shape, { ...attributes, key: String(index) }) : null;
      })}
    </Svg>
  );
}
