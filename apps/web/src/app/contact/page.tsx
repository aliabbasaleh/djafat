import type { Metadata } from 'next';
import { SUPPORT_EMAIL, callNumbers } from '@djafat/sdk';
import { Icon, Para, Topic, Topics } from '@djafat/ui';
import { InfoPage } from '@/components/site/InfoPage';
import { Button } from '@/components/ui-client';
import { whatsappHelpHref } from '@/lib/account';
import { SUPPORT_NUMBERS, spacedPhone } from '@/lib/support-contact';

export const metadata: Metadata = {
  title: 'Contact — DJAFAT',
  description: 'Appeler DJAFAT, écrire sur WhatsApp ou par e-mail.',
};

/**
 * « Contact » (FEAT-053, SPEC-053-01 R4): four small cards and nothing else, as asked — the way to
 * take, from what one needs, then the city. The only page with DJAFAT's numbers — the site's settings
 * (FEAT-017); one that is not set shows nothing. Opening hours and a street address come from DJAFAT
 * (docs/PLAN-DE-SUIVI.md, F-03).
 */
export default function ContactPage() {
  const whatsapp = whatsappHelpHref(SUPPORT_NUMBERS.order);
  const phones = callNumbers(SUPPORT_NUMBERS);
  return (
    <InfoPage path="/contact" lede="Une personne de l’équipe vous répond.">
      <Topics>
        {phones.length > 0 && (
          <Topic
            icon="phone"
            level={2}
            title="Une commande en cours"
            id="telephone"
            actions={phones.map((phone, index) => (
              <Button
                key={phone.href}
                href={phone.href}
                variant={index === 0 ? 'primary' : 'secondary'}
                size="lg"
                leftIcon={<Icon name="phone" />}
              >
                {phone.text}
              </Button>
            ))}
          >
            <Para>Appelez, c’est le plus rapide.</Para>
          </Topic>
        )}
        {whatsapp && (
          <Topic
            icon="message-circle"
            level={2}
            title="Une question, une réclamation"
            id="whatsapp"
            actions={
              <Button
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                size="lg"
                leftIcon={<Icon name="message-circle" />}
              >
                {spacedPhone(SUPPORT_NUMBERS.order)}
              </Button>
            }
          >
            <Para>Écrivez sur WhatsApp, avec une photo.</Para>
          </Topic>
        )}
        <Topic
          icon="mail"
          level={2}
          title="Un document, vos données"
          id="email"
          actions={
            <Button
              href={`mailto:${SUPPORT_EMAIL}`}
              variant="secondary"
              size="lg"
              leftIcon={<Icon name="mail" />}
            >
              {SUPPORT_EMAIL}
            </Button>
          }
        >
          <Para>Un e-mail garde une trace.</Para>
        </Topic>
        <Topic icon="map-pin" level={2} title="N’Djamena, Tchad" />
      </Topics>
    </InfoPage>
  );
}
