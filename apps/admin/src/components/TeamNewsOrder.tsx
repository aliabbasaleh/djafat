'use client';

import { OrderPanel } from '@/components/OrderPanel';
import { useRestaurantNames } from '@/components/useRestaurantNames';

/** FEAT-051 (SPEC-051-09 R4): the order of a line of the bell, in its own panel, over any page. */
export function TeamNewsOrder({
  order,
  fullAdmin,
  onClose,
  onCancelled,
}: {
  readonly order: { readonly id: string; readonly code: string };
  readonly fullAdmin: boolean;
  readonly onClose: () => void;
  readonly onCancelled: () => void;
}) {
  const nameOf = useRestaurantNames(fullAdmin);
  return (
    <OrderPanel
      summary={order}
      restaurant={nameOf}
      canCancelOrders={fullAdmin}
      onClose={onClose}
      onCancelled={onCancelled}
    />
  );
}
