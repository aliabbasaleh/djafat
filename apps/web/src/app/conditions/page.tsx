import type { Metadata } from 'next';
import {
  Facts,
  LegalText,
  PageLink as Link,
  Para,
  Point,
  Points,
  type LegalArticle,
} from '@djafat/ui';

export const metadata: Metadata = {
  title: "Conditions d'utilisation — DJAFAT",
};

const ARTICLES: readonly LegalArticle[] = [
  {
    id: 'service',
    title: 'Le service',
    rule: 'DJAFAT transmet votre commande au restaurant, organise le paiement et la livraison, et vous aide si quelque chose ne va pas.',
    body: (
      <>
        <Para>
          Le restaurant prépare et vend les plats, le livreur vous les apporte. Quel que soit le
          problème, vous vous adressez à DJAFAT, qui fait le lien.
        </Para>
        <Para>
          Ces conditions valent pour le site et pour l’application. Vous les acceptez en créant un
          compte ou en confirmant une commande. L’usage de vos données a sa propre page :{' '}
          <Link href="/confidentialite">Confidentialité</Link>.
        </Para>
      </>
    ),
  },
  {
    id: 'compte',
    title: 'Votre compte',
    rule: 'Regarder les restaurants est libre. Pour commander, il faut un compte, un seul par personne.',
    body: (
      <>
        <Points
          items={[
            'Vos informations sont exactes et à jour, surtout votre numéro : c’est lui que le livreur appelle.',
            'Vous gardez secrets votre mot de passe et vos codes : l’équipe ne vous les demande jamais. Ce qui est fait depuis votre compte est considéré comme fait par vous, sauf preuve contraire.',
            'Vous avez l’âge de vous engager selon la loi. Un mineur commande avec l’accord et sous la responsabilité d’un parent ou de son représentant légal.',
          ]}
        />
        <Para>
          Vous pouvez faire fermer votre compte à tout moment, en nous écrivant. Les commandes en
          cours vont à leur terme, et les sommes dues de part et d’autre restent dues.
        </Para>
      </>
    ),
  },
  {
    id: 'commande',
    title: 'Commander',
    rule: 'Confirmer une commande vous engage à la payer. La vente est conclue quand le restaurant l’accepte.',
    body: (
      <>
        <Points
          items={[
            'Une commande porte sur un seul restaurant. Il peut demander un montant minimum, affiché avant la confirmation.',
            'Le restaurant peut refuser, par exemple si un plat n’est plus disponible.',
            'Sans réponse du restaurant, ou sans paiement d’avance reçu à temps, la commande s’annule toute seule.',
          ]}
        />
        <Para>
          Chaque étape s’affiche sur la page de la commande. Les heures, les montants et les étapes
          enregistrés par le service servent de preuve, sauf preuve contraire.
        </Para>
      </>
    ),
  },
  {
    id: 'prix',
    title: 'Les prix',
    rule: 'Le total affiché avant la confirmation est le montant que vous payez.',
    body: (
      <>
        <Para>
          Il réunit les plats, au prix fixé par chaque restaurant, et les frais de livraison, en
          francs CFA. Un prix qui change ensuite ne change pas une commande déjà confirmée.
        </Para>
        <Para>
          Ni le restaurant ni le livreur ne peuvent vous demander un supplément. Si cela arrive,
          refusez et prévenez-nous.
        </Para>
      </>
    ),
  },
  {
    id: 'paiement',
    title: 'Payer',
    rule: 'Vous payez en espèces à la livraison ou par mobile money, selon ce qui est proposé pour votre commande.',
    body: (
      <>
        <Points
          items={[
            <Point key="especes" lead="En espèces :">
              vous payez le livreur à la remise. Préparez si possible le montant exact.
            </Point>,
            <Point key="mobile" lead="Par mobile money :">
              vous envoyez le montant exact au numéro affiché, et à aucun autre. Payée d’avance, la
              commande part au restaurant une fois le paiement vérifié. Votre opérateur peut
              appliquer ses propres frais.
            </Point>,
          ]}
        />
        <Para>
          Un autre montant ou un autre numéro retarde la commande : écrivez-nous avec le numéro de
          la transaction. Pour éviter les commandes sans suite, les espèces peuvent être plafonnées
          ou ne pas être proposées ; la page Confidentialité dit{' '}
          <Link href="/confidentialite#especes">comment ce choix est fait</Link>.
        </Para>
      </>
    ),
  },
  {
    id: 'livraison',
    title: 'Être livré',
    rule: 'Vérifiez votre repas, payez si ce n’est pas encore fait, puis donnez le code de livraison au livreur.',
    body: (
      <>
        <Para>
          Ce code, affiché sur la page de la commande, prouve la remise. Ne le donnez à personne
          d’autre, et jamais avant d’avoir le repas devant vous.
        </Para>
        <Points
          items={[
            'L’heure annoncée est une estimation : la préparation, la circulation, la météo ou la sécurité peuvent la changer.',
            'Soyez présent et joignable. Une autre personne peut recevoir le repas à votre place, avec le code et de quoi payer.',
            'Si le livreur ne peut ni vous trouver ni vous joindre, nous examinons la situation au cas par cas. Des absences répétées peuvent limiter vos moyens de paiement ou l’accès au service.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'annulation',
    title: 'Annuler, être remboursé',
    rule: 'Vous annulez sans frais tant que le restaurant n’a pas commencé la préparation.',
    body: (
      <>
        <Facts
          items={[
            {
              name: 'Avant la préparation',
              details: [
                { label: 'Annuler', text: 'Oui, depuis la page de la commande.' },
                { label: 'Payé d’avance', text: 'Remboursé en totalité.' },
              ],
            },
            {
              name: 'Pendant la préparation',
              details: [
                {
                  label: 'Annuler',
                  text: 'Plus depuis le service : les plats sont faits pour vous. En cas d’empêchement sérieux, écrivez-nous.',
                },
                {
                  label: 'Payé d’avance',
                  text: 'Remboursé en totalité si l’équipe annule la commande avant sa remise au livreur.',
                },
              ],
            },
            {
              name: 'En route',
              details: [
                { label: 'Annuler', text: 'Non.' },
                { label: 'Payé d’avance', text: 'Examiné au cas par cas.' },
              ],
            },
            {
              name: 'Refusée par le restaurant',
              details: [
                { label: 'Annuler', text: 'Rien à faire.' },
                { label: 'Payé d’avance', text: 'Remboursé en totalité.' },
              ],
            },
          ]}
        />
        <Para>
          Le remboursement arrive sur le numéro mobile money qui a payé, dans un délai qui dépend
          des vérifications et de votre opérateur. Une commande à payer en espèces, annulée avant la
          livraison, ne vous coûte rien.
        </Para>
        <Para>
          DJAFAT peut annuler une commande pour une raison sérieuse : plat indisponible, adresse
          introuvable, soupçon de fraude, danger pour une personne.
        </Para>
      </>
    ),
  },
  {
    id: 'reclamation',
    title: 'Un problème avec votre repas',
    rule: 'Un plat manque, n’est pas le bon, est renversé ou ne peut pas être mangé : prévenez-nous le jour même si possible, avec une photo.',
    body: (
      <>
        <Para>
          Passez par la page de la commande ou par <Link href="/contact">Contact</Link>. Nous voyons
          la situation avec le restaurant et le livreur. Selon le cas, la solution est un
          remplacement, un remboursement total ou partiel, ou un autre arrangement convenu avec
          vous.
        </Para>
        <Para>Cette démarche ne vous retire aucun des droits que la loi vous donne.</Para>
      </>
    ),
  },
  {
    id: 'plats',
    title: 'Les plats et les allergies',
    rule: 'Chaque restaurant répond de ses plats : leur composition, leur hygiène, leur description.',
    body: (
      <>
        <Para>
          En cas d’allergie, de régime ou d’interdit alimentaire, renseignez-vous avant de commander
          : DJAFAT ne peut garantir ni l’absence d’un ingrédient, ni celle d’un contact accidentel
          en cuisine. La photo donne une idée du plat ; la présentation peut être différente.
        </Para>
        <Para>
          Une fois remis, le repas est sous votre garde : mangez-le sans tarder ou gardez-le au
          frais.
        </Para>
      </>
    ),
  },
  {
    id: 'regles',
    title: 'Ce que nous attendons de vous',
    rule: 'Commandez de bonne foi et traitez chacun avec respect.',
    body: (
      <>
        <Para>Il est interdit :</Para>
        <Points
          items={[
            'de donner une fausse identité, une fausse adresse ou le numéro de quelqu’un sans son accord ;',
            'de commander sans intention de payer ou de recevoir le repas ;',
            'de présenter un faux paiement, ou d’en contester un de mauvaise foi ;',
            'd’insulter, de menacer, de harceler ou de discriminer une personne ;',
            'd’utiliser le compte d’un autre, ou de prêter le vôtre ;',
            'd’envoyer un message, une photo ou une note vocale contraire à la loi ;',
            'de perturber le service, de contourner ses protections ou d’en copier les données en masse.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'suspension',
    title: 'Suspension et fermeture d’un compte',
    rule: 'En cas de manquement sérieux ou répété, de fraude ou de danger, DJAFAT peut limiter, suspendre ou fermer un compte.',
    body: (
      <Para>
        La mesure est proportionnée aux faits. Vous pouvez en demander la raison et donner vos
        explications. Elle n’efface ni les remboursements qui vous sont dus, ni les sommes que vous
        devez.
      </Para>
    ),
  },
  {
    id: 'responsabilites',
    title: 'Les responsabilités de chacun',
    rule: 'DJAFAT répond du service, le restaurant de ce qu’il vend, le livreur du transport et de la remise.',
    body: (
      <>
        <Para>
          Nous faisons le nécessaire pour que le service soit sûr et disponible, sans pouvoir le
          garantir à chaque instant : une coupure de réseau ou d’électricité, une panne ou une
          maintenance peuvent l’interrompre. WhatsApp, le mobile money et les cartes suivent les
          conditions de leurs propres entreprises.
        </Para>
        <Para>
          Personne n’est responsable d’un empêchement qu’il ne pouvait ni prévoir ni éviter :
          intempéries, inondations, troubles, décision d’une autorité, panne générale des réseaux.
          Rien ici ne limite une responsabilité que la loi interdit de limiter.
        </Para>
      </>
    ),
  },
  {
    id: 'contenus',
    title: 'La marque et les contenus',
    rule: 'Le nom, le logo, les textes, les dessins et les programmes de DJAFAT sont protégés.',
    body: (
      <Para>
        Vous les utilisez pour commander ; tout autre usage demande notre accord écrit. Les noms,
        les marques et les photos des restaurants appartiennent à leurs propriétaires.
      </Para>
    ),
  },
  {
    id: 'changements',
    title: 'Quand ces conditions changent',
    rule: 'Une commande reste soumise aux conditions en vigueur le jour où vous l’avez passée.',
    body: (
      <Para>
        Le service évolue, et ce texte aussi. La date en haut de la page dit la version en vigueur ;
        un changement important est annoncé sur le service avant de s’appliquer.
      </Para>
    ),
  },
  {
    id: 'droit',
    title: 'La loi et les désaccords',
    rule: 'Ces conditions suivent le droit tchadien.',
    body: (
      <Para>
        En cas de désaccord, écrivez-nous d’abord : nous cherchons avec vous une solution à
        l’amiable. À défaut, les tribunaux compétents du Tchad décident. Si un article est jugé non
        valable, les autres continuent de s’appliquer.
      </Para>
    ),
  },
];

/**
 * « Conditions d'utilisation » of the customer site (FEAT-053, SPEC-053-01): the rules of an order,
 * and only them — couriers and restaurants have their own in their portal (SPEC-053-02). Accepted
 * under « Créer mon compte » and « Commander » (`TermsNotice`). It states only what the service does
 * today, and says « au cas par cas » where DJAFAT has not decided yet (docs/PLAN-DE-SUIVI.md, A-15 to
 * A-17). DJAFAT's lawyers still have to read it (F-03, A-08).
 */
export default function ConditionsPage() {
  return (
    <LegalText
      title="Conditions d’utilisation"
      lede="Ce qui vous engage, et ce qui nous engage, quand vous commandez un repas."
      version="1er janvier 2027"
      articles={ARTICLES}
      closing={
        <>
          Une question sur ce texte ? <Link href="/contact">Posez-la à l’équipe</Link>.
        </>
      }
    />
  );
}
