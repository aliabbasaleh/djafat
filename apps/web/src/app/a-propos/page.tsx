import type { Metadata } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { Container, Heading, Stack, Text } from '@djafat/ui';

export const metadata: Metadata = {
  title: 'À propos — DJAFAT',
};

/**
 * FEAT-031 (SPEC-031-03 R3): « À propos », linked from the footer — what
 * DJAFAT is, and the two ways to work with it that the footer no longer lists.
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
        <section>
          <Stack gap="sm">
            <Heading level={2}>Travailler avec DJAFAT</Heading>
            <Text>
              Livreur : <Link href="/compte?inscription=livreur">devenir livreur</Link>. Restaurant
              : <Link href="/compte?inscription=restaurant">inscrire mon restaurant</Link>.
            </Text>
          </Stack>
        </section>
      </Stack>
    </Container>
  );
}
