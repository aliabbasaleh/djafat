'use client';

import { startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ErrorState } from '@djafat/ui';
import { DishPanel } from '@/components/menu/DishPanel';

/**
 * FEAT-041 review #7: a dish that cannot be read (network, server) keeps the menu on screen — the error
 * stays in the panel, with « Réessayer » and the panel's own cross — instead of the whole page's error.
 */
export default function DishPanelError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  return (
    <DishPanel title="Plat indisponible">
      <ErrorState
        action={
          <Button
            onClick={() =>
              startTransition(() => {
                // The dish is read on the server: read it again, then show it.
                router.refresh();
                reset();
              })
            }
          >
            Réessayer
          </Button>
        }
      />
    </DishPanel>
  );
}
