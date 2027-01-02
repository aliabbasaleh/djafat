'use client';

import { callNumbers } from '@djafat/sdk';
import { Icon, Para, Topic, Topics } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { whatsappHelpHref } from '@/lib/account';
import { spacedPhone } from '@/lib/support-contact';
import { useContacts } from '@/lib/use-contacts';

/**
 * The four cards of « Contact » (FEAT-053, SPEC-053-01 R4), with the contacts the admin saved
 * (FEAT-030, SPEC-030-04 R4); a number that is not set shows nothing.
 */
export function ContactWays() {
  const contacts = useContacts();
  const whatsapp = whatsappHelpHref(contacts.order);
  const phones = callNumbers(contacts);
  return (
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
              {spacedPhone(contacts.order)}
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
            href={`mailto:${contacts.email}`}
            variant="secondary"
            size="lg"
            leftIcon={<Icon name="mail" />}
          >
            {contacts.email}
          </Button>
        }
      >
        <Para>Un e-mail garde une trace.</Para>
      </Topic>
      <Topic icon="map-pin" level={2} title="N’Djamena, Tchad" />
    </Topics>
  );
}
