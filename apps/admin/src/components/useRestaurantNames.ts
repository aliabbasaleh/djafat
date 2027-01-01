'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { restaurantNames } from '@/lib/paging';

/** The name of a restaurant from its id, for an order opened from any page: « … » while it is read. */
export function useRestaurantNames(fullAdmin: boolean): (restaurantId: string) => string {
  const [names, setNames] = useState<ReadonlyMap<string, string> | null>(null);
  useEffect(() => {
    void restaurantNames(fullAdmin, {
      admin: (page) => api.admin.restaurants.list({ page, limit: 50 }),
      catalogue: (page) => api.catalog.listRestaurants({ page, limit: 50 }),
    }).then(
      (all) => setNames(new Map(all.map((restaurant) => [restaurant.id, restaurant.name]))),
      () => setNames(new Map()),
    );
  }, [fullAdmin]);
  return useCallback(
    (restaurantId) => (names ? (names.get(restaurantId) ?? 'Restaurant inconnu') : '…'),
    [names],
  );
}
