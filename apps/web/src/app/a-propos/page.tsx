import type { Metadata } from 'next';
import { InfoPage, Para, Point, Points, type InfoSection } from '@/components/site/InfoPage';

export const metadata: Metadata = {
  title: 'À propos — DJAFAT',
};

const SECTIONS: readonly InfoSection[] = [
  {
    id: 'pourquoi',
    title: 'Pourquoi DJAFAT',
    body: (
      <>
        <Para>
          Se faire livrer un bon repas devrait être simple, même sans adresse précise, avec un petit
          téléphone ou un réseau lent. DJAFAT est pensé pour cela, ici, à N’Djamena : un quartier et
          un repère suffisent pour trouver votre porte, vous payez comme vous en avez l’habitude, et
          une personne vous répond quand quelque chose ne va pas.
        </Para>
        <Para>
          Chaque commande fait travailler une cuisine de la ville et la personne qui vous apporte
          votre repas.
        </Para>
      </>
    ),
  },
  {
    id: 'comment',
    title: 'Comment ça marche',
    body: (
      <Points
        ordered
        items={[
          <Point key="choisir" lead="Choisissez.">
            Parcourez les restaurants et composez votre repas. Les prix, les frais de livraison et
            le total s’affichent avant la confirmation.
          </Point>,
          <Point key="adresse" lead="Dites où livrer.">
            Votre quartier, un repère connu et un numéro joignable.
          </Point>,
          <Point key="payer" lead="Payez à votre façon.">
            En espèces à la livraison ou par mobile money, selon ce qui est proposé.
          </Point>,
          <Point key="suivre" lead="Suivez la commande.">
            Le restaurant la prépare, un livreur la prend, et vous voyez où il est sur la carte.
          </Point>,
          <Point key="recevoir" lead="Recevez-la.">
            Vérifiez votre repas, puis donnez votre code de livraison au livreur.
          </Point>,
        ]}
      />
    ),
  },
  {
    id: 'engagements',
    title: 'Nos engagements',
    body: (
      <Points
        items={[
          <Point key="prix" lead="Des prix clairs.">
            Vous connaissez le total avant de confirmer, et c’est ce que vous payez.
          </Point>,
          <Point key="verifies" lead="Des partenaires vérifiés.">
            Les papiers des restaurants et des livreurs sont contrôlés avant leur première commande.
          </Point>,
          <Point key="remise" lead="Une remise sûre.">
            Le code de livraison confirme que la commande est arrivée chez la bonne personne.
          </Point>,
          <Point key="aide" lead="Une aide joignable.">
            Notre équipe répond sur WhatsApp, par téléphone et par e-mail.
          </Point>,
          <Point key="donnees" lead="Le respect de vos données.">
            Nous les utilisons pour vous servir, et nous ne les vendons pas.
          </Point>,
          <Point key="tous" lead="Un service pour tous.">
            Le site se lit sur un petit écran, avec un réseau lent ou un lecteur d’écran.
          </Point>,
        ]}
      />
    ),
  },
  {
    id: 'parler',
    title: 'Nous parler',
    body: (
      <Para>
        Une question, une idée, un reproche ? La page « Contact », en bas de chaque page du site,
        donne nos numéros et notre adresse e-mail. Vos remarques nous aident à faire mieux.
      </Para>
    ),
  },
];

/**
 * FEAT-031 (SPEC-031-03 R3): « À propos », linked from the footer — what
 * DJAFAT is. FEAT-045 (SPEC-045-01 R1): no longer the ways to work with it —
 * the site speaks to customers; couriers and restaurants sign up from their
 * own app and console. A draft to approve (F-03): no history, figure or name
 * that DJAFAT has not given.
 */
export default function AProposPage() {
  return (
    <InfoPage
      title="À propos"
      intro="DJAFAT livre les repas des restaurants de N’Djamena. Vous choisissez vos plats, vous payez en espèces à la livraison ou par mobile money, et vous suivez votre commande jusqu’à votre porte."
      sections={SECTIONS}
    />
  );
}
