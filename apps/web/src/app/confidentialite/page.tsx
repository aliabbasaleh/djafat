import type { Metadata } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { ContactDetails, EmailLink } from '@/components/site/ContactDetails';
import { InfoPage, Para, Point, Points, type InfoSection } from '@/components/site/InfoPage';

export const metadata: Metadata = {
  title: 'Confidentialité — DJAFAT',
};

const ESSENTIALS: readonly string[] = [
  'Vos données servent à livrer vos commandes, à vérifier les paiements, à vous aider et à protéger les comptes.',
  'DJAFAT ne vend pas vos données et n’utilise pas de traceur publicitaire.',
  'Le restaurant voit la commande à préparer ; le livreur, ce qu’il lui faut pour vous trouver.',
  'Votre position, votre micro et les notifications ne sont utilisés que si vous l’acceptez.',
  'Vous pouvez demander à voir, corriger ou supprimer vos données.',
];

const SECTIONS: readonly InfoSection[] = [
  {
    id: 'responsable',
    title: 'Qui est responsable de vos données',
    body: (
      <>
        <Para>
          DJAFAT, service de commande et de livraison de repas à N’Djamena, décide de l’usage des
          données décrites ici et en est responsable. Pour toute question, voici comment nous
          joindre :
        </Para>
        <ContactDetails />
        <Para>
          L’identité complète de l’entreprise (dénomination, siège, immatriculation) sera publiée
          ici avant l’ouverture du service.
        </Para>
      </>
    ),
  },
  {
    id: 'donnees',
    title: 'Les données que nous utilisons',
    body: (
      <>
        <Points
          items={[
            <Point key="compte" lead="Votre compte :">
              votre nom, votre numéro de téléphone, votre adresse e-mail et votre mot de passe,
              gardé sous une forme que personne ne peut lire.
            </Point>,
            <Point key="adresses" lead="Vos adresses :">
              le quartier, le repère, les indications pour trouver la porte, le numéro à appeler, le
              point sur la carte si vous le donnez, et la note vocale si vous en enregistrez une.
            </Point>,
            <Point key="commandes" lead="Vos commandes :">
              les plats, les montants, les dates et les étapes de la livraison.
            </Point>,
            <Point key="paiements" lead="Vos paiements :">
              le moyen choisi, le montant et, pour un paiement mobile money, le numéro qui a payé et
              le numéro de la transaction. Jamais votre code secret.
            </Point>,
            <Point key="echanges" lead="Vos échanges avec nous :">
              vos messages et les photos que vous joignez.
            </Point>,
            <Point key="technique" lead="Des données techniques :">
              les appareils reconnus, l’adresse IP, le type de navigateur et les dates de connexion.
            </Point>,
          ]}
        />
        <Para>
          Un numéro joignable et une adresse sont indispensables : sans eux, nous ne pouvons pas
          livrer. Le reste dépend de ce que vous utilisez.
        </Para>
        <Para>
          Si vous donnez le numéro d’une autre personne pour recevoir la commande, assurez-vous
          qu’elle est d’accord.
        </Para>
      </>
    ),
  },
  {
    // Their two sign-ups link to the site's terms, which send here.
    id: 'livreurs-restaurants',
    title: 'Les données des livreurs et des restaurants',
    body: (
      <>
        <Points
          items={[
            <Point key="livreur" lead="Pour un livreur :">
              ses papiers (identité, permis, véhicule, assurance), sa photo, sa date de naissance,
              une personne à prévenir en cas d’urgence, son numéro mobile money, ses courses et
              l’argent encaissé.
            </Point>,
            <Point key="position" lead="Sa position :">
              elle est envoyée à DJAFAT tant qu’il est « En ligne » et pendant ses livraisons, pour
              lui proposer des courses. Le client qui attend une commande voit sur une carte où est
              son livreur. L’envoi s’arrête quand le livreur passe « Hors ligne ».
            </Point>,
            <Point key="restaurant" lead="Pour un restaurant :">
              ses coordonnées, ses papiers d’enregistrement, la pièce d’identité de son responsable,
              son numéro mobile money, son menu et ses commandes.
            </Point>,
          ]}
        />
        <Para>
          Les photos des papiers ne sont visibles que par l’équipe de DJAFAT et par leur
          propriétaire.
        </Para>
      </>
    ),
  },
  {
    id: 'origine',
    title: 'D’où viennent ces données',
    body: (
      <Para>
        De vous, le plus souvent. Certaines viennent du service lui-même (les étapes d’une commande,
        les appareils reconnus), du restaurant ou du livreur qui s’occupe de votre commande, et de
        l’opérateur mobile money, qui confirme la réception d’un paiement.
      </Para>
    ),
  },
  {
    id: 'usages',
    title: 'Pourquoi nous les utilisons',
    body: (
      <>
        <Points
          items={[
            <Point key="livrer" lead="Livrer vos commandes :">
              les transmettre, les préparer, les apporter, les encaisser et les rembourser s’il le
              faut.
            </Point>,
            <Point key="aider" lead="Vous aider :">
              répondre à vos questions et traiter vos réclamations.
            </Point>,
            <Point key="prevenir" lead="Vous prévenir :">
              envoyer vos codes de connexion et les nouvelles de vos commandes, par SMS, WhatsApp,
              e-mail ou notification.
            </Point>,
            <Point key="proteger" lead="Protéger les comptes et l’argent :">
              reconnaître vos appareils, vérifier les paiements, empêcher la fraude.
            </Point>,
            <Point key="ameliorer" lead="Améliorer le service :">
              comprendre ce qui marche mal, avec des chiffres d’ensemble.
            </Point>,
            <Point key="loi" lead="Respecter la loi :">
              tenir la comptabilité et répondre aux demandes légales des autorités.
            </Point>,
          ]}
        />
        <Para>
          Selon le cas, cet usage repose sur la commande que vous passez, sur une obligation légale,
          sur notre intérêt à offrir un service sûr, ou sur votre accord, que vous pouvez retirer à
          tout moment. Nous n’envoyons pas de publicité sans cet accord.
        </Para>
      </>
    ),
  },
  {
    id: 'especes',
    title: 'Une décision automatique : le paiement en espèces',
    body: (
      <>
        <Para>
          Le service décide automatiquement si une commande peut être payée en espèces, et jusqu’à
          quel montant. Il regarde des faits simples : le compte est-il confirmé, depuis quand
          existe-t-il, combien de commandes ont été livrées, annulées tard ou manquées, et à quelle
          heure la commande est passée.
        </Para>
        <Para>
          Il n’utilise ni votre origine, ni votre religion, ni votre santé, ni vos opinions. Si vous
          pensez qu’il se trompe, écrivez-nous : une personne de l’équipe examinera votre situation.
        </Para>
      </>
    ),
  },
  {
    id: 'partage',
    title: 'Qui voit vos données',
    body: (
      <>
        <Points
          items={[
            <Point key="restaurant" lead="Le restaurant :">
              la commande à préparer, sans votre numéro ni votre adresse.
            </Point>,
            <Point key="livreur" lead="Le livreur :">
              pour la commande qu’il apporte, l’adresse, le repère, les indications, la note vocale,
              le numéro à appeler et le montant à encaisser.
            </Point>,
            <Point key="equipe" lead="L’équipe de DJAFAT :">
              ce qu’il faut pour faire marcher le service et vous aider, selon le rôle de chacun.
            </Point>,
            <Point key="prestataires" lead="Nos prestataires :">
              ceux qui hébergent le service, envoient les SMS, les messages WhatsApp et les e-mails,
              fournissent les cartes et transmettent les paiements. Chacun reçoit ce que sa tâche
              demande.
            </Point>,
            <Point key="autorites" lead="Les autorités :">
              quand la loi nous y oblige.
            </Point>,
          ]}
        />
        <Para>DJAFAT ne vend pas vos données et ne les loue pas.</Para>
      </>
    ),
  },
  {
    id: 'lieu',
    title: 'Où sont vos données',
    body: (
      <Para>
        Nos serveurs et certains prestataires peuvent se trouver hors du Tchad. Dans ce cas, nous
        choisissons des prestataires qui protègent les données et nous suivons les règles
        tchadiennes sur leur envoi à l’étranger.
      </Para>
    ),
  },
  {
    id: 'durees',
    title: 'Combien de temps nous les gardons',
    body: (
      <>
        <Para>Nous gardons chaque donnée le temps utile à son usage :</Para>
        <Points
          items={[
            'votre compte et vos adresses, tant que votre compte est ouvert ;',
            'vos commandes, vos paiements et vos réclamations, le temps demandé par les règles comptables et pour répondre à un litige ;',
            'les papiers d’un livreur ou d’un restaurant, tant qu’il travaille avec DJAFAT, puis le temps demandé par la loi.',
          ]}
        />
        <Para>
          Ensuite, les données sont supprimées ou rendues anonymes. Les durées précises seront
          publiées ici avant l’ouverture du service.
        </Para>
      </>
    ),
  },
  {
    id: 'securite',
    title: 'Comment nous les protégeons',
    body: (
      <>
        <Para>
          Les échanges avec le service sont chiffrés. Chaque membre de l’équipe n’a accès qu’à ce
          que son rôle demande, les opérations sensibles exigent une deuxième vérification, et elles
          sont enregistrées.
        </Para>
        <Para>
          Aucun système n’est parfait. Si un incident touchait vos données et présentait un risque
          pour vous, nous vous préviendrions, ainsi que l’autorité compétente, comme la loi le
          prévoit.
        </Para>
        <Para>
          Vous les protégez aussi : ne donnez à personne votre mot de passe ni les codes que vous
          recevez.
        </Para>
      </>
    ),
  },
  {
    id: 'appareil',
    title: 'Dans votre navigateur et sur votre téléphone',
    body: (
      <>
        <Para>
          Le site garde dans votre navigateur ce qu’il lui faut pour marcher : votre session, votre
          panier, vos préférences et le fait que cet appareil est reconnu. Il n’utilise pas de
          traceur publicitaire. Vous pouvez effacer ces informations dans les réglages de votre
          navigateur ; il faudra alors vous reconnecter.
        </Para>
        <Para>
          Les cartes viennent d’un service extérieur. Pour les afficher, votre appareil lui envoie
          son adresse IP et la zone à montrer.
        </Para>
        <Para>
          Votre position, votre micro et les notifications ne sont utilisés que si vous l’acceptez,
          au moment où ils servent. Vous pouvez changer d’avis dans les réglages de votre téléphone
          ou de votre navigateur. Sans votre position, un quartier et un repère suffisent.
        </Para>
      </>
    ),
  },
  {
    id: 'droits',
    title: 'Vos droits',
    body: (
      <>
        <Para>Vous pouvez à tout moment :</Para>
        <Points
          items={[
            'savoir quelles données nous avons sur vous, et en demander une copie ;',
            'faire corriger une donnée fausse ou incomplète ;',
            'demander la suppression de vos données ;',
            'vous opposer à un usage, pour une raison qui vous est propre ;',
            'retirer un accord que vous avez donné.',
          ]}
        />
        <Para>
          Vous corrigez vous-même votre profil et vos adresses dans votre compte. Pour le reste,
          écrivez à <EmailLink /> ou depuis la page <Link href="/contact">Contact</Link>, avec le
          numéro ou l’e-mail de votre compte. Nous pouvons vous demander de prouver votre identité,
          pour ne pas donner vos informations à quelqu’un d’autre. Nous répondons dans les meilleurs
          délais.
        </Para>
        <Para>
          Certaines données ne peuvent pas être supprimées tout de suite, par exemple celles que la
          comptabilité ou un litige en cours nous oblige à garder.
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
    title: 'Les mineurs',
    body: (
      <Para>
        Un mineur utilise le service avec l’accord d’un parent ou de son représentant légal. Si vous
        pensez qu’un enfant nous a donné des informations sans cet accord, écrivez-nous : nous les
        supprimerons.
      </Para>
    ),
  },
  {
    id: 'changements',
    title: 'Changements de cette page',
    body: (
      <Para>
        Nous mettons cette page à jour quand le service ou la loi change. La date de la version en
        vigueur figure en haut de la page, et un changement important est annoncé sur le service
        avant de s’appliquer.
      </Para>
    ),
  },
];

/**
 * FEAT-031 (SPEC-031-03 R3): « Confidentialité », linked from the footer. A complete draft
 * (2027-01-01) that DJAFAT's specialists must approve before the service opens (A-08, F-03). It
 * says only what the platform does today: what a restaurant reads of an order
 * (`RestaurantOrderSummary`), when the courier app sends a position (`reportsPosition`), what the
 * cash limit looks at (`scoreCustomerTrust`).
 */
export default function ConfidentialitePage() {
  return (
    <InfoPage
      title="Confidentialité"
      intro="Cette page explique quelles données DJAFAT utilise, pourquoi, qui les voit et comment exercer vos droits. Elle vaut pour le site et pour les applications DJAFAT."
      legal={{ version: '1er janvier 2027', essentials: ESSENTIALS }}
      sections={SECTIONS}
    />
  );
}
