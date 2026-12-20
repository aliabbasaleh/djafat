'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PageLink as Link } from '@djafat/ui';
import { usePathname } from 'next/navigation';
import type { Address } from '@djafat/sdk';
import { Popover, VisuallyHidden, cx } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { api } from '@/lib/api';
import styles from './SiteHeader.module.css';

/**
 * SPEC-027-01 R4 (v2): the default address's neighbourhood, else its name; without an address, null
 * — the bar then says « Livrer chez vous ».
 */
export function placeOf(addresses: readonly Address[] | null): string | null {
  const chosen = addresses?.find((a) => a.isDefault) ?? addresses?.[0];
  return chosen?.quartier?.trim() || chosen?.label?.trim() || null;
}

/** « Maison · Moursal ». */
export function addressLine(address: Address): string {
  const parts = [address.label, address.quartier].filter((part): part is string =>
    Boolean(part?.trim()),
  );
  return parts.join(' · ') || address.street?.trim() || 'Adresse sans nom';
}

/** VIS03: under the address, its landmark or its street (« Près du marché »), if it says more. */
export function addressDetail(address: Address): string | null {
  const detail = [address.landmarkName, address.landmark, address.street]
    .map((part) => part?.trim())
    .find((part): part is string => Boolean(part));
  return detail && detail !== addressLine(address) ? detail : null;
}

/**
 * FEAT-027 (SPEC-027-01 R4): « Livrer à » and where. A visitor, or addresses that cannot be read:
 * « Livrer chez vous », without a panel. A signed-in customer: the panel of their addresses —
 * choosing one makes it the default (existing route), closes the panel and updates the place.
 */
export function AddressChip({ authed }: { readonly authed: boolean }) {
  const pathname = usePathname();
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const previousPath = useRef(pathname);

  const load = useCallback(async () => {
    try {
      setAddresses(await api.addresses.list());
    } catch {
      setAddresses(null);
    }
  }, []);

  useEffect(() => {
    if (!authed) {
      setAddresses(null);
      setOpen(false);
      return;
    }
    void load();
  }, [authed, load]);

  // The addresses change on « Mes adresses »: read them again when leaving it.
  useEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;
    if (authed && previous !== pathname && previous.startsWith('/adresses')) void load();
  }, [authed, pathname, load]);

  const close = useCallback(() => {
    setOpen(false);
    setFailed(false);
  }, []);

  // FEAT-028 (SPEC-028-01 R2, FEAT-028-Q02): « Changer » on the checkout opens this same panel.
  useEffect(() => {
    if (!authed || addresses === null) return;
    const openPanel = () => setOpen(true);
    window.addEventListener('djafat:open-address-panel', openPanel);
    return () => window.removeEventListener('djafat:open-address-panel', openPanel);
  }, [authed, addresses]);

  async function choose(address: Address) {
    if (address.isDefault) {
      close();
      return;
    }
    setBusyId(address.id);
    setFailed(false);
    try {
      await api.addresses.setDefault(address.id);
      setAddresses((list) => list?.map((a) => ({ ...a, isDefault: a.id === address.id })) ?? null);
      close();
      // FEAT-028: the checkout follows the new default address.
      window.dispatchEvent(new Event('djafat:addresses-changed'));
    } catch {
      setFailed(true);
    } finally {
      setBusyId(null);
    }
  }

  const withPanel = authed && addresses !== null;
  const place = placeOf(withPanel ? addresses : null);
  const content = (
    <>
      <span className={styles['whereLabel']}>{place ? 'Livrer à' : 'Livrer'}</span>{' '}
      <span className={styles['wherePlace']}>
        <span className={styles['wherePlaceText']}>{place ?? 'chez vous'}</span>
        {withPanel && <Icon name="chevron-down" size={16} />}
      </span>
    </>
  );

  if (!withPanel) {
    return (
      <div className={styles['whereWrap']}>
        <span className={styles['where']}>{content}</span>
      </div>
    );
  }

  return (
    <div className={styles['whereWrap']}>
      <Popover
        open={open}
        onClose={close}
        label="Livrer à"
        className={cx(styles['panel'])}
        trigger={
          <button
            type="button"
            className={styles['where']}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => (open ? close() : setOpen(true))}
          >
            {content}
          </button>
        }
      >
        <h2 className={styles['panelTitle']}>Livrer à</h2>
        {addresses.map((address) => (
          <button
            key={address.id}
            type="button"
            className={styles['panelRow']}
            disabled={busyId !== null}
            onClick={() => void choose(address)}
          >
            <span
              className={cx(styles['radio'], address.isDefault && styles['radioOn'])}
              aria-hidden="true"
            />
            <span className={styles['panelMeta']}>
              <strong>{addressLine(address)}</strong>
              {address.isDefault && <VisuallyHidden>, adresse choisie</VisuallyHidden>}
              {addressDetail(address) && <small>{addressDetail(address)}</small>}
            </span>
          </button>
        ))}
        {failed && (
          <p className={styles['panelError']} role="alert">
            Impossible de changer d’adresse
          </p>
        )}
        <Link href="/adresses?ajout=1" className={styles['panelRow']} onClick={close}>
          <span className={styles['panelIcon']} aria-hidden="true">
            <Icon name="plus" size={20} />
          </span>
          <span className={styles['panelMeta']}>
            <strong>Ajouter une adresse</strong>
          </span>
        </Link>
        <Link href="/adresses" className={styles['panelLink']} onClick={close}>
          Gérer mes adresses
        </Link>
      </Popover>
    </div>
  );
}
