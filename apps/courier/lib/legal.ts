/**
 * FEAT-053 (SPEC-053-02 R1, R6): what a courier reads before signing up, and again under « Profil ».
 * Only a courier's matters: the customers' terms are on the site, the restaurants' in their console.
 * The texts state what the app does today; an amount or a delay that a screen shows is not copied
 * here, the text says where to read it. What DJAFAT settles with each courier (status, pay) is the
 * contract's. DJAFAT's lawyers still have to read them (docs/PLAN-DE-SUIVI.md, F-03, A-08).
 */
export type LegalDoc = 'terms' | 'privacy';

export type LegalBlock =
  | string
  | { readonly points: readonly string[] }
  /** What is compared line by line: a name, then its text. */
  | { readonly facts: ReadonlyArray<{ readonly name: string; readonly text: string }> };

export interface LegalArticle {
  readonly title: string;
  /** The rule in a sentence: who reads only that has read the article. */
  readonly rule: string;
  readonly body?: readonly LegalBlock[];
}

export interface LegalText {
  readonly title: string;
  readonly lede: string;
  /** The version a courier accepts. To change with the text. */
  readonly version: string;
  readonly articles: readonly LegalArticle[];
}

const TERMS: LegalText = {
  title: 'Conditions d’utilisation',
  lede: 'Ce qui vous engage, et ce qui nous engage, quand vous livrez avec DJAFAT.',
  version: '1er janvier 2027',
  articles: [
    {
      title: 'Votre place',
      rule: 'Vous allez chercher les repas aux restaurants et vous les remettez aux clients, à N’Djamena.',
      body: [
        'Votre contrat avec DJAFAT fixe votre statut et votre rémunération. S’il dit autre chose que ce texte, c’est lui qui compte.',
      ],
    },
    {
      title: 'Votre dossier',
      rule: 'Il faut avoir au moins 18 ans et des papiers vrais, à votre nom et valables.',
      body: [
        {
          facts: [
            {
              name: 'À pied, à vélo',
              text: 'Une photo de votre visage et votre pièce d’identité.',
            },
            {
              name: 'À moto, en voiture',
              text: 'En plus : le permis, la carte grise, l’assurance et une photo de la plaque.',
            },
          ],
        },
        'DJAFAT contrôle le dossier avant votre première course. Un papier qui expire ou qui change se remplace dans « Profil », « Mes papiers ».',
      ],
    },
    {
      title: 'Votre compte',
      rule: 'Vous livrez vous-même : personne ne prend votre place ni votre téléphone.',
      body: [
        'Gardez votre mot de passe et vos codes pour vous. DJAFAT ne vous les demande jamais.',
      ],
    },
    {
      title: 'Les offres',
      rule: 'Vous choisissez quand vous êtes en ligne, et vous acceptez ou refusez chaque course.',
      body: [
        'L’offre montre le trajet et ce que vous gagnez. Une offre refusée, ou laissée sans réponse jusqu’à la fin du compte à rebours, va à un autre livreur.',
        'Une course acceptée, en revanche, se termine. Un empêchement ? Prévenez tout de suite le restaurant et DJAFAT.',
      ],
    },
    {
      title: 'La course',
      rule: 'Le repas arrive fermé, complet, par le chemin le plus direct.',
      body: [
        {
          points: [
            'Au restaurant, comparez le numéro de la commande avant de partir.',
            'Le sac reste fermé. Vous ne goûtez rien, vous ne remplacez rien.',
            'À la porte, encaissez si l’écran le demande, remettez le repas, puis demandez le code au client : ce code prouve la livraison.',
            'Client injoignable ou adresse introuvable ? Touchez « Signaler un problème » avant de repartir.',
          ],
        },
      ],
    },
    {
      title: 'Les espèces',
      rule: 'L’argent que vous encaissez appartient à la commande, pas à vos gains : vous le reversez à DJAFAT.',
      body: [
        {
          points: [
            'Demandez le montant écrit à l’écran. Aucun supplément, même pour une longue route.',
            'Reversez par mobile money, comme « Gains » l’explique.',
            'Au plafond affiché dans « Gains », les offres s’arrêtent, le temps que DJAFAT enregistre votre versement.',
            'Ce qui n’est pas reversé est retiré de vos gains avant leur paiement.',
          ],
        },
      ],
    },
    {
      title: 'Vos gains',
      rule: 'Chaque course livrée ajoute son montant dans « Gains ».',
      body: [
        'Ils partent sur votre numéro Mobile Money, chaque lundi ou à votre demande. Le minimum et les frais d’un retrait sont écrits au même endroit.',
      ],
    },
    {
      title: 'Sur la route',
      rule: 'Aucune livraison ne vaut un accident.',
      body: [
        {
          points: [
            'Respectez le code de la route. À moto, portez un casque.',
            'Arrêtez-vous pour lire l’écran ou pour téléphoner.',
            'Roulez avec un véhicule en bon état et assuré.',
            'Un endroit vous paraît dangereux ? N’y allez pas et appelez-nous.',
            'En cas d’accident, appelez d’abord les secours, puis DJAFAT.',
          ],
        },
      ],
    },
    {
      title: 'Avec les clients et les restaurants',
      rule: 'Vous portez le nom de DJAFAT : soyez poli, même quand l’autre ne l’est pas.',
      body: [
        'L’adresse, la note vocale et le numéro d’un client servent à cette livraison et à rien d’autre. Ne les gardez pas, ne les donnez à personne.',
      ],
    },
    {
      title: 'Quand DJAFAT arrête un compte',
      rule: 'Faux papiers, argent gardé, violence, menace ou fraude : le compte peut être suspendu, puis fermé.',
      body: [
        'Vous pouvez demander la raison et donner votre version. Ce que vous avez gagné vous est payé, moins les espèces encore sur vous.',
      ],
    },
    {
      title: 'Si ce texte change, si nous ne sommes pas d’accord',
      rule: 'Une règle nouvelle et importante vous est annoncée avant de commencer.',
      body: [
        'Le droit tchadien s’applique. Un désaccord se parle d’abord avec l’équipe ; sinon, les tribunaux compétents du Tchad décident.',
      ],
    },
  ],
};

