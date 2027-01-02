import { Heading, Icon, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { orderHelpLinks, type SupportNumbers } from '@/lib/support-contact';
import { useContacts } from '@/lib/use-contacts';
import styles from './OrderHelp.module.css';

/**
 * FEAT-042 (SPEC-042-01 point 6, R2): help with an order, in every state — DJAFAT's WhatsApp (the
 * message names the order) and its phone, the « Contact » page's numbers. Neither set: nothing.
 */
export function OrderHelp({
  orderCode,
  numbers,
}: {
  readonly orderCode: string;
  readonly numbers?: SupportNumbers;
}) {
  const contacts = useContacts();
  const links = orderHelpLinks(orderCode, numbers ?? contacts);
  if (!links.whatsapp && !links.call) return null;
  return (
    <section className={cx(styles['help'])} aria-labelledby="aide-commande">
      <Heading level={2} id="aide-commande" className={cx(styles['title'])}>
        Un problème avec la commande ?
      </Heading>
      <div className={cx(styles['actions'])}>
        {links.whatsapp && (
          <Button
            href={links.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
            size="lg"
            aria-label="Écrire à DJAFAT sur WhatsApp (nouvel onglet)"
            leftIcon={<Icon name="message-circle" />}
          >
            WhatsApp
          </Button>
        )}
        {links.call && (
          <Button
            href={links.call}
            variant="secondary"
            size="lg"
            aria-label="Appeler DJAFAT"
            leftIcon={<Icon name="phone" />}
          >
            Appeler
          </Button>
        )}
      </div>
    </section>
  );
}
