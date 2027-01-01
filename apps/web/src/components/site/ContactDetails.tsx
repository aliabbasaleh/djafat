import { Fragment } from 'react';
import { SUPPORT_EMAIL, callNumbers, whatsappHelpHref, whatsappNumberText } from '@djafat/sdk';
import { cx } from '@djafat/ui';
import { SUPPORT_NUMBERS } from '@/lib/support-contact';
import { Point, Points } from './InfoPage';
import styles from './InfoPage.module.css';

/** The address to write to, as a link that stays on one line. */
export function EmailLink() {
  return (
    <a href={`mailto:${SUPPORT_EMAIL}`} className={cx(styles['oneLine'])}>
      {SUPPORT_EMAIL}
    </a>
  );
}

/**
 * DJAFAT's details in writing, for the two legal pages: a person who keeps or prints the text keeps
 * them with it. The same as on « Contact » (`SUPPORT_NUMBERS`, `SUPPORT_EMAIL`); a number that is not
 * set is not written.
 */
export function ContactDetails() {
  const whatsapp = whatsappHelpHref(SUPPORT_NUMBERS.order);
  const phones = callNumbers(SUPPORT_NUMBERS);
  return (
    <Points
      items={[
        ...(whatsapp
          ? [
              <Point key="whatsapp" lead="WhatsApp :">
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cx(styles['oneLine'])}
                >
                  {whatsappNumberText(SUPPORT_NUMBERS.order)}
                </a>
              </Point>,
            ]
          : []),
        ...(phones.length > 0
          ? [
              <Point key="telephone" lead="Téléphone :">
                {phones.map((phone, index) => (
                  <Fragment key={phone.href}>
                    {index > 0 && ' ou '}
                    <a href={phone.href} className={cx(styles['oneLine'])}>
                      {phone.text}
                    </a>
                  </Fragment>
                ))}
              </Point>,
            ]
          : []),
        <Point key="email" lead="E-mail :">
          <EmailLink />
        </Point>,
        <Point key="adresse" lead="Adresse :">
          N’Djamena, Tchad
        </Point>,
      ]}
    />
  );
}
