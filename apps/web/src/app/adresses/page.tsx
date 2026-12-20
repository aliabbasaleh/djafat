'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import {
  ADDRESS_MESSAGES,
  ApiClientError,
  addressGaps,
  addressGapsText,
  type Address,
} from '@djafat/sdk';
import {
  Badge,
  Container,
  Heading,
  Text,
  Stack,
  EmptyState,
  ErrorState,
  Icon,
  Skeleton,
  cx,
} from '@djafat/ui';
import { Button, Alert } from '@/components/ui-client';
import { AddressForm } from '@/components/addresses/AddressForm';
import { useLeaveGuard } from '@/components/addresses/useLeaveGuard';
import { ConfirmDialog, firstControlOfMain } from '@/components/cart/ConfirmDialog';
import { api } from '@/lib/api';
import { isAuthenticated, clearSession, getStoredUser } from '@/lib/auth-storage';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/** The address open in the form: a new one, or the one « Modifier » opened. */
type FormTarget = { readonly address: Address | null; readonly key: number };

/**
 * SPEC-044-03 R2 and SPEC-044-04 R4: the two questions. A non-breaking space keeps « ? » with its
 * last word when the title wraps on a phone.
 */
const LEAVE_TITLE = 'Abandonner les modifications\u00a0?';
const REMOVE_TITLE = 'Supprimer cette adresse\u00a0?';
const LEAVE_TEXT = 'Ce que vous avez tapé pour cette adresse ne sera pas enregistré.';
const RELOAD_FAILED = 'Impossible de mettre à jour la liste de vos adresses. Rechargez la page.';

/** SPEC-044-04 R4: « « Bureau » sera retirée de vos adresses. » */
function removeText(address: Address): string {
  return address.label
    ? `« ${address.label} » sera retirée de vos adresses.`
    : 'Cette adresse sera retirée de vos adresses.';
}

/**
 * `/adresses` — the customer's own address book (Bloc 8, docs/29 §web).
 * No map/geocoding picker here (out of scope, docs/29) — `quartier`/`street`/
 * `landmark`/`instructions` are typed out by hand, matching N'Djamena's
 * landmark-first addressing (docs/09 B.1).
 *
 * FEAT-044: the form follows the sign-in's rule for its messages
 * (SPEC-044-02); what is typed is not lost without a question (SPEC-044-03);
 * an address the courier cannot use is marked « À compléter », and deleting
 * asks first (SPEC-044-04).
 */
