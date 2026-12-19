'use client';

import { useContext, useMemo, useState } from 'react';
import type { ProductDetail, ProductOptionGroup } from '@djafat/sdk';
import { Text, cx } from '@djafat/ui';
import { Button, Radio, Checkbox } from '@/components/ui-client';
import { useCartAdd } from '@/components/cart/useCartAdd';
import { DishPanelContext } from '@/components/menu/DishPanelContext';
import type { GuestCartRestaurant } from '@/lib/guest-cart';
import { formatMoneyDelta } from '@/lib/format';
import styles from './ProductOptionsForm.module.css';

const MAX_QUANTITY = 99;

function optionLabel(name: string, priceDelta: Parameters<typeof formatMoneyDelta>[0]): string {
  return `${name} — ${formatMoneyDelta(priceDelta)}`;
}

/**
 * Client-side option/quantity selection + "Ajouter au panier" (docs/22 §4-§6,
 * §17.5). Client-side checks here are UX only — the server re-validates
 * every group/option/quantity rule from scratch and is the only source of
 * truth for whether the add actually succeeds.
 *
 * FEAT-027 (SPEC-027-04 R1, R2): a visitor adds to the browser's cart, a signed-in customer to the
 * account's. FEAT-041 (SPEC-041-02 points 3 to 5): the add goes through the page's cart
 * (`useCartAdd`) and stays where it is — the dish's panel closes, the dish's page stays — with
 * « Ajouté au panier · Annuler », and the question « Commencer un nouveau panier ? » when the cart
 * holds another restaurant's dishes. A closed restaurant greys « Ajouter » (SPEC-041-01 point 5).
 */
export function ProductOptionsForm({
  product,
  restaurant,
  closedReason = null,
}: {
  readonly product: ProductDetail;
  readonly restaurant: GuestCartRestaurant;
  /** « Restaurant fermé »: « Ajouter au panier » greyed, with this reason. */
  readonly closedReason?: string | null;
}) {
  const panel = useContext(DishPanelContext);
  const cartAdd = useCartAdd();

  const [selections, setSelections] = useState<Record<string, readonly string[]>>({});
  const [quantity, setQuantity] = useState(1);

  function selectSingle(group: ProductOptionGroup, optionId: string) {
    setSelections((prev) => ({ ...prev, [group.id]: [optionId] }));
  }

  function toggleMultiple(group: ProductOptionGroup, optionId: string, checked: boolean) {
    setSelections((prev) => {
      const current = prev[group.id] ?? [];
      if (checked) {
        if (current.length >= group.maxSelections) return prev;
        return { ...prev, [group.id]: [...current, optionId] };
      }
      return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
    });
  }

  const missingRequired = useMemo(
    () =>
      product.optionGroups.some(
        (group) => group.isRequired && (selections[group.id]?.length ?? 0) < group.minSelections,
      ),
    [product.optionGroups, selections],
  );

  const selectedOptionIds = useMemo(() => Object.values(selections).flat(), [selections]);

  /** SPEC-041-02 point 3: adds, then the panel closes (or the dish's page stays). */
  function submit() {
    const chosen = product.optionGroups
      .flatMap((group) => group.options)
      .filter((option) => selectedOptionIds.includes(option.id));
    const unitMinor = chosen.reduce(
      (sum, option) => sum + BigInt(option.priceDelta.minor),
      BigInt(product.price.minor),
    );
    void cartAdd.add(
      {
        restaurant,
        productId: product.id,
        name: product.name,
        optionIds: chosen.map((option) => option.id),
        optionNames: chosen.map((option) => option.name),
        quantity,
        unitPriceMinor: unitMinor.toString(),
      },
      { onAdded: () => panel?.close() },
    );
  }

  if (!product.isAvailable) {
    return (
      <Button disabled fullWidth title="Ce produit est indisponible pour le moment">
        Ajouter au panier
      </Button>
    );
  }

  return (
    <div className={cx(styles['form'])}>
      {product.optionGroups.map((group) => (
        <fieldset key={group.id} className={cx(styles['group'])}>
          <legend className={cx(styles['groupLegend'])}>
            {group.name}
            <span className={cx(styles['groupHint'])}>
              {group.isRequired ? ' · Obligatoire' : ' · Facultatif'}
              {group.selectionType === 'multiple' && ` · jusqu'à ${group.maxSelections} choix`}
            </span>
          </legend>
          <div className={cx(styles['optionList'])}>
            {group.options.map((option) => {
              const checked = (selections[group.id] ?? []).includes(option.id);
              return group.selectionType === 'single' ? (
                <Radio
                  key={option.id}
                  name={group.id}
                  label={optionLabel(option.name, option.priceDelta)}
                  checked={checked}
                  disabled={!option.isAvailable}
                  onChange={() => selectSingle(group, option.id)}
                />
              ) : (
                <Checkbox
                  key={option.id}
                  name={group.id}
                  label={optionLabel(option.name, option.priceDelta)}
                  checked={checked}
                  disabled={!option.isAvailable}
                  onChange={(e) => toggleMultiple(group, option.id, e.target.checked)}
                />
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className={cx(styles['quantityRow'])}>
        <Text weight="medium">Quantité</Text>
        <div className={cx(styles['stepper'])}>
          <Button
            variant="secondary"
            size="sm"
            aria-label="Diminuer la quantité"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            −
          </Button>
          <span className={cx(styles['quantityValue'])} aria-live="polite">
            {quantity}
          </span>
          <Button
            variant="secondary"
            size="sm"
            aria-label="Augmenter la quantité"
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
          >
            +
          </Button>
        </div>
      </div>

      <Button
        fullWidth
        loading={cartAdd.busy}
        disabled={missingRequired || closedReason !== null}
        title={closedReason ?? undefined}
        onClick={submit}
      >
        Ajouter au panier
      </Button>
      {cartAdd.dialog}
    </div>
  );
}
