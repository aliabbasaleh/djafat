import type { Metadata } from 'next';
import { Container, Heading, Stack, Text } from '@djafat/ui';

export const metadata: Metadata = {
  title: 'Confidentialité — DJAFAT',
};

const SECTIONS: ReadonlyArray<{ readonly title: string; readonly text: string }> = [
  {
    title: '1. Ce que DJAFAT garde',
    text: 'Votre nom, votre numéro de téléphone, votre adresse e-mail, vos adresses de livraison et leurs repères, vos commandes et leurs paiements (le moyen choisi, le numéro de transaction d’un paiement mobile money). Pour un livreur, sa position pendant ses courses ; pour un livreur ou un restaurant, les papiers envoyés à DJAFAT.',
  },
  {
    title: '2. Pourquoi',
    text: 'Pour préparer et livrer vos commandes, vérifier les paiements, vous aider quand vous écrivez au support, et protéger les comptes (codes de connexion, appareils reconnus).',
  },
  {
    title: '3. Qui les voit',
    text: 'Le restaurant voit ce qu’il prépare ; le livreur voit l’adresse, le repère et le numéro utiles à la livraison ; l’équipe de DJAFAT voit ce qu’il faut pour le service et le support. Les photos des papiers ne sont visibles que par l’équipe de DJAFAT et par leur propriétaire. DJAFAT ne vend pas vos données.',
  },
  {
    title: '4. Dans votre navigateur',
    text: 'Le site garde votre session, votre panier et vos préférences dans votre navigateur. Il n’utilise pas de traceur publicitaire.',
  },
  {
    title: '5. Vos droits',
    text: 'Vous pouvez demander à voir, corriger ou supprimer vos données en écrivant à DJAFAT (page « Contact »).',
  },
];

/**
 * FEAT-031 (SPEC-031-03 R3): « Confidentialité », linked from the footer. A
 * provisional text like « Conditions d'utilisation », to be completed by
 * DJAFAT before the service opens; it says only what the platform does today.
 */
export default function ConfidentialitePage() {
  return (
    <Container as="main" maxWidth={720}>
      <Stack gap="lg">
        <Heading level={1}>Confidentialité</Heading>
        <Text tone="secondary">
          Texte provisoire, à compléter par DJAFAT avant l’ouverture du service.
        </Text>
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <Stack gap="sm">
              <Heading level={2}>{section.title}</Heading>
              <Text>{section.text}</Text>
            </Stack>
          </section>
        ))}
      </Stack>
    </Container>
  );
}
