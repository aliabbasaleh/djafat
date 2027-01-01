import { categoryIconNode } from '@djafat/tokens/category-icons';
import { IconSvg, type IconProps } from './Icon.js';

/**
 * FEAT-052 (SPEC-052-01 R2): the icon of a category, in the interface's own stroke; the crossed
 * cutlery for a section without one. Its own entry (`@djafat/ui/category-icon`), never in the kit's
 * index: the hundred drawings would travel with every page (docs/21, first loading).
 */
export function CategoryIcon({
  icon,
  ...drawing
}: Omit<IconProps, 'name'> & { readonly icon: string | null | undefined }) {
  const node = categoryIconNode(icon) ?? categoryIconNode('utensils-crossed');
  return node ? <IconSvg node={node} {...drawing} /> : null;
}
