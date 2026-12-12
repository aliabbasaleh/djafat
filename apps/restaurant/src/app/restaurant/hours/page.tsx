'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ApiClientError,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  problemsTitle,
  type FieldChecks,
} from '@djafat/sdk';
import { ErrorState, Heading, Icon, Skeleton, Stack, Text, VisuallyHidden, cx } from '@djafat/ui';
import { Alert, Button, ErrorSummary, Switch } from '@/components/ui-client';
import { StepBackLink } from '@/components/StepBackLink';
import { api } from '@/lib/api';
import {
  UNDER_REVIEW_TEXT,
  errorText,
  underReview,
  useRestaurantApplication,
} from '@/lib/application';
import { clearSession, getStoredUser, isOwner } from '@/lib/auth-storage';
import { minutesToTimeInput, timeInputToMinutes } from '@/lib/format';
import {
  addSlot,
  canAddSlot,
  cityTimeLabel,
  closeDay,
  copyDayToAll,
  dayName,
  daysFromWindows,
  hoursFieldLabel,
  hoursFields,
  hoursProblem,
  openDay,
  removeSlot,
  slotKind,
  updateSlot,
  windowsFromDays,
  type Day,
  type Slot,
} from '@/lib/hours';
import { useRefreshRestaurantShell } from '@/lib/restaurant-shell';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * The weekly opening hours (Bloc 10, docs/33 §hours; FEAT-032, SPEC-032-06): Monday to Sunday, each day open or
 * closed, up to three slots (R1, R2), « Copier sur tous les jours » (R3), the FEAT-029 checks (R4), and every
 * slot of the open days sent at once (R5). The owner alone changes them; the team reads them, and so does
 * everyone while DJAFAT checks the application (R6, SPEC-022-05 R5). The hours are the city's (R7): its time
 * zone is a platform setting, shown, never edited (docs/19).
 */
