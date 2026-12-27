import type { Metadata } from 'next';
import { Container, Heading, Stack, Text } from '@djafat/ui';

export const metadata: Metadata = {
  title: 'À propos — DJAFAT',
};

/**
 * FEAT-031 (SPEC-031-03 R3): « À propos », linked from the footer — what
 * DJAFAT is. FEAT-045 (SPEC-045-01 R1): no longer the ways to work with it —
 * the site speaks to customers; couriers and restaurants sign up from their
 * own app and console.
 */
export default function AProposPage() {
  return (
    <Container as="main" maxWidth={720}>
      <Stack gap="lg">
        <Heading level={1}>À propos</Heading>
        <Text>
          DJAFAT livre les repas des restaurants de N’Djamena. Vous choisissez vos plats, vous payez
          en espèces à la livraison ou par mobile money, et vous suivez votre commande jusqu’à votre
          porte.
        </Text>
      </Stack>
    </Container>
  );
}
