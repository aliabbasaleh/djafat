'use client';

import { useEffect, useRef } from 'react';
import { TRACK_STATE_TEXT, type PendingView, type TrackState } from '@djafat/sdk';
import { Badge, Heading, Icon, Text, VisuallyHidden, cx, type IconName } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { restaurantLinks } from '@/lib/support';
import { useContacts } from '@/lib/use-contacts';
import styles from './ApplicationPending.module.css';

const STAGE_ICON: Readonly<Record<TrackState, IconName>> = {
  done: 'check',
  current: 'hourglass',
  next: 'circle',
};

/**
 * FEAT-052 (SPEC-052-04): the console's home while DJAFAT checks the file — thank you, « En attente de
 * validation », the three stages with the day it was sent, and how to reach DJAFAT. « Voir mon
 * dossier » opens the five steps, to read. It comes back at every sign-in until the decision.
 */
export function ApplicationPending({
  view,
  justSent,
  onSee,
}: {
  readonly view: PendingView;
  /** Just sent from this screen: the thanks take the focus, so that they are read out. */
  readonly justSent: boolean;
  readonly onSee: () => void;
}) {
  const title = useRef<HTMLDivElement>(null);
  const { whatsapp } = restaurantLinks(useContacts());
  useEffect(() => {
    if (justSent) title.current?.focus();
  }, [justSent]);
  return (
    <section className={cx(styles['pending'])}>
      <span className={cx(styles['seal'])}>
        <Icon name="circle-check" size={24} />
      </span>
      <div ref={title} tabIndex={-1} className={cx(styles['title'])}>
        <Heading level={1}>{view.title}</Heading>
      </div>
      <Badge tone="warning">{view.badge}</Badge>

      <ol className={cx(styles['track'])} aria-label="Où en est votre demande">
        {view.stages.map((stage) => (
          <li key={stage.title} className={cx(styles['stage'], styles[stage.state])}>
            <span className={cx(styles['dot'])}>
              <Icon name={STAGE_ICON[stage.state]} size={20} />
            </span>
            <span className={cx(styles['body'])}>
              <strong>
                {stage.title}
                <VisuallyHidden>{` — ${TRACK_STATE_TEXT[stage.state]}`}</VisuallyHidden>
              </strong>
              <span className={cx(styles['detail'])}>{stage.detail}</span>
            </span>
          </li>
        ))}
      </ol>

      <Text tone="secondary">{view.note}</Text>
      <div className={cx(styles['actions'])}>
        <Button onClick={onSee} leftIcon={<Icon name="file-text" />}>
          Voir mon dossier
        </Button>
        {whatsapp && (
          <Button
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            leftIcon={<Icon name="message-circle" />}
            aria-label="Écrire à DJAFAT sur WhatsApp (nouvel onglet)"
          >
            Une question ? WhatsApp
          </Button>
        )}
      </div>
    </section>
  );
}
