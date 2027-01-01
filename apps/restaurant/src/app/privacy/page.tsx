import type { Metadata } from 'next';
import { SUPPORT_EMAIL } from '@djafat/sdk';
import { Facts, Para, type LegalArticle } from '@djafat/ui';
import { LegalFrame } from '@/components/LegalFrame';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/signup';

export const metadata: Metadata = {
  title: 'Confidentialité — DJAFAT Restaurant',
};

const ARTICLES: readonly LegalArticle[] = [
  {
    id: 'public',
    title: 'Ce que tout le monde voit',
    rule: 'La page de votre restaurant est publique : elle est faite pour être vue.',
    body: (
      <Para>
        Son nom, son logo, sa couverture, son adresse, ses horaires et son menu, avec les photos et
        les prix. N’y mettez ni numéro personnel, ni photo de quelqu’un qui n’a pas dit oui.
      </Para>
    ),
  },
  {
    id: 'prive',
    title: 'Ce qui reste entre nous',
    rule: 'Vos papiers et vos ventes ne sont montrés ni aux clients, ni aux livreurs, ni aux autres restaurants.',
    body: (
      <>
        <Facts
          items={[
            {
              name: 'Votre dossier',
              text: 'Le registre, la pièce d’identité du propriétaire, le numéro Mobile Money.',
              details: [
                { label: 'Pourquoi', text: 'Savoir avec qui nous travaillons et vous payer.' },
                {
                  label: 'Durée',
                  text: 'Tant que vous vendez avec DJAFAT, puis le temps que demande la loi.',
                },
              ],
            },
            {
              name: 'Les comptes',
              text: 'Le nom, le numéro et l’e-mail du propriétaire et de chaque membre de l’équipe.',
              details: [
                { label: 'Pourquoi', text: 'Ouvrir la console à la bonne personne et la joindre.' },
                { label: 'Durée', text: 'Tant que la personne travaille avec vous.' },
              ],
            },
            {
              name: 'Vos ventes',
              text: 'Les commandes, les refus et leurs raisons, les montants, la commission et les versements.',
              details: [
                { label: 'Pourquoi', text: 'Tenir vos comptes et répondre à une plainte.' },
                { label: 'Durée', text: 'Le temps demandé par les règles comptables.' },
              ],
            },
            {
              name: 'Les connexions',
              text: 'L’appareil, l’adresse IP et la date.',
              details: [
                { label: 'Pourquoi', text: 'Repérer une connexion qui n’est pas la vôtre.' },
                { label: 'Durée', text: 'Tant qu’elles servent à cela.' },
              ],
            },
          ]}
        />
        <Para>DJAFAT ne vend ni ne loue ces informations.</Para>
      </>
    ),
  },
  {
    id: 'clients',
    title: 'Ce que vous savez d’un client, et un livreur de vous',
    rule: 'La console vous montre les plats d’une commande, jamais le numéro ni l’adresse du client.',
    body: (
      <Para>
        Le livreur, lui, reçoit votre nom, votre adresse et votre téléphone pour venir chercher la
        commande. Si un client ou un livreur vous confie une information, elle sert à cette commande
        et ne se garde pas.
      </Para>
    ),
  },
  {
    id: 'acces',
    title: 'Qui y accède chez DJAFAT',
    rule: 'Chaque membre de l’équipe ouvre ce que son rôle demande, et rien d’autre.',
    body: (
      <Para>
        Des prestataires nous aident à héberger la console, à envoyer les messages, à afficher les
        cartes et à verser l’argent ; ils reçoivent ce qu’il leur faut pour cela. Certains serveurs
        peuvent être hors du Tchad. Une autorité reçoit ce que la loi impose de lui donner.
      </Para>
    ),
  },
  {
    id: 'appareil',
    title: 'Sur l’ordinateur ou la tablette du restaurant',
    rule: 'Le navigateur garde votre connexion, le choix du son et les nouvelles des dernières 24 heures.',
    body: (
      <Para>
        Un appareil partagé ? Touchez « Déconnexion » en partant. Sinon, la personne suivante entre
        avec votre compte.
      </Para>
    ),
  },
  {
    id: 'droits',
    title: 'Vos droits',
    rule: 'Le propriétaire et chaque employé peuvent voir leurs informations, les corriger ou les faire supprimer.',
    body: (
      <>
        <Para>
          Le profil et les papiers se corrigent dans la console. Pour une copie, une suppression ou
          un refus, écrivez à{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} style={{ whiteSpace: 'nowrap' }}>
            {SUPPORT_EMAIL}
          </a>{' '}
          avec le nom du restaurant ; nous vérifions d’abord qui écrit.
        </Para>
        <Para>
          Les pièces comptables restent le temps prévu par la loi. L’autorité tchadienne chargée de
          la protection des données personnelles peut être saisie si notre réponse ne suffit pas.
        </Para>
      </>
    ),
  },
  {
    id: 'changements',
    title: 'Un incident, un changement',
    rule: 'Nous vous prévenons si vos informations courent un risque, ou si leur usage change vraiment.',
  },
];

/**
 * « Confidentialité » of the restaurants (FEAT-053, SPEC-053-02 R2): what is public, what is not, and
 * what each side sees of the other — `RestaurantOrderSummary` has no customer, `DeliveryContext` gives
 * the courier the restaurant's name, address and phone. DJAFAT's lawyers still have to read it
 * (docs/PLAN-DE-SUIVI.md, F-03, A-08).
 */
export default function PrivacyPage() {
  return (
    <LegalFrame
      path={PRIVACY_PATH}
      lede="Ce que DJAFAT garde sur votre restaurant et votre équipe, et ce que chacun en voit."
      articles={ARTICLES}
      closing={
        <>
          Ce que vous et nous devons faire est écrit dans les{' '}
          <a href={TERMS_PATH}>Conditions d’utilisation</a>.
        </>
      }
    />
  );
}
