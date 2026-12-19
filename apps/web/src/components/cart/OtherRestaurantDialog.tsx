'use client';

import { AdaptiveDialog, Text } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import styles from './Cart.module.css';

/**
 * FEAT-041 (SPEC-041-02 point 5, SPEC-041-02-SC09, SC10): the cart holds another restaurant's
 * dishes. « Garder mon panier » first (the choice without risk); « Vider et ajouter » replaces it.
 */
export function OtherRestaurantDialog({
  open,
  cartRestaurantName,
  restaurantName,
  busy,
  onKeep,
  onReplace,
}: {
  readonly open: boolean;
  readonly cartRestaurantName: string | null;
  readonly restaurantName: string;
  readonly busy: boolean;
  readonly onKeep: () => void;
  readonly onReplace: () => void;
}) {
  const from = cartRestaurantName ? `de ${cartRestaurantName}` : 'd’un autre restaurant';
  return (
    <AdaptiveDialog
      open={open}
      onClose={onKeep}
      title="Commencer un nouveau panier ?"
      footer={
        <div className={styles['dialogActions']}>
          <Button variant="secondary" onClick={onKeep} disabled={busy}>
            Garder mon panier
          </Button>
          <Button onClick={onReplace} loading={busy}>
            Vider et ajouter
          </Button>
        </div>
      }
    >
      <Text>
        Votre panier contient des plats {from}. Le vider et commencer chez {restaurantName} ?
      </Text>
    </AdaptiveDialog>
  );
}
