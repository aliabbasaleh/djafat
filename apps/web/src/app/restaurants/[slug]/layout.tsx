import type { ReactNode } from 'react';

/**
 * FEAT-041 (SPEC-041-02 point 2): a restaurant's page and, from its menu, the dish's panel over it
 * (`@panel`, the intercepted `products/[productId]`). Opened directly, a dish's address is its own
 * page, and the panel slot is empty.
 */
export default function RestaurantLayout({
  children,
  panel,
}: {
  readonly children: ReactNode;
  readonly panel: ReactNode;
}) {
  return (
    <>
      {children}
      {panel}
    </>
  );
}
