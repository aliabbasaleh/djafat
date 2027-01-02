import type { Metadata } from 'next';
import { InfoPage } from '@/components/site/InfoPage';
import { ContactWays } from './ContactWays';

export const metadata: Metadata = {
  title: 'Contact — DJAFAT',
  description: 'Appeler DJAFAT, écrire sur WhatsApp ou par e-mail.',
};

/**
 * « Contact » (FEAT-053, SPEC-053-01 R4): four small cards and nothing else, as asked — the way to
 * take, from what one needs, then the city. The only page with DJAFAT's numbers — saved in the admin's
 * « Paramètres » (FEAT-030), else the site's settings (FEAT-017). Opening hours and a street address
 * come from DJAFAT (docs/PLAN-DE-SUIVI.md, F-03).
 */
export default function ContactPage() {
  return (
    <InfoPage path="/contact" lede="Une personne de l’équipe vous répond.">
      <ContactWays />
    </InfoPage>
  );
}