export default function HoursPage() {
  const router = useRouter();
  const refreshShell = useRefreshRestaurantShell();
  const listRef = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [timezone, setTimezone] = useState('');
  const [days, setDays] = useState<readonly Day[]>([]);
  const [checks, setChecks] = useState<FieldChecks<string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const owner = isOwner(getStoredUser());
  const { application } = useRestaurantApplication();
  const locked = underReview(application);
  const canWrite = owner && !locked;

  const load = useCallback(async () => {
    setState('loading');
    try {
      const profile = await api.restaurant.getMine();
      setTimezone(profile.cityTimezone);
      setDays(daysFromWindows(profile.hours));
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      setState('error');
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  function change(next: readonly Day[], field: string) {
    setDays(next);
    setChecks((current) => checkOnChange(current, field, next, hoursProblem));
    setNotice(null);
  }

  function changeDay(weekday: number, edit: (day: Day) => Day, field = `day:${weekday}`) {
    change(
      days.map((day) => (day.weekday === weekday ? edit(day) : day)),
      field,
    );
  }

  function blur(field: string) {
    setChecks((current) => checkOnBlur(current, field, days, hoursProblem));
  }

  function focusField(field: string) {
    window.requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>(`[data-field="${field}"]`)?.focus();
    });
  }

  async function save() {
    if (saving) return;
    const result = checkOnSubmit(checks, hoursFields(days), days, hoursProblem);
    setChecks(result.checks);
    setSubmitted(true);
    const first = result.problems[0];
    if (first) {
      focusField(first);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const saved = await api.restaurant.replaceHours(windowsFromDays(days));
      setDays(daysFromWindows(saved.hours));
      setChecks({});
      setSubmitted(false);
      setNotice({ tone: 'success', text: 'Horaires enregistrés.' });
      refreshShell();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      setNotice({
        tone: 'danger',
        text: errorText(err, 'Les horaires n’ont pas pu être enregistrés. Réessayez.'),
      });
    } finally {
      setSaving(false);
    }
  }

  if (state === 'loading') {
    return (
      <Stack gap="sm" aria-busy="true" aria-label="Chargement des horaires">
        <Skeleton height={40} />
        <Skeleton height={320} radius="8px" />
      </Stack>
    );
  }
  if (state === 'error') {
    return (
      <ErrorState
        title="Impossible de charger les horaires"
        action={<Button onClick={() => void load()}>Réessayer</Button>}
      />
    );
  }

  const summary = submitted
    ? hoursFields(days).flatMap((field) => {
        const message = messageOf(checks, field);
        return message
          ? [
              {
                key: field,
                message: `${hoursFieldLabel(field)} : ${message}`,
                onSelect: () => focusField(field),
              },
            ]
          : [];
      })
    : [];

  return (
    <Stack gap="lg">
      <StepBackLink next={{ href: '/restaurant/menu?etape=3', label: 'Ensuite : le menu' }} />
      <div className={cx(styles['head'])}>
        <Heading level={1}>Horaires</Heading>
        {timezone && (
          <span className={cx(styles['cityTime'])}>
            <Icon name="clock" size={16} />
            {cityTimeLabel(timezone)}
          </span>
        )}
      </div>
      <Text size="small" tone="secondary">
        Plusieurs plages par jour, par exemple le midi et le soir.
      </Text>

      {locked && <Alert tone="info">{UNDER_REVIEW_TEXT}</Alert>}
      {!owner && (
        <Alert tone="info">Seul le propriétaire du restaurant peut modifier les horaires.</Alert>
      )}
      {notice && (
        <Alert tone={notice.tone} onDismiss={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}
      <ErrorSummary title={problemsTitle(summary.length)} items={summary} />

      <div ref={listRef} className={cx(styles['week'])}>
        {days.map((day, position) => (
          <DayRow
            key={day.weekday}
            day={day}
            first={position === 0}
            canWrite={canWrite}
            message={(field) => messageOf(checks, field)}
            onToggle={(open) => changeDay(day.weekday, open ? openDay : closeDay)}
            onSlot={(index, patch) =>
              changeDay(
                day.weekday,
                (current) => updateSlot(current, index, patch),
                `slot:${day.weekday}:${index}`,
              )
            }
            onBlurSlot={(index) => blur(`slot:${day.weekday}:${index}`)}
            onAdd={() => {
              changeDay(day.weekday, addSlot);
              focusField(`slot:${day.weekday}:${day.slots.length}`);
            }}
            onRemove={(index) => changeDay(day.weekday, (current) => removeSlot(current, index))}
            onCopy={() => change(copyDayToAll(days, day.weekday), `day:${day.weekday}`)}
          />
        ))}
      </div>

      {days.every((day) => !day.open) && (
        <Text size="small" tone="secondary">
          Le restaurant apparaît fermé aux clients tant qu’aucun jour n’est ouvert.
        </Text>
      )}

      {canWrite && (
        <div>
          <Button size="lg" loading={saving} disabled={saving} onClick={() => void save()}>
            Enregistrer les horaires
          </Button>
        </div>
      )}
    </Stack>
  );
}

/** R1: one day — open or closed, its slots, « Ajouter une plage », « Copier sur tous les jours ». */
function DayRow({
  day,
  first,
  canWrite,
  message,
  onToggle,
  onSlot,
  onBlurSlot,
  onAdd,
  onRemove,
  onCopy,
}: {
  readonly day: Day;
  /** The first day says « Copier sur tous les jours » in words on a computer; the others, by their icon. */
  readonly first: boolean;
  readonly canWrite: boolean;
  readonly message: (field: string) => string | undefined;
  readonly onToggle: (open: boolean) => void;
  readonly onSlot: (index: number, patch: Partial<Slot>) => void;
  readonly onBlurSlot: (index: number) => void;
  readonly onAdd: () => void;
  readonly onRemove: (index: number) => void;
  readonly onCopy: () => void;
}) {
  const name = dayName(day.weekday);
  const lower = name.toLowerCase();
  const dayMessage = message(`day:${day.weekday}`);
  const dayMessageId = `hours-day-${day.weekday}-message`;
  return (
    <section
      className={cx(styles['day'], first && styles['firstDay'])}
      aria-labelledby={`hours-day-${day.weekday}`}
    >
      <h2 id={`hours-day-${day.weekday}`} className={cx(styles['dayName'])}>
        {name}
      </h2>
      <span className={cx(styles['toggle'], day.open && styles['toggleOn'])}>
        <Switch
          className={cx(styles['toggleSwitch'])}
          tone="success"
          label={day.open ? 'Ouvert' : 'Fermé'}
          aria-label={`Ouvert le ${lower}`}
          aria-describedby={dayMessage ? dayMessageId : undefined}
          data-field={`day:${day.weekday}`}
          checked={day.open}
          disabled={!canWrite}
          onChange={(e) => onToggle(e.target.checked)}
        />
      </span>

      <div className={cx(styles['slots'])}>
        {!day.open && <span className={cx(styles['closed'])}>Fermé toute la journée</span>}
        {day.open &&
          day.slots.map((slot, index) => {
            const field = `slot:${day.weekday}:${index}`;
            const slotMessage = message(field);
            const messageId = `hours-${day.weekday}-${index}-message`;
            const label = `${name}, plage ${index + 1}`;
            const kind = slotKind(slot);
            const noteId = `hours-${day.weekday}-${index}-note`;
            const endDescribedBy =
              [kind === 'day' ? null : noteId, slotMessage ? messageId : null]
                .filter(Boolean)
                .join(' ') || undefined;
            return (
              <div key={index} className={cx(styles['slotWrap'])}>
                <div className={cx(styles['slot'], slotMessage && styles['slotInvalid'])}>
                  <input
                    type="time"
                    className={cx(styles['time'])}
                    aria-label={`${label}, début`}
                    aria-invalid={slotMessage ? true : undefined}
                    aria-describedby={slotMessage ? messageId : undefined}
                    data-field={field}
                    value={minutesToTimeInput(slot.opens)}
                    disabled={!canWrite}
                    onChange={(e) => onSlot(index, { opens: timeInputToMinutes(e.target.value) })}
                    onBlur={() => onBlurSlot(index)}
                  />
                  <span className={cx(styles['to'])} aria-hidden="true">
                    à
                  </span>
                  <input
                    type="time"
                    className={cx(styles['time'])}
                    aria-label={`${label}, fin`}
                    aria-invalid={slotMessage ? true : undefined}
                    aria-describedby={endDescribedBy}
                    value={minutesToTimeInput(slot.closes)}
                    disabled={!canWrite}
                    onChange={(e) => onSlot(index, { closes: timeInputToMinutes(e.target.value) })}
                    onBlur={() => onBlurSlot(index)}
                  />
                  {kind !== 'day' && (
                    <span id={noteId} className={cx(styles['note'])}>
                      {kind === 'night' ? '(lendemain)' : 'toute la journée'}
                    </span>
                  )}
                  {canWrite && (
                    <button
                      type="button"
                      className={cx(styles['remove'])}
                      aria-label={`Retirer la plage ${index + 1} du ${lower}`}
                      onClick={() => onRemove(index)}
                    >
                      <Icon name="x" size={16} />
                    </button>
                  )}
                </div>
                {slotMessage && (
                  <p id={messageId} className={cx(styles['message'])}>
                    {slotMessage}
                  </p>
                )}
              </div>
            );
          })}
        {canWrite && canAddSlot(day) && (
          <button type="button" className={cx(styles['add'])} onClick={onAdd}>
            <Icon name="plus" size={16} />
            Ajouter une plage
            <VisuallyHidden>{` le ${lower}`}</VisuallyHidden>
          </button>
        )}
        {dayMessage && (
          <p id={dayMessageId} className={cx(styles['message'], styles['dayMessage'])}>
            {dayMessage}
          </p>
        )}
      </div>

      {canWrite && (
        <button type="button" className={cx(styles['copy'])} onClick={onCopy}>
          <Icon name="copy" size={16} />
          <span className={cx(styles['copyText'])}>Copier sur tous les jours</span>
          <VisuallyHidden>{` les horaires du ${lower}`}</VisuallyHidden>
        </button>
      )}
    </section>
  );
}
