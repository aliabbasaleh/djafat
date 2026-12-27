'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import {
  ApiClientError,
  type AdminRestaurantSummary,
  type AdminUserSummary,
  type Paginated,
} from '@djafat/sdk';
import { Stack, cx } from '@djafat/ui';
import { Button, Input, Modal } from '@/components/ui-client';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import {
  SEARCH_DELAY_MS,
  SEARCH_LIMIT,
  SEARCH_MIN_LENGTH,
  SEARCH_TEXTS,
  nextIndex,
  resultsNote,
  searchOptions,
  searchStatus,
  searchTerm,
  type GroupState,
  type RestaurantFound,
  type SearchOption,
  type UserFound,
} from '@/lib/search';
import styles from './SearchDialog.module.css';

const NOTHING: GroupState = { status: 'ok', items: [], total: 0 };
const LOADING: GroupState = { status: 'loading' };
const FAILED: GroupState = { status: 'error' };

const userFound = (u: AdminUserSummary): UserFound => ({
  kind: 'user',
  id: u.id,
  fullName: u.fullName,
  phone: u.phone,
  status: u.status,
});
const restaurantFound = (r: AdminRestaurantSummary): RestaurantFound => ({
  kind: 'restaurant',
  id: r.id,
  name: r.name,
  status: r.status,
});

function groupOf<T>(
  answer: PromiseSettledResult<Paginated<T>>,
  found: (item: T) => UserFound | RestaurantFound,
): GroupState {
  return answer.status === 'fulfilled'
    ? { status: 'ok', items: answer.value.items.map(found), total: answer.value.total }
    : FAILED;
}

const expired = (answer: PromiseSettledResult<unknown>) =>
  answer.status === 'rejected' &&
  answer.reason instanceof ApiClientError &&
  answer.reason.status === 401;

/**
 * « Rechercher » (FEAT-047, SPEC-047-05, R-23): a user by name or phone, a
 * restaurant by name, from any page — Ctrl K or the « Rechercher » button
 * (the layout opens it, administrators only). A combobox over one listbox with
 * two named groups; 250 ms after the last key, both groups read together, an
 * older answer ignored; Échap closes and gives the focus back. Closed, it
 * forgets everything (R8). Orders wait for B-21 (no search by order code).
 */
