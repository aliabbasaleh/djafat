import { SUPPORT_EMAIL, callNumbers, whatsappNumberText } from '@djafat/sdk';
import { Heading, Icon, Para, Stack, Topic, Topics, cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/signup';
import { SUPPORT_LINKS as LINKS, SUPPORT_NUMBERS as NUMBERS } from '@/lib/support';
import styles from './page.module.css';

const PHONES = callNumbers(NUMBERS);

const TEXTS = [
  { href: TERMS_PATH, label: 'Conditions d’utilisation' },
  { href: PRIVACY_PATH, label: 'Confidentialité' },
] as const;

/**
 * Support (FEAT-051, SPEC-051-02 R4, audit FE-22; FEAT-053, SPEC-053-02 R5): the way to take, from
 * what happens — an order that cannot be made, a question, a paper. Each button is named by its
 * number: this console is often open on a computer or a tablet, which cannot call. No ticket form:
 * the API has none (docs/33 §support). The restaurants' two texts open in another tab: this one
 * keeps ringing (R4).
 */
export default function SupportPage() {
  const reachable = LINKS.whatsapp !== null || PHONES.length > 0;
  return (
    <Stack gap="lg">
      <div className={cx(styles['intro'])}>
        <Heading level={1}>Support</Heading>
        <Para>Pour aller vite, donnez le nom du restaurant et le numéro de la commande.</Para>
      </div>
      {!reachable && (
        <Alert tone="info">
          Le numéro du support n’est pas encore réglé ici. Écrivez à DJAFAT par e-mail.
        </Alert>
      )}
      <Topics columns={3}>
        {PHONES.length > 0 && (
          <Topic
            icon="phone"
            level={2}
            title="Une commande en cours"
            actions={PHONES.map((phone, index) => (
              <Button
                key={phone.href}
                href={phone.href}
                size="lg"
                variant={index === 0 ? 'primary' : 'secondary'}
                aria-label={`Appeler DJAFAT au ${phone.text}`}
                leftIcon={<Icon name="phone" />}
              >
                {phone.text}
              </Button>
            ))}
          >
            <Para>
              Une commande acceptée ne se refuse plus ici. Appelez tout de suite : l’équipe peut
              l’annuler tant que le livreur ne l’a pas prise, et prévient le client.
            </Para>
          </Topic>
        )}
        {LINKS.whatsapp && (
          <Topic
            icon="message-circle"
            level={2}
            title="Une question"
            actions={
              <Button
                href={LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                size="lg"
                variant="secondary"
                aria-label={`Écrire à DJAFAT sur WhatsApp au ${whatsappNumberText(NUMBERS.order ?? '')} (nouvel onglet)`}
                leftIcon={<Icon name="message-circle" />}
              >
                {whatsappNumberText(NUMBERS.order ?? '')}
              </Button>
            }
          >
            <Para>
              Votre menu, un livreur, un versement, une catégorie qui manque : écrivez sur WhatsApp,
              avec une photo si elle aide.
            </Para>
          </Topic>
        )}
        <Topic
          icon="mail"
          level={2}
          title="Un document"
          actions={
            <Button
              href={`mailto:${SUPPORT_EMAIL}`}
              size="lg"
              variant="secondary"
              leftIcon={<Icon name="mail" />}
            >
              {SUPPORT_EMAIL}
            </Button>
          }
        >
          <Para>Un contrat, un reçu, une demande sur vos données : l’e-mail garde une trace.</Para>
        </Topic>
      </Topics>
      <nav aria-label="Textes de DJAFAT" className={cx(styles['texts'])}>
        {TEXTS.map((text) => (
          <a
            key={text.href}
            href={text.href}
            target="_blank"
            rel="noopener"
            aria-label={`${text.label} (nouvel onglet)`}
          >
            {text.label}
          </a>
        ))}
      </nav>
    </Stack>
  );
}
