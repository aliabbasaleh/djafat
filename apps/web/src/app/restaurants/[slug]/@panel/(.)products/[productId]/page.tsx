import { ApiClientError } from '@djafat/sdk';
import { Text } from '@djafat/ui';
import { DishDetail } from '@/components/menu/DishDetail';
import { DishPanel } from '@/components/menu/DishPanel';
import { api } from '@/lib/api';

export const dynamic = 'force-dynamic';

interface RouteParams {
  readonly slug: string;
  readonly productId: string;
}

/**
 * FEAT-041 (SPEC-041-02 point 2, SPEC-041-02-SC05): a dish touched on the menu opens over it, at the
 * dish's address (Next.js intercepted route). A dish that no longer exists, or not at this
 * restaurant: « Ce plat n'existe plus. » (SPEC-041-02 « Erreurs »).
 */
export default async function DishPanelPage({ params }: { params: Promise<RouteParams> }) {
  const { slug, productId } = await params;
  let restaurant: Awaited<ReturnType<typeof api.catalog.getRestaurant>>;
  let product: Awaited<ReturnType<typeof api.catalog.getProduct>>;
  try {
    [restaurant, product] = await Promise.all([
      api.catalog.getRestaurant(slug),
      api.catalog.getProduct(productId),
    ]);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) return <Gone />;
    throw err;
  }
  if (product.restaurantId !== restaurant.id) return <Gone />;

  return (
    <DishPanel title={product.name}>
      <DishDetail
        product={product}
        restaurant={restaurant}
        imageSizes="(max-width: 600px) 100vw, 560px"
      />
    </DishPanel>
  );
}

function Gone() {
  return (
    <DishPanel title="Plat introuvable">
      <Text>Ce plat n’existe plus.</Text>
    </DishPanel>
  );
}
