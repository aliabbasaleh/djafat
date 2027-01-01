import { Fragment } from 'react';
import { SUPPORT_EMAIL, callNumbers, supportLinks, whatsappNumberText } from '@djafat/sdk';
import { Heading, Icon, Stack, Text, cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import styles from './page.module.css';

/** FEAT-051 (SPEC-051-02 R1): DJAFAT's numbers, as the site's « Contact » page reads them. */
const NUMBERS = {
  order: process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'],
  call: process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'],
};
const LINKS = supportLinks(NUMBERS, 'Bonjour DJAFAT, j’ai besoin d’aide pour mon restaurant.');
const PHONES = callNumbers(NUMBERS);

/**
 * Support (FEAT-051, SPEC-051-02 R4, audit FE-22): how a restaurant reaches DJAFAT — WhatsApp, the
 * phone and the e-mail. The numbers are also in writing: this console is often open on a computer or
 * a tablet, which cannot call. No ticket form: the API has none (docs/33 §support).
 */
export default function SupportPage() {
  const reachable = LINKS.whatsapp !== null || LINKS.call !== null;
  return (
    <Stack gap="lg">
      <Heading level={1}>Support</Heading>
      <Text>
        Une question sur une commande, un livreur, votre menu ou vos paiements ? Écrivez ou appelez
        DJAFAT. Donnez le numéro de la commande si c’est à propos d’une commande.
      </Text>
      {reachable ? (
        <div className={cx(styles['actions'])}>
          {LINKS.whatsapp && (
            <Button
              href={LINKS.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              size="lg"
              aria-label="Écrire à DJAFAT sur WhatsApp (nouvel onglet)"
              leftIcon={<Icon name="message-circle" />}
            >
              WhatsApp
            </Button>
          )}
          {LINKS.call && (
            <Button
              href={LINKS.call}
              size="lg"
              variant="secondary"
              aria-label="Appeler DJAFAT"
              leftIcon={<Icon name="phone" />}
            >
              Appeler
            </Button>
          )}
        </div>
      ) : (
        <Alert tone="info">
          Le numéro du support n’est pas encore réglé ici. Écrivez à DJAFAT par e-mail.
        </Alert>
      )}
      <ul className={cx(styles['details'])} aria-label="Coordonnées de DJAFAT">
        {LINKS.whatsapp && (
          <li>
            WhatsApp&nbsp;: <strong>{whatsappNumberText(NUMBERS.order ?? '')}</strong>
          </li>
        )}
        {PHONES.length > 0 && (
          <li>
            Téléphone&nbsp;:{' '}
            {PHONES.map((phone, index) => (
              <Fragment key={phone.href}>
                {index > 0 && ' ou '}
                <strong>{phone.text}</strong>
              </Fragment>
            ))}
          </li>
        )}
        <li>
          E-mail&nbsp;: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </li>
      </ul>
      <section aria-labelledby="commande-acceptee">
        <Heading level={2} id="commande-acceptee">
          Un problème avec une commande déjà acceptée
        </Heading>
        <Text tone="secondary">
          Une fois acceptée, une commande ne peut plus être refusée dans la console. Appelez DJAFAT
          tout de suite&nbsp;: l’équipe peut l’annuler tant que le livreur ne l’a pas prise, et le
          client est prévenu.
        </Text>
      </section>
    </Stack>
  );
}
