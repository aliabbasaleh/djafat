import { supportLinks, type SupportNumbers } from '@djafat/sdk';

/**
 * FEAT-051 (SPEC-051-02 R1): DJAFAT's numbers in this build. Screens read `useContacts`, where the
 * contacts saved by the admin come first (FEAT-030, SPEC-030-04 R3).
 */
export const SUPPORT_NUMBERS = {
  order: process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'],
  call: process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'],
};

/** FEAT-052 (SPEC-052-01 R7): a category that is not in the list — DJAFAT adds it. */
export const categoryLinks = (numbers: SupportNumbers) =>
  supportLinks(
    numbers,
    'Bonjour DJAFAT, je ne trouve pas la catégorie de mes plats. Pouvez-vous ajouter : ',
  );

export const restaurantLinks = (numbers: SupportNumbers) =>
  supportLinks(numbers, 'Bonjour DJAFAT, j’ai besoin d’aide pour mon restaurant.');
