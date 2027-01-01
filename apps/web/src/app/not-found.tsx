import { Container, EmptyState, Icon } from '@djafat/ui';
import { Button } from '@/components/ui-client';

/**
 * Global 404 (docs/03 §3.7): any address the site does not have. An unknown restaurant or dish has
 * its own words (`restaurants/[slug]/not-found.tsx`, FEAT-051).
 */
export default function NotFound() {
  return (
    <Container as="main">
      <EmptyState
        icon={<Icon name="search" size={24} />}
        title="Page introuvable"
        message="Cette adresse n’existe pas sur DJAFAT. Vérifiez-la, ou repartez de l’accueil."
        action={<Button href="/">Retour à l’accueil</Button>}
      />
    </Container>
  );
}
