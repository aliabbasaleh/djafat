import { Container, EmptyState, Icon } from '@djafat/ui';
import { Button } from '@/components/ui-client';

/**
 * What `notFound()` renders for an unknown or non-public restaurant or dish (docs/20 §3, §52 IDOR: a
 * suspended or draft restaurant reads exactly like an unknown one). FEAT-051: its own file, so that
 * the other unknown addresses no longer speak of a restaurant.
 */
export default function RestaurantNotFound() {
  return (
    <Container as="main">
      <EmptyState
        icon={<Icon name="utensils" size={24} />}
        title="Page introuvable"
        message="Ce restaurant ou ce plat n’existe pas, ou n’est plus disponible."
        action={<Button href="/restaurants">Voir les restaurants</Button>}
      />
    </Container>
  );
}