export default function AdressesPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [listError, setListError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [target, setTarget] = useState<FormTarget | null>(null);
  // The form shown now: a form replaced while its request was running no longer speaks for the page.
  const shownKey = useRef<number | null>(null);
  shownKey.current = target?.key ?? null;
  const [dirty, setDirty] = useState(false);
  const opener = useRef('add');
  // FEAT-044-Q27: once the form has closed, the button that opened it takes the focus back.
  const focusOpener = useRef(false);
  const nextKey = useRef(0);
  // SPEC-044-03: the gesture held back while the question is open.
  const [leave, setLeave] = useState<{ readonly run: () => void } | null>(null);
  // SPEC-044-04 R4: the address « Supprimer » asks about; its text stays while the window closes.
  const [removing, setRemoving] = useState<Address | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const removeMessage = useRef('');
  if (removing) removeMessage.current = removeText(removing);

  /** The list; `quiet` keeps the page (and an open form) on screen while it reloads. */
  const load = useCallback(
    async (quiet = false) => {
      if (!isAuthenticated()) {
        router.push('/compte?redirect=%2Fadresses' as Route);
        return;
      }
      if (!quiet) setState('loading');
      try {
        const list = await api.addresses.list();
        setAddresses(list);
        setState('ready');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          clearSession();
          router.push('/compte?redirect=%2Fadresses' as Route);
          return;
        }
        // SPEC-044-02 R10: a reload behind an open form never takes the form (and what is typed) away.
        if (quiet) setListError(RELOAD_FAILED);
        else setState('error');
      }
    },
    [router],
  );

  useEffect(() => {
    void load();
  }, [load]);

  /** Opens the form on `address` (null: a new one), returning later to the button `from`. */
  const openForm = useCallback((address: Address | null, from: string) => {
    opener.current = from;
    nextKey.current += 1;
    setDirty(false);
    setTarget({ address, key: nextKey.current });
  }, []);

  // FEAT-027 (SPEC-027-01 R4): « Ajouter une adresse » in the bar's « Livrer à » opens the form here.
  const addOnArrival = useRef(true);
  useEffect(() => {
    if (state !== 'ready' || !addOnArrival.current) return;
    addOnArrival.current = false;
    if (new URLSearchParams(window.location.search).get('ajout') === '1') openForm(null, 'add');
  }, [state, openForm]);

  function closeForm() {
    setTarget(null);
    setDirty(false);
    focusOpener.current = true;
  }

  // After the render without the form (and after a dialog has given its focus back).
  useEffect(() => {
    if (target !== null || !focusOpener.current) return;
    focusOpener.current = false;
    const button = document.querySelector<HTMLElement>(`main [data-opener="${opener.current}"]`);
    (button ?? firstControlOfMain())?.focus();
  }, [target]);

  /** SPEC-044-03 R3: with something typed, the gesture waits for « Abandonner ». */
  function askBeforeLeaving(run: () => void) {
    if (dirty) setLeave({ run });
    else run();
  }

  useLeaveGuard(dirty, (href) =>
    setLeave({
      run: () => {
        const url = new URL(href, window.location.origin);
        // The bar's « Ajouter une adresse » (`/adresses?ajout=1`) on this page: a new form, here.
        if (url.pathname === window.location.pathname && url.searchParams.get('ajout') === '1') {
          openForm(null, 'add');
          return;
        }
        setTarget(null);
        router.push(href as Route);
      },
    }),
  );

  function openEdit(address: Address) {
    if (target?.address?.id === address.id) return;
    askBeforeLeaving(() => openForm(address, `edit-${address.id}`));
  }

  function saved(key: number, notice: string | null) {
    // Saved by a form already replaced (« Abandonner » while it was saving): only the list follows.
    if (key === shownKey.current) {
      setListError(notice);
      closeForm();
    }
    void load(true);
  }

  async function confirmRemove() {
    if (!removing) return;
    const id = removing.id;
    setRemoveBusy(true);
    setListError(null);
    try {
      await api.addresses.remove(id);
      // SPEC-044-04 R5: the address open in the form is gone — the form closes, no question.
      if (target?.address?.id === id) {
        setTarget(null);
        setDirty(false);
      }
      // The card leaves with the window (same render): the window's focus then has nowhere to go
      // back to, and `returnFocus` takes it to the top of the page (SPEC-044-04 UI).
      setAddresses((list) => list.filter((a) => a.id !== id));
      setRemoving(null);
      await load(true);
    } catch (err) {
      setRemoving(null);
      const gone = err instanceof ApiClientError && err.code === 'NOT_FOUND';
      setListError(gone ? ADDRESS_MESSAGES.gone : 'Suppression impossible.');
      if (gone) void load(true);
    } finally {
      setRemoveBusy(false);
    }
  }

  async function setDefault(id: string) {
    setBusyId(id);
    setListError(null);
    try {
      await api.addresses.setDefault(id);
      await load(true);
    } catch (err) {
      const gone = err instanceof ApiClientError && err.code === 'NOT_FOUND';
      setListError(gone ? ADDRESS_MESSAGES.gone : 'Opération impossible.');
    } finally {
      setBusyId(null);
    }
  }

  if (state === 'loading') {
    return (
      <Container
        as="main"
        maxWidth={640}
        className={cx(styles['main'])}
        aria-busy="true"
        aria-label="Chargement de vos adresses"
      >
        <Skeleton width={200} height={28} />
        <Skeleton height={100} radius="12px" className={cx(styles['skeletonRow'])} />
        <Skeleton height={100} radius="12px" className={cx(styles['skeletonRow'])} />
      </Container>
    );
  }

  if (state === 'error') {
    return (
      <Container as="main" maxWidth={640} className={cx(styles['main'])}>
        <ErrorState
          title="Impossible de charger vos adresses"
          action={<Button onClick={() => void load()}>Réessayer</Button>}
        />
      </Container>
    );
  }

  const formOpen = target !== null;
  return (
    <Container as="main" maxWidth={640} className={cx(styles['main'])}>
      <Stack gap="lg">
        <div className={cx(styles['header'])}>
          <Heading level={1}>Mes adresses</Heading>
          {!formOpen && (
            <Button data-opener="add" onClick={() => openForm(null, 'add')}>
              Ajouter une adresse
            </Button>
          )}
        </div>

        {listError && <Alert tone="danger">{listError}</Alert>}

        {target && (
          <AddressForm
            key={target.key}
            address={target.address}
            accountPhone={getStoredUser()?.phone}
            onDirtyChange={(isDirty) => {
              if (target.key === shownKey.current) setDirty(isDirty);
            }}
            onCancel={() => askBeforeLeaving(closeForm)}
            onSaved={(notice) => saved(target.key, notice)}
            onGone={() => void load(true)}
            onVoiceNoteRemoved={() => void load(true)}
          />
        )}

        {addresses.length === 0 && !formOpen ? (
          <EmptyState
            icon={<Icon name="map-pin" size={24} />}
            title="Aucune adresse enregistrée"
            message="Ajoutez une adresse de livraison pour pouvoir passer commande."
            action={
              <Button data-opener="add" onClick={() => openForm(null, 'add')}>
                Ajouter une adresse
              </Button>
            }
          />
        ) : (
          <ul className={cx(styles['list'])}>
            {addresses.map((address) => {
              const isBusy = busyId === address.id;
              const name = address.label ?? 'Sans nom';
              const details = [address.quartier, address.street, address.cityName]
                .filter(Boolean)
                .join(', ');
              // SPEC-044-04 R1 (SPEC-044-01 R4, R5): what the courier would lack.
              const gaps = addressGapsText(addressGaps(address));
              return (
                <li key={address.id} className={cx(styles['item'])}>
                  <div className={cx(styles['itemHeader'])}>
                    <Text weight="bold">{name}</Text>
                    {(address.isDefault || gaps) && (
                      <div className={cx(styles['marks'])}>
                        {address.isDefault && <Badge tone="success">Par défaut</Badge>}
                        {gaps && <Badge tone="warning">À compléter</Badge>}
                      </div>
                    )}
                  </div>
                  <Text size="small" tone="secondary">
                    {details || 'Aucun détail de rue renseigné'}
                  </Text>
                  {gaps && <Text size="small">{gaps}</Text>}
                  {address.deliveryHint && (
                    <Text size="small">
                      <span className={cx(styles['withIcon'])}>
                        <Icon name="map-pin" size={16} />
                        {address.deliveryHint}
                      </span>
                    </Text>
                  )}
                  {address.landmark && (
                    <Text size="small" tone="secondary">
                      Repère : {address.landmark}
                    </Text>
                  )}
                  {(address.learnedPoint || address.hasVoiceNote) && (
                    <div className={cx(styles['badges'])}>
                      {address.learnedPoint && (
                        <Badge tone="success">
                          Point confirmé par {address.learnedPoint.count} livraison
                          {address.learnedPoint.count > 1 ? 's' : ''}
                        </Badge>
                      )}
                      {address.hasVoiceNote && (
                        <Badge>
                          <span className={cx(styles['withIcon'])}>
                            <Icon name="mic" size={16} />
                            Note vocale
                          </span>
                        </Badge>
                      )}
                    </div>
                  )}
                  {/* SPEC-044-04 R6: « Définir par défaut » on its own line when the three do not fit. */}
                  <div className={cx(styles['itemActions'])}>
                    {!address.isDefault && (
                      <Button
                        variant="secondary"
                        className={cx(styles['wideAction'])}
                        aria-label={`Définir par défaut « ${name} »`}
                        loading={isBusy}
                        onClick={() => void setDefault(address.id)}
                      >
                        Définir par défaut
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      data-opener={`edit-${address.id}`}
                      aria-label={`Modifier « ${name} »`}
                      onClick={() => openEdit(address)}
                      disabled={isBusy}
                    >
                      Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      aria-label={`Supprimer « ${name} »`}
                      disabled={isBusy}
                      onClick={() => setRemoving(address)}
                    >
                      Supprimer
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Stack>

      <ConfirmDialog
        open={leave !== null}
        title={LEAVE_TITLE}
        message={LEAVE_TEXT}
        cancelLabel="Continuer la saisie"
        confirmLabel="Abandonner"
        onClose={() => setLeave(null)}
        onConfirm={() => {
          const run = leave?.run;
          setLeave(null);
          setDirty(false);
          run?.();
        }}
      />
      <ConfirmDialog
        open={removing !== null}
        title={REMOVE_TITLE}
        message={removeMessage.current}
        cancelLabel="Annuler"
        confirmLabel="Supprimer"
        busy={removeBusy}
        onClose={() => setRemoving(null)}
        onConfirm={() => void confirmRemove()}
        returnFocus={firstControlOfMain}
      />
    </Container>
  );
}
