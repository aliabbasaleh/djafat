import type { PrismaClient } from '@prisma/client';
import { placeNameKey, type CategoryGroup, type CategoryIconKey } from '@djafat/core';

/**
 * FEAT-052 (SPEC-052-01 R1): the first list of categories; DJAFAT adds to it and corrects it in the
 * admin console. No alcohol and no pork in it (FEAT-052-Q06). In the order of the pickers.
 */
export const REFERENCE_CATEGORY_TYPES: ReadonlyArray<
  readonly [key: string, label: string, group: CategoryGroup, icon: CategoryIconKey]
> = [
  ['plats_tchadiens', 'Plats tchadiens', 'plats', 'chef-hat'],
  ['boules_sauces', 'Boules et sauces', 'plats', 'cooking-pot'],
  ['grillades', 'Grillades', 'plats', 'flame'],
  ['brochettes', 'Brochettes', 'plats', 'flame-kindling'],
  ['poulet', 'Poulet', 'plats', 'drumstick'],
  ['viandes', 'Viandes', 'plats', 'beef'],
  ['mouton_chevre', 'Mouton et chèvre', 'plats', 'bone'],
  ['viandes_sechees', 'Viandes séchées (kilichi)', 'plats', 'sun'],
  ['poissons', 'Poissons', 'plats', 'fish'],
  ['poissons_fumes', 'Poissons fumés et séchés', 'plats', 'fish-symbol'],
  ['fruits_de_mer', 'Fruits de mer', 'plats', 'shrimp'],
  ['riz_pates', 'Riz et pâtes', 'plats', 'wheat'],
  ['couscous', 'Couscous', 'plats', 'hand-platter'],
  ['haricots', 'Haricots', 'plats', 'bean'],
  ['plantain', 'Banane plantain', 'plats', 'banana'],
  ['frites', 'Frites et accompagnements', 'plats', 'shopping-bag'],
  ['burgers', 'Burgers', 'plats', 'hamburger'],
  ['pizzas', 'Pizzas', 'plats', 'pizza'],
  ['sandwichs', 'Sandwichs', 'plats', 'sandwich'],
  ['tacos', 'Chawarmas et tacos', 'plats', 'cone'],
  ['cuisine_orientale', 'Cuisine orientale', 'plats', 'tree-palm'],
  ['salades', 'Salades', 'plats', 'salad'],
  ['soupes', 'Soupes', 'plats', 'soup'],
  ['legumes', 'Légumes', 'plats', 'carrot'],
  ['vegetarien', 'Végétarien', 'plats', 'leafy-green'],
  ['oeufs', 'Œufs et omelettes', 'plats', 'egg'],
  ['entrees', 'Entrées', 'plats', 'utensils'],
  ['snacks', 'Snacks', 'plats', 'popcorn'],
  ['petit_dejeuner', 'Petit-déjeuner', 'douceurs', 'egg-fried'],
  ['bouillies', 'Bouillies', 'douceurs', 'sunrise'],
  ['pains', 'Pains et viennoiseries', 'douceurs', 'croissant'],
  ['beignets', 'Beignets', 'douceurs', 'donut'],
  ['crepes', 'Crêpes et gaufres', 'douceurs', 'layers'],
  ['gateaux', 'Gâteaux', 'douceurs', 'cake-slice'],
  ['patisseries', 'Pâtisseries', 'douceurs', 'cupcake'],
  ['desserts', 'Desserts', 'douceurs', 'dessert'],
  ['glaces', 'Glaces', 'douceurs', 'ice-cream-cone'],
  ['biscuits', 'Biscuits', 'douceurs', 'cookie'],
  ['confiseries', 'Confiseries', 'douceurs', 'candy'],
  ['fruits', 'Fruits', 'douceurs', 'apple'],
  ['dattes', 'Dattes et fruits secs', 'douceurs', 'grape'],
  ['arachides', 'Arachides et noix', 'douceurs', 'nut'],
  ['boissons', 'Boissons', 'boissons', 'cup-soda'],
  ['gazeuses', 'Boissons gazeuses', 'boissons', 'bubbles'],
  ['boissons_locales', 'Boissons locales', 'boissons', 'flower-2'],
  ['jus', 'Jus de fruits', 'boissons', 'citrus'],
  ['smoothies', 'Smoothies et milkshakes', 'boissons', 'cherry'],
  ['eau', 'Eau', 'boissons', 'glass-water'],
  ['cafe_the', 'Café et thé', 'boissons', 'coffee'],
  ['lait', 'Lait et yaourts', 'boissons', 'milk'],
  ['plats_du_jour', 'Plats du jour', 'autres', 'utensils-crossed'],
  ['specialites', 'Spécialités de la maison', 'autres', 'star'],
  ['menus', 'Menus complets', 'autres', 'package'],
  ['enfants', 'Menus enfants', 'autres', 'baby'],
  ['a_partager', 'Plats à partager', 'autres', 'users'],
  ['plateaux', 'Plateaux et buffets', 'autres', 'concierge-bell'],
  ['anniversaires', 'Anniversaires', 'autres', 'cake'],
  ['ramadan', 'Ramadan', 'autres', 'moon-star'],
  ['promotions', 'Promotions', 'autres', 'badge-percent'],
  ['epicerie', 'Épicerie', 'autres', 'shopping-basket'],
];

/**
 * Creates what is missing and nothing else: a category an admin renamed, hid or added stays as it is.
 * Then a section a restaurant had named exactly like a category joins it (« Pizzas »), one per
 * restaurant — any other name stays the restaurant's own.
 */
export async function seedCategoryTypes(prisma: PrismaClient): Promise<void> {
  for (const [index, [key, label, group, icon]] of REFERENCE_CATEGORY_TYPES.entries()) {
    await prisma.$executeRaw`
      INSERT INTO category_types (key, label, label_key, group_key, icon, sort_order, from_reference_data)
      VALUES (${key}, ${label}, ${placeNameKey(label)}, ${group}, ${icon}, ${(index + 1) * 10}, true)
      ON CONFLICT DO NOTHING`;
  }
  await prisma.$executeRaw`
    UPDATE menu_categories mc SET kind = named.key
    FROM (
      SELECT DISTINCT ON (c.restaurant_id, t.key) c.id, t.key
      FROM menu_categories c
      JOIN category_types t ON lower(t.label) = lower(trim(c.name))
      WHERE c.kind IS NULL AND NOT EXISTS (
        SELECT 1 FROM menu_categories o WHERE o.restaurant_id = c.restaurant_id AND o.kind = t.key
      )
      ORDER BY c.restaurant_id, t.key, c.sort_order, c.created_at
    ) named
    WHERE mc.id = named.id`;
}
