import type { Metadata } from 'next';
import { Heading, PageLink as Link } from '@djafat/ui';
import { ContactDetails } from '@/components/site/ContactDetails';
import { InfoPage, Para, Point, Points, type InfoSection } from '@/components/site/InfoPage';

export const metadata: Metadata = {
  title: "Conditions d'utilisation — DJAFAT",
};

const ESSENTIALS: readonly string[] = [
  'Le total s’affiche avant que vous confirmiez : c’est le montant que vous payez.',
  'Vous pouvez annuler sans frais tant que le restaurant n’a pas commencé la préparation.',
  'Une commande payée d’avance, puis refusée ou annulée avant sa remise au livreur, est remboursée en totalité.',
  'Le code de livraison se donne au livreur, quand la commande est devant vous.',
  'Un plat manque ou n’est pas le bon ? Écrivez-nous vite, avec le numéro de la commande.',
  'DJAFAT ne vous demande jamais votre mot de passe ni votre code secret mobile money.',
];

const SECTIONS: readonly InfoSection[] = [
  {
    id: 'objet',
    title: 'Objet et acceptation',
    body: (
      <>
        <Para>
          DJAFAT est un service de commande et de livraison de repas à N’Djamena. Il réunit des
          clients qui commandent, des restaurants qui préparent et vendent leurs plats, et des
          livreurs qui les apportent. DJAFAT est l’intermédiaire entre eux : il transmet la
          commande, organise le paiement et la livraison, et aide quand quelque chose ne va pas.
        </Para>
        <Para>
          Ces conditions s’appliquent à toute personne qui utilise le site ou les applications
          DJAFAT, avec ou sans compte. Créer un compte ou confirmer une commande vaut acceptation de
          ces conditions. Si vous ne les acceptez pas, n’utilisez pas le service.
        </Para>
        <Para>
          L’usage de vos données personnelles est expliqué dans la page{' '}
          <Link href="/confidentialite">Confidentialité</Link>, qui complète ces conditions.
        </Para>
      </>
    ),
  },
  {
    id: 'definitions',
    title: 'Les mots utilisés',
    body: (
      <Points
        items={[
          <Point key="service" lead="Le service :">
            le site et les applications DJAFAT, et tout ce qui permet d’y commander, de payer,
            d’être livré et d’obtenir de l’aide.
          </Point>,
          <Point key="client" lead="Le client :">
            la personne qui utilise le service pour commander ou recevoir un repas.
          </Point>,
          <Point key="restaurant" lead="Le restaurant :">
            l’établissement qui propose ses plats sur le service, les prépare et les vend.
          </Point>,
          <Point key="livreur" lead="Le livreur :">
            la personne qui prend la commande au restaurant et la remet au client.
          </Point>,
          <Point key="commande" lead="La commande :">
            les plats choisis dans un restaurant, leur livraison et le total à payer.
          </Point>,
          <Point key="code" lead="Le code de livraison :">
            le code affiché sur la page de la commande, qui prouve que le repas a bien été remis.
          </Point>,
        ]}
      />
    ),
  },
  {
    id: 'compte',
    title: 'Votre compte',
    body: (
      <>
        <Para>
          Vous pouvez regarder les restaurants et les plats sans compte. Pour commander, il en faut
          un, et vous vous engagez sur quatre points :
        </Para>
        <Points
          items={[
            'Vous avez l’âge et la capacité de vous engager selon la loi. Un mineur utilise le service avec l’accord et sous la responsabilité d’un parent ou de son représentant légal.',
            'Vous avez un seul compte, avec votre adresse e-mail et votre numéro de téléphone.',
            'Vos informations sont exactes et à jour, surtout votre numéro : c’est lui que le livreur appelle.',
            'Vous gardez secrets votre mot de passe et les codes reçus par SMS, WhatsApp ou e-mail.',
          ]}
        />
        <Para>
          Ce qui est fait depuis votre compte est considéré comme fait par vous, sauf preuve
          contraire. Si vous pensez que quelqu’un d’autre l’utilise, changez votre mot de passe et
          prévenez-nous sans attendre.
        </Para>
        <Para>
          Nous vous envoyons les messages nécessaires au service, comme les codes et les étapes de
          vos commandes, par SMS, WhatsApp, e-mail ou notification.
        </Para>
        <Para>
          Vous pouvez demander la fermeture de votre compte à tout moment, en nous écrivant. Les
          commandes en cours vont à leur terme, et les sommes dues de part et d’autre restent dues.
        </Para>
      </>
    ),
  },
  {
    id: 'commande',
    title: 'Passer une commande',
    body: (
      <>
        <Points
          ordered
          items={[
            'Choisissez vos plats dans un restaurant ouvert. Une commande porte sur un seul restaurant.',
            'Indiquez où livrer : le quartier, un repère et un numéro joignable.',
            'Vérifiez le récapitulatif : les plats, les options, les frais de livraison et le total.',
            'Choisissez le moyen de paiement, puis confirmez.',
          ]}
        />
        <Para>
          La confirmation vous engage à payer la commande. La vente est conclue quand le restaurant
          l’accepte. Il peut la refuser, par exemple si un plat n’est plus disponible. Il peut aussi
          demander un montant minimum, affiché avant la confirmation.
        </Para>
        <Para>
          Une commande est annulée automatiquement si le restaurant ne la confirme pas à temps, ou
          si le paiement d’avance n’arrive pas à temps.
        </Para>
        <Para>
          Chaque étape s’affiche sur la page de la commande. Les enregistrements du service (heures,
          montants, étapes, code de livraison) servent de preuve, sauf preuve contraire.
        </Para>
      </>
    ),
  },
  {
    id: 'plats',
    title: 'Les plats et les allergies',
    body: (
      <>
        <Para>
          Chaque restaurant est responsable de ses plats : leur composition, leur qualité, leur
          hygiène, leur description, leur prix et leur disponibilité. Les photos donnent une idée du
          plat ; la présentation peut être différente.
        </Para>
        <Para>
          En cas d’allergie, de régime ou d’interdit alimentaire, renseignez-vous sur la composition
          du plat avant de commander. DJAFAT ne peut pas garantir l’absence d’un ingrédient, ni d’un
          contact accidentel en cuisine.
        </Para>
        <Para>
          Une fois remis, le repas est sous votre garde : mangez-le sans tarder ou gardez-le au
          frais.
        </Para>
      </>
    ),
  },
  {
    id: 'prix',
    title: 'Les prix et les frais',
    body: (
      <>
        <Para>Les prix sont affichés en francs CFA. Chaque restaurant fixe ceux de ses plats.</Para>
        <Para>
          Avant de confirmer, vous voyez le sous-total des plats, les frais de livraison et le total
          à payer. Ce total est le montant dû : ni le restaurant ni le livreur ne peuvent vous
          demander un supplément. Si cela arrive, refusez et prévenez-nous.
        </Para>
        <Para>
          Les prix et les frais peuvent changer à tout moment. Une commande confirmée garde ceux qui
          étaient affichés à la confirmation.
        </Para>
      </>
    ),
  },
  {
    id: 'paiement',
    title: 'Le paiement',
    body: (
      <>
        <Para>
          Les moyens de paiement proposés s’affichent au moment de commander. Ils peuvent varier
          d’une commande à l’autre.
        </Para>
        <Points
          items={[
            <Point key="especes" lead="En espèces, à la livraison.">
              Vous payez le livreur quand il vous remet la commande. Préparez si possible le montant
              exact.
            </Point>,
            <Point key="mobile" lead="Par mobile money.">
              Vous envoyez le montant exact au numéro affiché par le service, et à aucun autre. Pour
              un paiement d’avance, la commande part au restaurant quand le paiement est vérifié.
              Votre opérateur peut appliquer ses propres frais.
            </Point>,
          ]}
        />
        <Para>
          Un montant différent ou un transfert vers un autre numéro retarde la commande :
          écrivez-nous, avec le numéro de la transaction. DJAFAT ne vous demande jamais votre code
          secret mobile money.
        </Para>
        <Para>
          Pour limiter les commandes sans suite, le paiement en espèces peut être plafonné ou ne pas
          être proposé, selon l’historique du compte. Un paiement d’avance peut alors être demandé.
        </Para>
      </>
    ),
  },
  {
    id: 'livraison',
    title: 'La livraison',
    body: (
      <>
        <Para>
          DJAFAT livre dans les quartiers desservis de N’Djamena. L’heure annoncée est une
          estimation : la préparation, la circulation, la météo ou la sécurité peuvent la changer.
        </Para>
        <Para>
          L’adresse, le repère et le numéro que vous donnez doivent permettre de vous trouver. Soyez
          présent et joignable. Une autre personne peut recevoir la commande à votre place :
          donnez-lui le code de livraison et, si besoin, de quoi payer.
        </Para>
        <Para>
          À l’arrivée du livreur, vérifiez la commande, payez si ce n’est pas déjà fait, puis donnez
          le code de livraison. Ce code prouve la remise : ne le donnez à personne d’autre, et
          jamais avant d’avoir la commande devant vous.
        </Para>
        <Para>
          Si le livreur ne vous trouve pas et ne peut pas vous joindre, DJAFAT examine la situation
          au cas par cas. Des absences répétées peuvent limiter les moyens de paiement proposés ou
          l’accès au service.
        </Para>
      </>
    ),
  },
  {
    id: 'annulation',
    title: 'Annuler une commande',
    body: (
      <>
        <Para>
          Vous pouvez annuler sans frais, depuis la page de la commande, tant que le restaurant n’a
          pas commencé la préparation.
        </Para>
        <Para>
          Une fois la préparation commencée, vous ne pouvez plus annuler sur le service : les plats
          sont faits pour vous et ne peuvent pas être remis en vente. En cas d’empêchement sérieux,
          écrivez-nous : l’équipe examine votre demande.
        </Para>
        <Para>
          DJAFAT peut aussi annuler une commande pour une raison sérieuse : plat indisponible,
          adresse introuvable, paiement non reçu, soupçon de fraude, danger pour une personne. La
          page de la commande indique alors qu’elle est annulée.
        </Para>
      </>
    ),
  },
  {
    id: 'remboursements',
    title: 'Les remboursements',
    body: (
      <>
        <Para>
          Une commande payée d’avance est remboursée en totalité si le restaurant la refuse, ou si
          elle est annulée avant sa remise au livreur.
        </Para>
        <Para>
          Un paiement par mobile money est remboursé sur le numéro qui a payé. Le délai dépend des
          vérifications et de votre opérateur.
        </Para>
        <Para>
          Une commande à payer en espèces n’est réglée qu’à la livraison : si elle est annulée
          avant, vous ne devez rien.
        </Para>
        <Para>
          Les autres situations, comme un plat manquant ou une livraison qui n’a pas pu se faire,
          sont examinées au cas par cas : voir «{' '}
          <a href="#reclamation">Un problème avec une commande</a> ».
        </Para>
      </>
    ),
  },
  {
    id: 'reclamation',
    title: 'Un problème avec une commande',
    body: (
      <>
        <Para>
          Un plat manque, n’est pas le bon, est renversé ou ne peut pas être mangé ? Prévenez-nous
          le plus vite possible, de préférence le jour même, depuis la page de la commande ou la
          page <Link href="/contact">Contact</Link>. Donnez le numéro de la commande, décrivez le
          problème et joignez une photo si vous le pouvez.
        </Para>
        <Para>
          Nous examinons la réclamation avec le restaurant et le livreur. Selon le cas, la solution
          peut être un remplacement, un remboursement total ou partiel, ou un autre arrangement
          convenu avec vous.
        </Para>
        <Para>Cette démarche ne vous retire aucun des droits que la loi vous donne.</Para>
      </>
    ),
  },
  {
    id: 'regles',
    title: 'Ce que nous attendons de vous',
    body: (
      <>
        <Para>Utilisez le service de bonne foi et avec respect. Il est interdit :</Para>
        <Points
          items={[
            'de donner une fausse identité, une fausse adresse ou un numéro qui n’est pas le vôtre, sauf celui de la personne qui reçoit la commande, avec son accord ;',
            'de commander sans intention de payer ou de recevoir la commande ;',
            'de présenter un faux paiement, ou de contester un paiement de mauvaise foi ;',
            'd’insulter, de menacer, de harceler ou de discriminer un livreur, un restaurant ou un membre de l’équipe ;',
            'd’utiliser le compte d’une autre personne, ou de prêter le vôtre ;',
            'de perturber le service, de contourner ses protections ou d’en copier les données en masse ;',
            'd’utiliser le service pour une activité contraire à la loi.',
          ]}
        />
        <Para>
          Les indications, les photos et les notes vocales que vous envoyez servent à la commande.
          Elles doivent respecter les autres personnes et ne rien contenir d’illégal.
        </Para>
      </>
    ),
  },
  {
    id: 'suspension',
    title: 'Suspension et fermeture d’un compte',
    body: (
      <>
        <Para>
          En cas de manquement sérieux ou répété à ces conditions, de fraude ou de danger pour une
          personne, DJAFAT peut limiter les moyens de paiement, suspendre un compte ou le fermer. La
          mesure est proportionnée aux faits.
        </Para>
        <Para>
          Vous pouvez en demander la raison et donner vos explications depuis la page{' '}
          <Link href="/contact">Contact</Link>. Une suspension n’efface ni les remboursements qui
          vous sont dus, ni les sommes que vous devez.
        </Para>
      </>
    ),
  },
  {
    // The box « J’accepte les conditions d’utilisation » of their two sign-ups opens this page.
    id: 'livreurs-restaurants',
    title: 'Livreurs et restaurants',
    body: (
      <>
        <Para>
          Un livreur ou un restaurant inscrit sur DJAFAT accepte l’ensemble de ces conditions, et
          les règles de cet article. Son contrat avec DJAFAT fixe le reste : commission,
          rémunération, versements.
        </Para>
        <Heading level={3}>Pour tous</Heading>
        <Points
          items={[
            'Les informations et les papiers envoyés sont exacts, valides et à leur nom. DJAFAT les vérifie avant de valider l’inscription, et peut demander leur mise à jour.',
            'Les photos des papiers ne sont visibles que par l’équipe de DJAFAT et par leur propriétaire.',
            'Les informations sur un client servent à sa commande, et à rien d’autre : elles ne sont ni gardées, ni transmises, ni utilisées pour le recontacter.',
            'Chacun respecte les lois de son activité : autorisations, assurances, impôts, règles du travail.',
          ]}
        />
        <Heading level={3}>Les restaurants</Heading>
        <Points
          items={[
            'Ils tiennent à jour leurs horaires, leurs plats, leurs prix et ce qui est disponible.',
            'Ils respectent les règles d’hygiène et décrivent leurs plats avec exactitude.',
            'Ils acceptent ou refusent vite chaque commande, et la remettent complète et bien emballée.',
          ]}
        />
        <Heading level={3}>Les livreurs</Heading>
        <Points
          items={[
            'Ils respectent le code de la route, se protègent et gardent leurs papiers et leur véhicule en règle.',
            'Ils remettent la commande au client, demandent le code de livraison et n’encaissent que le montant affiché.',
            'Ils versent à DJAFAT les espèces encaissées, selon les règles qui leur sont données.',
            'Leur position est utilisée tant qu’ils sont « En ligne » : elle sert à leur proposer des courses et à montrer au client où est sa commande.',
          ]}
        />
      </>
    ),
  },
  {
    id: 'responsabilites',
    title: 'Les responsabilités de chacun',
    body: (
      <>
        <Para>
          DJAFAT répond du fonctionnement du service : transmettre la commande, vérifier les
          paiements, organiser la livraison et vous aider. Le restaurant répond des plats qu’il
          prépare et vend. Le livreur répond du transport et de la remise. Quel que soit le
          problème, vous vous adressez à DJAFAT, qui fait le lien.
        </Para>
        <Para>
          Nous faisons le nécessaire pour que le service soit sûr et disponible, sans pouvoir le
          garantir à chaque instant : une coupure de réseau ou d’électricité, une panne ou une
          maintenance peuvent l’interrompre.
        </Para>
        <Para>
          Les services d’autres entreprises utilisés avec DJAFAT, comme WhatsApp, le mobile money ou
          les cartes, suivent leurs propres conditions.
        </Para>
        <Para>
          Personne n’est responsable d’un retard ou d’un empêchement causé par un événement qu’il ne
          pouvait ni prévoir ni éviter : intempéries, inondations, troubles, décision d’une
          autorité, panne générale des réseaux.
        </Para>
        <Para>
          Rien dans ces conditions ne limite un droit ou une responsabilité que la loi ne permet pas
          de limiter.
        </Para>
      </>
    ),
  },
  {
    id: 'contenus',
    title: 'Marque et contenus',
    body: (
      <Para>
        Le nom, le logo, les textes, les dessins et les programmes de DJAFAT sont protégés. Vous les
        utilisez pour vos commandes ; tout autre usage demande notre accord écrit. Les noms, les
        marques et les photos des restaurants appartiennent à leurs propriétaires.
      </Para>
    ),
  },
  {
    id: 'changements',
    title: 'Changements du service et de ces conditions',
    body: (
      <>
        <Para>
          Le service évolue : DJAFAT peut ajouter, modifier ou arrêter une fonction. Ces conditions
          peuvent changer aussi. La date de la version en vigueur figure en haut de la page, et un
          changement important est annoncé sur le service avant de s’appliquer.
        </Para>
        <Para>
          Une commande reste soumise aux conditions en vigueur le jour où elle a été passée.
        </Para>
      </>
    ),
  },
  {
    id: 'droit',
    title: 'Loi applicable et désaccords',
    body: (
      <>
        <Para>Ces conditions sont soumises au droit tchadien.</Para>
        <Para>
          En cas de désaccord, écrivez-nous d’abord : nous cherchons avec vous une solution à
          l’amiable. À défaut, le litige est porté devant les tribunaux compétents du Tchad.
        </Para>
        <Para>
          Si un article de ces conditions est jugé non valable, les autres continuent de
          s’appliquer. Le fait de ne pas appliquer une règle ne vaut pas renonciation à l’appliquer
          plus tard.
        </Para>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Nous contacter',
    body: (
      <>
        <Para>
          Pour toute question sur ces conditions, une commande ou votre compte, voici comment nous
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
];

/**
 * « Conditions d'utilisation » (FEAT-022-Q05): the page the sign-up boxes of the couriers and the
 * restaurants link to, the line under « Créer mon compte » and « Commander » (`TermsNotice`), and the
 * footer's. A complete draft (2027-01-01) that DJAFAT's specialists must approve before the service
 * opens (A-08, F-03): it states only what the service does today and says « au cas par cas » where
 * DJAFAT has not decided yet (A-15, A-16, A-17). The date of acceptance is kept with each courier and
 * restaurant application.
 */
export default function ConditionsPage() {
  return (
    <InfoPage
      title="Conditions d’utilisation"
      intro="Ces conditions fixent les règles entre vous et DJAFAT quand vous utilisez le site ou les applications, et quand vous passez une commande. Prenez le temps de les lire avant de commander."
      legal={{ version: '1er janvier 2027', essentials: ESSENTIALS }}
      sections={SECTIONS}
    />
  );
}
