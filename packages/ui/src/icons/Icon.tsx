import { createElement } from 'react';
import { cx } from '../utils/cx.js';
import { ICON_NODES, type IconName, type IconNode } from './icon-nodes.js';

export type { IconName } from './icon-nodes.js';

/** Every icon of the set, for the dev-only gallery (SPEC-025-05). */
export const ICON_NAMES = Object.keys(ICON_NODES) as readonly IconName[];

export interface IconProps {
  readonly name: IconName;
  /** 16, 20 (default) or 24 px. */
  readonly size?: 16 | 20 | 24;
  /** When given, the icon carries meaning: `role="img"` and this accessible name. Otherwise it is decorative. */
  readonly label?: string;
  /** Fills the shape with the text colour (a full star for a rating). */
  readonly filled?: boolean;
  readonly className?: string | undefined;
}

/**
 * One icon of the interface's single set (FEAT-025, SPEC-025-04): Lucide's
 * drawing, 1.75 px stroke, in the colour of the surrounding text. A plain SVG
 * with no state or hook, so it renders the same on the server and the client.
 */
export function Icon({ name, ...drawing }: IconProps) {
  return <IconSvg node={ICON_NODES[name]} {...drawing} />;
}

/** The drawing itself, shared with `CategoryIcon` (FEAT-052): one stroke, one way to be read. */
export function IconSvg({
  node,
  size = 20,
  label,
  filled = false,
  className,
}: Omit<IconProps, 'name'> & { readonly node: IconNode }) {
  const a11y = label
    ? { role: 'img', 'aria-label': label }
    : { 'aria-hidden': true, focusable: 'false' as const };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx(className)}
      {...a11y}
    >
      {node.map(([tag, attributes], index) => createElement(tag, { key: index, ...attributes }))}
    </svg>
  );
}
