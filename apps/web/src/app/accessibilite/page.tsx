import type { Metadata } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { Container, Heading, Stack, Text } from '@djafat/ui';

export const metadata: Metadata = {
  title: 'Accessibilité — DJAFAT',
};

/**
 * FEAT-031 (SPEC-031-03 R3): « Accessibilité », linked from the footer — what
 * the site does for everyone today, and where to tell DJAFAT about a problem.
 */
export default function AccessibilitePage() {
  return (
    <Container as="main" maxWidth={720}>
      <Stack gap="lg">
        <Heading level={1}>Accessibilité</Heading>
        <Text>
          DJAFAT veut que chacun puisse commander, livrer ou gérer son restaurant, avec un vieux
          téléphone comme avec un lecteur d’écran. Le site suit les règles WCAG 2.1, niveau AA.
        </Text>
        <section>
          <Stack gap="sm">
            <Heading level={2}>Ce que le site fait</Heading>
            <Text>
              Tout se fait au clavier, dans l’ordre de l’écran. Chaque champ, bouton et image utile
              a un nom lu par un lecteur d’écran ; les erreurs sont dites sous leur champ, avec une
              icône et du texte. Les couleurs gardent un contraste suffisant, le texte s’agrandit
              sans que la page déborde, et les animations s’arrêtent quand le téléphone demande
              moins de mouvement.
            </Text>
          </Stack>
        </section>
        <section>
          <Stack gap="sm">
            <Heading level={2}>Un problème ?</Heading>
            <Text>
              Si une page vous bloque, dites-le à DJAFAT : <Link href="/contact">Contact</Link>.
            </Text>
          </Stack>
        </section>
      </Stack>
    </Container>
  );
}
