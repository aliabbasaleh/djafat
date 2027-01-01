import type { Metadata } from 'next';
import { SUPPORT_EMAIL, callNumbers } from '@djafat/sdk';
import { Icon, PageLink as Link, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { InfoPage, Para, Points, type InfoSection } from '@/components/site/InfoPage';
import styles from '@/components/site/InfoPage.module.css';
import { whatsappHelpHref } from '@/lib/account';
import { SUPPORT_NUMBERS, spacedPhone } from '@/lib/support-contact';

export const metadata: Metadata = {
  title: 'Contact — DJAFAT',
};

/** The ways to reach DJAFAT (FEAT-042: read in one place); a number that is not set shows nothing. */
function channels(): readonly InfoSection[] {
  const whatsapp = whatsappHelpHref(SUPPORT_NUMBERS.order);
  const phones = callNumbers(SUPPORT_NUMBERS);
  return [
    ...(whatsapp
      ? [
          {
            id: 'whatsapp',
            title: 'WhatsApp',
            body: (
              <>
                <Para>
                  Le plus pratique : vous expliquez à votre rythme et vous joignez une photo.
                </Para>
                <div className={cx(styles['ways'])}>
                  <Button
                    href={whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                    size="lg"
                    leftIcon={<Icon name="message-circle" />}
                  >
                    {spacedPhone(SUPPORT_NUMBERS.order)}
                  </Button>
                </div>
              </>
            ),
          },
        ]
      : []),
    ...(phones.length > 0
      ? [
          {
            id: 'telephone',
            title: 'Téléphone',
            body: (
              <>
                <Para>
                  Le plus rapide quand votre commande est en route.
                  {phones.length > 1 && ' Si un numéro est occupé, appelez l’autre.'}
                </Para>
                <div className={cx(styles['ways'])}>
                  {phones.map((phone) => (
                    <Button
                      key={phone.href}
                      href={phone.href}
                      variant="secondary"
                      size="lg"
                      leftIcon={<Icon name="phone" />}
                    >
                      {phone.text}
                    </Button>
                  ))}
                </div>
              </>
            ),
          },
        ]
      : []),
    {
      id: 'email',
      title: 'E-mail',
      body: (
        <>
          <Para>
            Pour une demande détaillée, un document à joindre ou une question sur vos données
            personnelles.
          </Para>
          <div className={cx(styles['ways'])}>
            <Button
              href={`mailto:${SUPPORT_EMAIL}`}
              variant="secondary"
              size="lg"
              leftIcon={<Icon name="mail" />}
            >
              {SUPPORT_EMAIL}
            </Button>
          </div>
        </>
      ),
    },
  ];
}

const SECTIONS: readonly InfoSection[] = [
  {
    id: 'preparer',
    title: 'Pour que nous vous aidions vite',
    body: (
      <>
        <Para>Dites-nous, si vous le pouvez :</Para>
        <Points
          items={[
            'le numéro de la commande, affiché sur sa page (il commence par « DJF- ») ;',
            'le numéro de téléphone de votre compte ;',
            'ce qui s’est passé, et à quelle heure ;',
            'le numéro de la transaction, pour un paiement par mobile money.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'reclamation',
    title: 'Une réclamation',
    body: (
      <>
        <Para>
          Un plat manque, n’est pas le bon ou ne peut pas être mangé ? Écrivez-nous le plus vite
          possible, avec une photo. Nous voyons la situation avec le restaurant et le livreur, puis
          nous revenons vers vous avec une solution.
        </Para>
        <Para>
          Les règles sont écrites dans les{' '}
          <Link href="/conditions#reclamation">Conditions d’utilisation</Link>.
        </Para>
      </>
    ),
  },
  {
    id: 'donnees',
    title: 'Vos données personnelles',
    body: (
      <Para>
        Pour voir, corriger ou supprimer vos données, écrivez-nous par e-mail, avec le numéro ou
        l’e-mail de votre compte. Vos droits sont expliqués dans la page{' '}
        <Link href="/confidentialite#droits">Confidentialité</Link>.
      </Para>
    ),
  },
  {
    id: 'securite',
    title: 'Ce que nous ne vous demandons jamais',
    body: (
      <Para>
        Votre mot de passe, vos codes de connexion, votre code secret mobile money. Le code de
        livraison ne se donne qu’au livreur, devant vous. Si quelqu’un vous les demande au nom de
        DJAFAT, ne répondez pas et prévenez-nous.
      </Para>
    ),
  },
  {
    id: 'danger',
    title: 'En cas de danger',
    body: (
      <Para>
        Un accident, une agression, un incendie ? Appelez d’abord les secours ou la police, puis
        prévenez-nous.
      </Para>
    ),
  },
  {
    id: 'adresse',
    title: 'Adresse',
    body: <Para>N’Djamena, Tchad.</Para>,
  },
];

/**
 * FEAT-031 (SPEC-031-03 R3): « Contact », linked from the footer — DJAFAT's
 * WhatsApp, the numbers that take calls and its e-mail; the numbers are the site's
 * settings (FEAT-017), until the admin « Paramètres » give them (FEAT-030). A draft to
 * approve (F-03): opening hours and a street address come from DJAFAT.
 */
export default function ContactPage() {
  return (
    <InfoPage
      title="Contact"
      intro="Une question sur une commande, un paiement ou votre compte ? Écrivez-nous ou appelez-nous : une personne de l’équipe vous répond."
      sections={[...channels(), ...SECTIONS]}
    />
  );
}