const PRIVACY: LegalText = {
  title: 'Confidentialité',
  lede: 'Ce que DJAFAT sait de vous quand vous livrez, pourquoi, et qui le voit.',
  version: '1er janvier 2027',
  articles: [
    {
      title: 'Votre position',
      rule: 'Elle part vers DJAFAT quand vous êtes en ligne ou en course. « Hors ligne », elle s’arrête.',
      body: [
        'Elle sert à vous proposer les courses proches et à montrer au client où en est son repas. Nous gardons la dernière position reçue, pas votre trajet.',
      ],
    },
    {
      title: 'Ce que nous gardons',
      rule: 'Ce qu’il faut pour savoir qui livre, vous payer et vous joindre.',
      body: [
        {
          facts: [
            {
              name: 'Votre dossier',
              text: 'Nom, numéro, e-mail, date de naissance, quartier, véhicule, photo du visage et papiers. Tant que vous livrez avec DJAFAT, puis le temps que demande la loi.',
            },
            {
              name: 'Un proche à prévenir',
              text: 'Son nom et son numéro, pour un accident. Dites-lui que vous nous les avez donnés.',
            },
            {
              name: 'Vos courses',
              text: 'Les offres, les étapes, les heures et les problèmes signalés, pour répondre à une réclamation.',
            },
            {
              name: 'Votre argent',
              text: 'Les gains, les espèces encaissées et reversées, votre numéro Mobile Money. Le temps demandé par les règles comptables.',
            },
            {
              name: 'Vos connexions',
              text: 'Les appareils, l’adresse IP et les dates, pour protéger votre compte.',
            },
          ],
        },
      ],
    },
    {
      title: 'Qui voit quoi',
      rule: 'Vos papiers ne sont montrés ni aux clients ni aux restaurants.',
      body: [
        {
          facts: [
            {
              name: 'Le client',
              text: 'Votre position sur la carte pendant qu’il attend, et votre numéro si vous l’appelez.',
            },
            {
              name: 'Le restaurant',
              text: 'Sa console ne lui montre ni votre nom ni votre numéro.',
            },
            {
              name: 'L’équipe de DJAFAT',
              text: 'Votre dossier, vos courses et vos comptes, selon le rôle de chacun.',
            },
            {
              name: 'Nos prestataires',
              text: 'Ceux qui hébergent le service, envoient les messages, fournissent les cartes et transmettent l’argent : ce que leur tâche demande.',
            },
            { name: 'Les autorités', text: 'Ce que la loi nous oblige à leur donner.' },
          ],
        },
        'DJAFAT ne vend pas vos informations et ne les loue pas.',
      ],
    },
    {
      title: 'Sur votre téléphone',
      rule: 'L’application demande la position pour les courses, l’appareil photo et les photos pour vos papiers. Jamais le micro.',
      body: [
        'Vous changez ces accords dans les réglages du téléphone. Sans la position, vous ne recevez pas d’offre. L’application garde aussi votre connexion, jusqu’à « Déconnexion ».',
      ],
    },
    {
      title: 'Vos droits',
      rule: 'Vous pouvez voir vos informations, les corriger, les faire supprimer ou refuser un usage.',
      body: [
        'Vos papiers et votre numéro Mobile Money se changent dans l’application. Pour le reste, écrivez à DJAFAT depuis « Profil » : nous vérifions que c’est bien vous, puis nous répondons.',
        'Les comptes et les documents que la loi impose de garder ne s’effacent pas tout de suite. Si notre réponse ne vous va pas, vous pouvez saisir l’autorité chargée de la protection des données personnelles au Tchad.',
      ],
    },
    {
      title: 'Où sont vos informations',
      rule: 'Elles voyagent chiffrées, et chaque membre de l’équipe n’ouvre que ce que son rôle permet.',
      body: [
        'Certains serveurs peuvent être hors du Tchad. Si un incident vous faisait courir un risque, nous vous préviendrions.',
      ],
    },
  ],
};

export const LEGAL: Readonly<Record<LegalDoc, LegalText>> = { terms: TERMS, privacy: PRIVACY };

export const otherDoc = (doc: LegalDoc): LegalDoc => (doc === 'terms' ? 'privacy' : 'terms');

/** French spacing: « : ; ? ! » never start a line, a quote mark never stands alone at its end. */
export const typeset = (text: string): string =>
  text.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0');

/** Every sentence of an article, for the tests and to weigh the two columns. */
export const articleTexts = (article: LegalArticle): readonly string[] => [
  article.title,
  article.rule,
  ...(article.body ?? []).flatMap((block) =>
    typeof block === 'string'
      ? [block]
      : 'points' in block
        ? block.points
        : block.facts.flatMap((fact) => [fact.name, fact.text]),
  ),
];

/** What a title and the space around an article take, in characters: a short article is not free. */
const ARTICLE_SPACE = 200;

/** Where the second column begins on a wide screen: both as long as their order allows. */
export function secondColumnFrom(articles: readonly LegalArticle[]): number {
  const weights = articles.map((article) => ARTICLE_SPACE + articleTexts(article).join('').length);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let best = { from: 0, gap: total };
  let before = 0;
  weights.forEach((weight, index) => {
    before += weight;
    const gap = Math.abs(total - 2 * before);
    if (gap < best.gap) best = { from: index + 1, gap };
  });
  return best.from;
}
