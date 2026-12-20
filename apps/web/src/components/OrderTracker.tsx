import type { OrderStatus } from '@djafat/sdk';
import { Icon, cx, type IconName } from '@djafat/ui';
import styles from './OrderTracker.module.css';

/**
 * Large, readable order tracking for the customer: one big current step
 * (icon + title + explanation) and a 5-step progress bar. Replaces the small
 * status badge, which customers found too hard to see.
 *
 * FEAT-042 (SPEC-042-01): the step's title is the page's title (`<h1>`) and its
 * picture a drawn icon of the kit (R1), decorative — the title says the state.
 */
const STEPS = [
  { key: 'received', label: 'Reçue' },
  { key: 'accepted', label: 'Acceptée' },
  { key: 'ready', label: 'Prête' },
  { key: 'onTheWay', label: 'En route' },
  { key: 'delivered', label: 'Livrée' },
] as const;

const STEP_OF: Partial<Record<OrderStatus, number>> = {
  placed: 0,
  confirmed: 1,
  preparing: 1,
  ready: 2,
  courier_assigned: 3,
  picked_up: 3,
  on_the_way: 3,
  delivered: 4,
};

const CURRENT: Record<OrderStatus, { icon: IconName; title: string; detail: string }> = {
  draft: { icon: 'file-text', title: 'Brouillon', detail: '' },
  awaiting_payment: {
    icon: 'wallet',
    title: 'Choisissez comment payer',
    detail: 'Votre commande part au restaurant dès que le paiement est choisi.',
  },
  placed: {
    icon: 'receipt-text',
    title: 'Commande reçue',
    detail: 'Le restaurant va confirmer votre commande.',
  },
  confirmed: {
    icon: 'chef-hat',
    title: 'Le restaurant a accepté',
    detail: 'Votre repas va être préparé.',
  },
  preparing: {
    icon: 'chef-hat',
    title: 'En préparation',
    detail: 'Le restaurant prépare votre repas.',
  },
  ready: {
    icon: 'shopping-bag',
    title: 'Votre commande est prête',
    detail: 'Nous cherchons un livreur près du restaurant.',
  },
  courier_assigned: {
    icon: 'motorbike',
    title: 'Un livreur arrive au restaurant',
    detail: 'Il va récupérer votre commande.',
  },
  picked_up: {
    icon: 'motorbike',
    title: 'Le livreur a votre commande',
    detail: 'Il part vers chez vous.',
  },
  on_the_way: {
    icon: 'motorbike',
    title: 'Le livreur est en route',
    detail: 'Préparez votre code de livraison : donnez-le au livreur à son arrivée.',
  },
  delivered: { icon: 'circle-check', title: 'Livrée', detail: 'Bon appétit !' },
  cancelled: { icon: 'circle-x', title: 'Commande annulée', detail: '' },
  rejected: {
    icon: 'circle-x',
    title: 'Le restaurant a refusé la commande',
    detail: 'Vous ne serez pas débité.',
  },
  expired: {
    icon: 'hourglass',
    title: 'Commande expirée',
    detail: "Le paiement n'a pas été fait à temps.",
  },
};

export function OrderTracker({ status }: { status: OrderStatus }) {
  const step = STEP_OF[status];
  const current = CURRENT[status];
  const tone =
    status === 'delivered'
      ? 'success'
      : ['cancelled', 'rejected', 'expired'].includes(status)
        ? 'danger'
        : 'active';
  return (
    <section className={cx(styles['tracker'], styles[tone])} aria-live="polite">
      <div className={cx(styles['current'])}>
        <span className={cx(styles['icon'])} aria-hidden="true">
          <Icon name={current.icon} size={24} />
        </span>
        <div>
          <h1 className={cx(styles['title'])}>{current.title}</h1>
          {current.detail && <p className={cx(styles['detail'])}>{current.detail}</p>}
        </div>
      </div>
      {step !== undefined && (
        <ol className={cx(styles['steps'])} aria-label="Étapes de la commande">
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              className={cx(
                styles['step'],
                i <= step && styles['done'],
                i === step && styles['now'],
              )}
              aria-current={i === step ? 'step' : undefined}
            >
              <span className={cx(styles['dot'])} />
              <span className={cx(styles['stepLabel'])}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
