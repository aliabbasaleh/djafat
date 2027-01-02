'use client';

import { useEffect, useState } from 'react';
import { OTHER_NEIGHBOURHOOD, type RestaurantField, type RestaurantFieldValues } from '@djafat/sdk';
import { Icon, cx } from '@djafat/ui';
import { Checkbox, Input, Select } from '@/components/ui-client';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/signup';
import styles from './Signup.module.css';

export type Neighbourhoods = ReadonlyArray<{ readonly id: string; readonly name: string }>;

/**
 * The neighbourhoods of N'Djamena, read once when « Votre restaurant » first opens; null while they
 * load, empty when they could not be read — « Autre » works all the same (SPEC-048-01 R3).
 */
export function useNeighbourhoods(
  open: boolean,
  read: () => Promise<{ readonly neighbourhoods: Neighbourhoods }>,
): Neighbourhoods | null {
  const [list, setList] = useState<Neighbourhoods | null>(null);
  useEffect(() => {
    if (!open || list !== null) return undefined;
    let cancelled = false;
    read().then(
      (res) => {
        if (!cancelled) setList(res.neighbourhoods);
      },
      () => {
        if (!cancelled) setList([]);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [open, list, read]);
  return list;
}

/**
 * FEAT-048 (SPEC-048-01 R3, SPEC-048-02 R3): « Votre restaurant » — its name, its neighbourhood
 * (« Autre » opens « Nom du quartier ») and the terms. The same fields for a new account and for
 * an account that already exists; they came from the site (FEAT-022), which no longer has them.
 */
export function RestaurantDetailsFields({
  values,
  neighbourhoods,
  message,
  onChange,
  onLeave,
}: {
  readonly values: RestaurantFieldValues;
  readonly neighbourhoods: Neighbourhoods | null;
  readonly message: (field: RestaurantField) => string | undefined;
  readonly onChange: (field: RestaurantField, patch: Partial<RestaurantFieldValues>) => void;
  /** SPEC-029-02 R2: leaving a field checks it. */
  readonly onLeave: (field: RestaurantField) => void;
}) {
  const terms = message('acceptTerms');
  return (
    <>
      <Input
        label="Nom du restaurant"
        placeholder="Chez Fatimé"
        maxLength={80}
        value={values.restaurantName}
        onChange={(e) => onChange('restaurantName', { restaurantName: e.target.value })}
        onBlur={() => onLeave('restaurantName')}
        data-field="restaurantName"
        error={message('restaurantName')}
        required
      />
      <Select
        label="Quartier (N'Djamena)"
        value={values.neighbourhood}
        onChange={(e) => onChange('neighbourhood', { neighbourhood: e.target.value })}
        onBlur={() => onLeave('neighbourhood')}
        data-field="neighbourhood"
        error={message('neighbourhood')}
        required
      >
        <option value="">{neighbourhoods ? '— Choisir —' : 'Chargement…'}</option>
        {(neighbourhoods ?? []).map((n) => (
          <option key={n.id} value={n.id}>
            {n.name}
          </option>
        ))}
        <option value={OTHER_NEIGHBOURHOOD}>Autre</option>
      </Select>
      {values.neighbourhood === OTHER_NEIGHBOURHOOD && (
        <Input
          label="Nom du quartier"
          maxLength={60}
          value={values.neighbourhoodOther}
          onChange={(e) => onChange('neighbourhoodOther', { neighbourhoodOther: e.target.value })}
          onBlur={() => onLeave('neighbourhoodOther')}
          data-field="neighbourhoodOther"
          error={message('neighbourhoodOther')}
          required
        />
      )}
      <div className={cx(styles['terms'])}>
        <Checkbox
          label="J’accepte les conditions d’utilisation"
          checked={values.acceptTerms}
          onChange={(e) => onChange('acceptTerms', { acceptTerms: e.target.checked })}
          data-field="acceptTerms"
          {...(terms ? { 'aria-invalid': true, 'aria-describedby': TERMS_ERROR_ID } : {})}
        />
        {/* FEAT-053 (SPEC-053-02 R3): the restaurants' own texts, in another tab: this form stays. */}
        <p className={cx(styles['texts'])}>
          <a className={cx(styles['link'])} href={TERMS_PATH} target="_blank" rel="noopener">
            Lire les conditions d’utilisation
          </a>
          <a className={cx(styles['link'])} href={PRIVACY_PATH} target="_blank" rel="noopener">
            Confidentialité
          </a>
        </p>
        {terms && (
          <p id={TERMS_ERROR_ID} role="alert" className={cx(styles['fieldError'])}>
            <Icon name="circle-alert" size={16} />
            <span>{terms}</span>
          </p>
        )}
      </div>
    </>
  );
}

const TERMS_ERROR_ID = 'signup-terms-error';