export function SearchDialog({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const router = useRouter();
  const listId = useId();
  const field = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  /** Each search gets a ticket; an answer whose ticket is not the last one is ignored (R4). */
  const ticket = useRef(0);
  const [typed, setTyped] = useState('');
  const [users, setUsers] = useState<GroupState>(NOTHING);
  const [restaurants, setRestaurants] = useState<GroupState>(NOTHING);
  const [active, setActive] = useState(-1);
  /** « Réessayer » (R5): the same text, read again. */
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  // Open: the cursor in « Nom ou téléphone » (SC01) — after the window's own focus on « Fermer ».
  // Closed: nothing kept, and an answer still on its way is ignored (R8).
  useEffect(() => {
    if (open) {
      field.current?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }
    ticket.current += 1;
    setTyped('');
    setUsers(NOTHING);
    setRestaurants(NOTHING);
    setActive(-1);
  }, [open]);

  const term = searchTerm(typed);

  // R4: 250 ms after the last key, from 2 characters; both groups together.
  useEffect(() => {
    if (!open) return undefined;
    const mine = ++ticket.current;
    setActive(-1);
    if (term.length < SEARCH_MIN_LENGTH) {
      setUsers(NOTHING);
      setRestaurants(NOTHING);
      return undefined;
    }
    setUsers(LOADING);
    setRestaurants(LOADING);
    const timer = setTimeout(() => {
      void Promise.allSettled([
        api.admin.users.search({ search: term, page: 1, limit: SEARCH_LIMIT }),
        api.admin.restaurants.list({ search: term, page: 1, limit: SEARCH_LIMIT }),
      ]).then(([userAnswer, restaurantAnswer]) => {
        if (mine !== ticket.current) return;
        // R5: a session over — the sign-in, as everywhere in the console.
        if (expired(userAnswer) || expired(restaurantAnswer)) {
          clearSession();
          close.current();
          router.replace('/login');
          return;
        }
        const nextUsers = groupOf(userAnswer, userFound);
        const nextRestaurants = groupOf(restaurantAnswer, restaurantFound);
        setUsers(nextUsers);
        setRestaurants(nextRestaurants);
        // R6: the first result is active when the results arrive.
        setActive(searchOptions(nextUsers, nextRestaurants).length > 0 ? 0 : -1);
      });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [open, term, attempt, router]);

  const options = useMemo(() => searchOptions(users, restaurants), [users, restaurants]);
  const status = searchStatus(typed, users, restaurants);
  const activeOption = active >= 0 ? options[active] : undefined;

  useEffect(() => {
    if (activeOption)
      document.getElementById(activeOption.id)?.scrollIntoView({ block: 'nearest' });
  }, [activeOption]);

  /** R7: the window closes, then the user's page, or the restaurants filtered on the name. */
  function choose(option: SearchOption) {
    close.current();
    router.push(option.href as Route);
  }

  /** R6: ↓ and ↑ through both groups, wrapping; Entrée opens the active one (Échap: the window). */
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (options.length === 0) return;
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => nextIndex(current, options.length, step));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeOption) choose(activeOption);
    }
  }

  const showGroups = status.kind === 'results';
  const groups = [
    { key: 'users', title: 'Utilisateurs', state: users },
    { key: 'restaurants', title: 'Restaurants', state: restaurants },
  ] as const;

  return (
    <Modal open={open} onClose={onClose} title="Rechercher">
      <Stack gap="md">
        <div ref={field}>
          <Input
            label="Nom ou téléphone"
            helpText="Un utilisateur par son nom ou son téléphone, un restaurant par son nom."
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showGroups && options.length > 0}
            aria-controls={listId}
            {...(activeOption ? { 'aria-activedescendant': activeOption.id } : {})}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </div>

        {/* R5: announced without taking the focus — the region stays in place, empty or not. */}
        <div className={cx(styles['body'])}>
          <p className={cx(styles['status'])} aria-live="polite">
            {status.text}
          </p>
          {status.kind === 'error' && (
            <div className={cx(styles['retry'])}>
              <Button variant="secondary" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                Réessayer
              </Button>
            </div>
          )}
          <div
            id={listId}
            role="listbox"
            aria-label="Résultats"
            className={cx(styles['results'])}
            hidden={!showGroups}
          >
            {showGroups &&
              groups.map((group) => {
                const shown = options.filter((o) => o.group === group.key);
                if (group.state.status === 'ok' && shown.length === 0) return null;
                const titleId = `${listId}-${group.key}`;
                const note =
                  group.state.status === 'ok' ? resultsNote(shown.length, group.state.total) : null;
                return (
                  <div
                    key={group.key}
                    role="group"
                    aria-labelledby={titleId}
                    className={cx(styles['group'])}
                  >
                    <div role="presentation" id={titleId} className={cx(styles['groupTitle'])}>
                      {group.title}
                    </div>
                    {group.state.status === 'error' && (
                      <div role="presentation" className={cx(styles['groupNote'])}>
                        {SEARCH_TEXTS.groupError}
                      </div>
                    )}
                    {shown.map((option) => {
                      const index = options.indexOf(option);
                      return (
                        <div
                          key={option.id}
                          id={option.id}
                          role="option"
                          aria-selected={index === active}
                          className={cx(styles['option'])}
                          // The focus stays in the field; the mouse or the finger opens it (R6).
                          onMouseDown={(e) => e.preventDefault()}
                          onMouseMove={() => {
                            if (index !== active) setActive(index);
                          }}
                          onClick={() => choose(option)}
                        >
                          <span className={cx(styles['optionTitle'])}>{option.title}</span>
                          <span className={cx(styles['optionDetail'])}>{option.detail}</span>
                        </div>
                      );
                    })}
                    {note && (
                      <div role="presentation" className={cx(styles['groupNote'])}>
                        {note}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      </Stack>
    </Modal>
  );
}
