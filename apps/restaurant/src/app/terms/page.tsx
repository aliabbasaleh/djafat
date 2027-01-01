import type { Metadata } from 'next';
import { SUPPORT_EMAIL } from '@djafat/sdk';
import { Facts, Para, Points, type LegalArticle } from '@djafat/ui';
import { LegalFrame } from '@/components/LegalFrame';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/signup';

export const metadata: Metadata = {
  title: 'Conditions d’utilisation — DJAFAT Restaurant',
};

const ARTICLES: readonly LegalArticle[] = [
  {
    id: 'roles',
    title: 'Ce que fait chacun',
    rule: 'Vous cuisinez et vous vendez vos plats. DJAFAT apporte les commandes, encaisse et trouve le livreur.',
    body: (
      <Para>
        Votre contrat avec DJAFAT fixe la commission et le rythme des versements. S’il dit autre
        chose que ce texte, c’est lui qui compte.
      </Para>
    ),
  },
  {
    id: 'ouverture',
    title: 'Ouvrir votre restaurant',
    rule: 'Aucun client ne voit votre restaurant avant que DJAFAT ait validé votre dossier.',
    body: (
      <>
        <Points
          items={[
            'Vous dirigez ce restaurant, ou vous avez le droit de l’engager.',
            'Le registre et la pièce d’identité sont vrais, lisibles et à jour.',
            'L’adresse et le point sur la carte mènent à votre porte : le livreur s’y fie.',
            'Le logo et les photos sont à vous, ou vous avez le droit de les montrer.',
          ]}
        />
        <Para>
          Un papier ou un numéro change ? Corrigez-le dans la console ; DJAFAT vérifie avant que le
          nouveau serve.
        </Para>
      </>
    ),
  },
  {
    id: 'menu',
    title: 'Votre menu',
    rule: 'Le client reçoit ce que le menu annonce, au prix du menu.',
    body: (
      <>
        <Points
          items={[
            'Vous fixez vos prix. Un nouveau prix vaut pour les commandes suivantes, jamais pour une commande déjà passée.',
            'Le nom, la description et la photo montrent le plat que vous servez vraiment.',
            'Dites ce qui peut rendre quelqu’un malade : arachide, poisson, lait, œuf.',
            'Un plat est épuisé ? Rendez-le indisponible tout de suite.',
          ]}
        />
        <Para>
          Chaque plat se range dans une catégorie de la liste de DJAFAT, la même pour tous les
          restaurants. Il en manque une ? Demandez-la-nous.
        </Para>
      </>
    ),
  },
  {
    id: 'commandes',
    title: 'Les commandes',
    rule: 'Accepter une commande, c’est s’engager à la préparer.',
    body: (
      <>
        <Facts
          items={[
            {
              name: 'Nouvelle',
              text: 'Acceptez-la ou refusez-la, avec la raison. Sans réponse, elle finit par s’annuler.',
            },
            {
              name: 'Acceptée',
              text: 'Elle ne se refuse plus dans la console. Un empêchement ? Appelez DJAFAT avant le passage du livreur.',
            },
            {
              name: 'Prête',
              text: 'Touchez « Marquer prête » quand elle l’est vraiment. Remettez-la au livreur après avoir comparé le numéro.',
            },
          ]}
        />
        <Para>
          Vous ne pouvez plus suivre ? Le propriétaire met le restaurant en pause avec
          l’interrupteur « Ouvert ». Des horaires justes évitent des clients déçus.
        </Para>
      </>
    ),
  },
  {
    id: 'hygiene',
    title: 'La cuisine et l’emballage',
    rule: 'Vous répondez de ce qui sort de votre cuisine.',
    body: (
      <Para>
        Vous respectez les règles d’hygiène et vous avez les autorisations que la loi demande. Le
        repas part chaud ou froid comme il se doit, dans un emballage propre et fermé qui supporte
        un trajet à moto.
      </Para>
    ),
  },
  {
    id: 'plaintes',
    title: 'Quand un client se plaint',
    rule: 'DJAFAT répond au client et regarde les faits avec vous.',
    body: (
      <Para>
        Plat oublié, mauvais plat, repas gâté : dites-nous vite ce qui s’est passé, avec une photo
        si vous en avez une. Celui qui a causé l’erreur peut avoir à supporter le remboursement.
      </Para>
    ),
  },
  {
    id: 'argent',
    title: 'Votre argent',
    rule: 'La commission se calcule sur le prix des plats, pas sur la livraison.',
    body: (
      <>
        <Para>
          « Relevé » montre ce qui est disponible et ce qui attend encore. Le versement part sur le
          numéro Mobile Money de « Papiers ».
        </Para>
        <Para>
          Vous ne demandez rien de plus au client ni au livreur. Vos impôts et vos taxes restent à
          votre charge.
        </Para>
      </>
    ),
  },
  {
    id: 'equipe',
    title: 'Votre équipe',
    rule: 'Ce qui est fait avec un compte de votre restaurant est fait en votre nom.',
    body: (
      <Para>
        Toute l’équipe suit les commandes et le menu ; le propriétaire garde le profil, les
        horaires, la pause et les papiers. À chacun son mot de passe. Quelqu’un s’en va ?
        Prévenez-nous le jour même.
      </Para>
    ),
  },
  {
    id: 'respect',
    title: 'Les clients et les livreurs',
    rule: 'Chaque client est servi comme un client à table, chaque livreur reçu avec respect.',
    body: (
      <Para>
        Aucun client n’est refusé pour son origine, sa religion ou son quartier. Le livreur a un
        endroit où attendre, et ne paie jamais pour prendre une commande.
      </Para>
    ),
  },
  {
    id: 'suspension',
    title: 'Quand DJAFAT ferme un restaurant',
    rule: 'Faux papiers, danger pour la santé, fraude ou commandes laissées sans suite : DJAFAT peut le retirer du service.',
    body: (
      <Para>
        Pour un temps ou pour de bon, selon la gravité. Vous pouvez en demander la raison et
        répondre. Les ventes déjà gagnées vous restent dues, moins ce que vous devez.
      </Para>
    ),
  },
  {
    id: 'droit',
    title: 'Changements et désaccords',
    rule: 'Une nouvelle règle importante vous est annoncée avant de s’appliquer.',
    body: (
      <Para>
        Le droit tchadien s’applique. Parlons-en d’abord ; sans accord, les tribunaux compétents du
        Tchad tranchent.
      </Para>
    ),
  },
];

/**
 * « Conditions d'utilisation » of the restaurants (FEAT-053, SPEC-053-02 R2): what a restaurant and
 * DJAFAT owe each other, and nothing for the customers or the couriers. It states what the console
 * does today; the commission and the payments' rhythm are the contract's. DJAFAT's lawyers still
 * have to read it (docs/PLAN-DE-SUIVI.md, F-03, A-08).
 */
export default function TermsPage() {
  return (
    <LegalFrame
      path={TERMS_PATH}
      lede="Ce qui engage votre restaurant, et ce qui engage DJAFAT, quand vous vendez avec nous."
      articles={ARTICLES}
      closing={
        <>
          Une question ? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. L’usage de vos
          données est expliqué dans <a href={PRIVACY_PATH}>Confidentialité</a>.
        </>
      }
    />
  );
}
