import type { Metadata } from 'next';
import { Container, Heading, Stack, Text } from '@djafat/ui';
import { whatsappHelpHref } from '@/lib/account';
import { SUPPORT_NUMBERS, callHref, spacedPhone } from '@/lib/support-contact';

export const metadata: Metadata = {
  title: 'Contact — DJAFAT',
};

// FEAT-042: the numbers are read in one place, shared with an order's help.
const ORDER_NUMBER = SUPPORT_NUMBERS.order;
const CALL_NUMBER = SUPPORT_NUMBERS.call;
const spaced = spacedPhone;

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
                <a href={callHref(CALL_NUMBER) ?? undefined}>{spaced(CALL_NUMBER)}</a>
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
