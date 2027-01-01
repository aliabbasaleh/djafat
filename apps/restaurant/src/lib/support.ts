import { supportLinks } from '@djafat/sdk';

/** FEAT-051 (SPEC-051-02 R1): DJAFAT's numbers, as the site's « Contact » page reads them. */
export const SUPPORT_NUMBERS = {
  order: process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'],
  call: process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'],
};

/** FEAT-052 (SPEC-052-01 R7): a category that is not in the list — DJAFAT adds it. */
export const CATEGORY_LINKS = supportLinks(
  SUPPORT_NUMBERS,
  'Bonjour DJAFAT, je ne trouve pas la catégorie de mes plats. Pouvez-vous ajouter : ',
);

export const SUPPORT_LINKS = supportLinks(
  SUPPORT_NUMBERS,
  'Bonjour DJAFAT, j’ai besoin d’aide pour mon restaurant.',
);
