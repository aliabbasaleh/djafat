import type { Metadata } from 'next';
import { SUPPORT_EMAIL } from '@djafat/sdk';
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
  title: 'Confidentialité — DJAFAT',
};

const ARTICLES: readonly LegalArticle[] = [
  {
    id: 'responsable',
    title: 'Qui est responsable',
    rule: 'DJAFAT, à N’Djamena, décide de l’usage des données décrites ici et en répond.',
    body: (
      <Para>
        Nous ne vendons pas vos données, nous ne les louons pas, et le site n’a pas de traceur
        publicitaire.
      </Para>
    ),
  },
  {
    id: 'donnees',
    title: 'Vos données, leur usage, leur durée',
    rule: 'Sans numéro joignable ni adresse, nous ne pouvons pas livrer. Le reste dépend de ce que vous utilisez.',
    body: (
      <>
        <Facts
          items={[
            {
              name: 'Compte',
              text: 'Votre nom, votre numéro, votre e-mail, et votre mot de passe sous une forme que personne ne peut lire.',
              details: [
                {
                  label: 'Pourquoi',
                  text: 'Vous reconnaître, vous envoyer vos codes et les nouvelles de vos commandes.',
                },
                { label: 'Durée', text: 'Tant que votre compte est ouvert.' },
              ],
            },
            {
              name: 'Adresses',
              text: 'Le quartier, le repère, les indications, le numéro à appeler, le point sur la carte, la note vocale si vous en enregistrez une, et l’endroit où les livreurs ont trouvé votre porte.',
              details: [
                { label: 'Pourquoi', text: 'Arriver chez vous du premier coup.' },
                { label: 'Durée', text: 'Jusqu’à ce que vous supprimiez l’adresse.' },
              ],
            },
            {
              name: 'Commandes',
              text: 'Les plats, les montants, les dates et les étapes de la livraison.',
              details: [
                { label: 'Pourquoi', text: 'Préparer, livrer, répondre à une réclamation.' },
                {
                  label: 'Durée',
                  text: 'Le temps demandé par les règles comptables et pour régler un litige.',
                },
              ],
            },
            {
              name: 'Paiements',
              text: 'Le moyen choisi, le montant et, en mobile money, le numéro qui a payé et celui de la transaction.',
              details: [
                { label: 'Pourquoi', text: 'Vérifier, encaisser, rembourser, empêcher la fraude.' },
                { label: 'Durée', text: 'Comme les commandes.' },
              ],
            },
            {
              name: 'Échanges avec nous',
              text: 'Vos messages et les photos que vous joignez.',
              details: [
                { label: 'Pourquoi', text: 'Vous répondre et trouver une solution.' },
                { label: 'Durée', text: 'Le temps de régler votre demande et ses suites.' },
              ],
            },
            {
              name: 'Connexions',
              text: 'Les appareils reconnus, l’adresse IP, le navigateur et les dates.',
              details: [
                {
                  label: 'Pourquoi',
                  text: 'Empêcher quelqu’un d’autre d’entrer dans votre compte.',
                },
                { label: 'Durée', text: 'Tant qu’elles servent à cette protection.' },
              ],
            },
          ]}
        />
        <Para>
          Ensuite, les données sont supprimées ou rendues anonymes. Des chiffres d’ensemble, sans
          votre nom, nous aident à voir ce qui marche mal.
        </Para>
        <Para>
          Ces usages reposent sur la commande que vous passez, sur une obligation légale, sur notre
          intérêt à offrir un service sûr, ou sur votre accord. Nous n’envoyons pas de publicité
          sans cet accord, que vous retirez quand vous voulez.
        </Para>
        <Para>
          Vous donnez le numéro de quelqu’un d’autre pour recevoir le repas ? Assurez-vous qu’il est
          d’accord.
        </Para>
      </>
    ),
  },
  {
    id: 'partage',
    title: 'Qui voit quoi',
    rule: 'Chacun ne reçoit que ce que sa tâche demande.',
    body: (
      <Facts
        items={[
          {
            name: 'Le restaurant',
            text: 'Les plats à préparer. Ni votre numéro, ni votre adresse.',
          },
          {
            name: 'Le livreur',
            text: 'Pour la commande qu’il apporte : l’adresse et ses indications, la note vocale, le numéro à appeler, le montant à encaisser.',
          },
          {
            name: 'L’équipe de DJAFAT',
            text: 'Ce qu’il faut pour vous aider et faire marcher le service, selon le rôle de chacun.',
          },
          {
            name: 'Nos prestataires',
            text: 'Ceux qui hébergent le service, envoient les SMS, les messages WhatsApp et les e-mails, fournissent les cartes et transmettent les paiements.',
          },
          { name: 'Les autorités', text: 'Ce que la loi nous oblige à leur donner.' },
        ]}
      />
    ),
  },
  {
    id: 'especes',
    title: 'Le paiement en espèces, décidé automatiquement',
    rule: 'Le service décide seul si une commande peut être payée en espèces, et jusqu’à quel montant.',
    body: (
      <>
        <Para>
          Il regarde des faits simples : le compte est-il confirmé, depuis quand existe-t-il,
          combien de commandes ont été livrées, annulées tard ou manquées, et à quelle heure la
          commande est passée. Jamais votre origine, votre religion, votre santé ou vos opinions.
        </Para>
        <Para>
          Vous pensez qu’il se trompe ? Écrivez-nous : une personne de l’équipe reprend la décision.
        </Para>
      </>
    ),
  },
  {
    id: 'appareil',
    title: 'Sur votre téléphone ou votre ordinateur',
    rule: 'Votre position, votre micro et les notifications ne servent que si vous l’acceptez, au moment où ils sont utiles.',
    body: (
      <>
        <Para>
          Vous changez d’avis dans les réglages de l’appareil. Sans votre position, un quartier et
          un repère suffisent.
        </Para>
        <Para>
          Le navigateur garde votre session, votre panier, vos préférences et le fait que cet
          appareil est reconnu. Vous pouvez tout effacer dans ses réglages ; il faudra alors vous
          reconnecter. Pour afficher une carte, l’appareil envoie son adresse IP et la zone à
          montrer au service qui la fournit.
        </Para>
      </>
    ),
  },
  {
    id: 'securite',
    title: 'Où sont vos données, comment elles sont protégées',
    rule: 'Les échanges sont chiffrés, et les opérations sensibles de l’équipe demandent une deuxième vérification, puis sont enregistrées.',
    body: (
      <>
        <Para>
          Nos serveurs et certains prestataires peuvent se trouver hors du Tchad. Nous choisissons
          alors des prestataires qui protègent les données et nous suivons les règles tchadiennes
          sur leur envoi à l’étranger.
        </Para>
        <Para>
          Aucun système n’est parfait. Si un incident présentait un risque pour vous, nous vous
          préviendrions, ainsi que l’autorité compétente, comme la loi le prévoit.
        </Para>
      </>
    ),
  },
  {
    id: 'droits',
    title: 'Vos droits',
    rule: 'Vous pouvez voir vos données, les corriger, les faire supprimer, ou refuser un usage.',
    body: (
      <>
        <Points
          items={[
            <Point key="vous" lead="Vous-même :">
              votre profil et vos adresses se corrigent dans votre compte.
            </Point>,
            <Point key="email" lead="Par e-mail :">
              pour une copie, une suppression, une opposition ou le retrait d’un accord, écrivez à{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} style={{ whiteSpace: 'nowrap' }}>
                {SUPPORT_EMAIL}
              </a>{' '}
              avec le numéro ou l’e-mail de votre compte.
            </Point>,
          ]}
        />
        <Para>
          Nous pouvons vous demander de prouver votre identité, pour ne pas donner vos informations
          à un autre. Ce que la comptabilité ou un litige nous oblige à garder ne peut pas être
          supprimé tout de suite.
        </Para>
        <Para>
          Si notre réponse ne vous convient pas, vous pouvez saisir l’autorité chargée de la
          protection des données personnelles au Tchad.
        </Para>
      </>
    ),
  },
  {
    id: 'mineurs',
    title: 'Les enfants',
    rule: 'Nous supprimons les informations qu’un enfant nous aurait données sans l’accord d’un parent ou de son représentant légal.',
    body: <Para>Si vous pensez que c’est arrivé, écrivez-nous.</Para>,
  },
  {
    id: 'changements',
    title: 'Quand cette page change',
    rule: 'Un changement important dans l’usage de vos données vous est annoncé avant de commencer.',
  },
];

/**
 * « Confidentialité » of the customer site (FEAT-053, SPEC-053-01): a customer's data, why, how long,
 * who sees it, their rights. It says only what the platform does today: what a restaurant reads of an
 * order (`RestaurantOrderSummary`), what a courier reads (`DeliveryContext`), the point learned at the
 * door (FEAT-018), what the cash limit looks at (`scoreCustomerTrust`). DJAFAT's lawyers still have to
 * read it (docs/PLAN-DE-SUIVI.md, F-03, A-08).
 */
export default function ConfidentialitePage() {
  return (
    <LegalText
      title="Confidentialité"
      lede="Ce que nous savons de vous, pourquoi, et comment garder la main dessus."
      version="1er janvier 2027"
      articles={ARTICLES}
      closing={
        <>
          Les règles d’une commande sont dans les{' '}
          <Link href="/conditions">Conditions d’utilisation</Link>.
        </>
      }
    />
  );
}
