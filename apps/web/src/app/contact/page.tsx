import type { Metadata } from 'next';
import { Container, Heading, Stack, Text } from '@djafat/ui';
import { whatsappHelpHref } from '@/lib/account';

export const metadata: Metadata = {
  title: 'Contact — DJAFAT',
};

const ORDER_NUMBER = process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] ?? '';
const CALL_NUMBER = process.env['NEXT_PUBLIC_DJAFAT_CALL_NUMBER'] || ORDER_NUMBER;

/** « +23566868973 » → « +235 66 86 89 73 », the way it is read aloud. */
function spaced(number: string): string {
  const chad = /^\+235(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(number.replace(/\s/g, ''));
  return chad ? `+235 ${chad.slice(1).join(' ')}` : number;
}

/**
 * FEAT-031 (SPEC-031-03 R3): « Contact », linked from the footer — DJAFAT's
 * WhatsApp and phone, the site's settings (FEAT-017); the admin « Paramètres »
 * will give them once the server reads them (FEAT-030).
 */
export default function ContactPage() {
  const whatsapp = whatsappHelpHref(ORDER_NUMBER);
  return (
    <Container as="main" maxWidth={720}>
      <Stack gap="lg">
        <Heading level={1}>Contact</Heading>
        <Text>Une question sur une commande, un paiement ou votre compte ? Écrivez-nous.</Text>
        {whatsapp && (
          <section>
            <Stack gap="sm">
              <Heading level={2}>WhatsApp</Heading>
              <Text>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                  {spaced(ORDER_NUMBER)}
                </a>
              </Text>
            </Stack>
          </section>
        )}
        {CALL_NUMBER && (
          <section>
            <Stack gap="sm">
              <Heading level={2}>Téléphone</Heading>
              <Text>
                <a href={`tel:${CALL_NUMBER.replace(/\s/g, '')}`}>{spaced(CALL_NUMBER)}</a>
              </Text>
            </Stack>
          </section>
        )}
        <section>
          <Stack gap="sm">
            <Heading level={2}>Adresse</Heading>
            <Text>N’Djamena, Tchad.</Text>
          </Stack>
        </section>
      </Stack>
    </Container>
  );
}
