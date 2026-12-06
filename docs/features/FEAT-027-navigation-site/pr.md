# feat(web): version 0.33.0, la barre du site client, le panier sans compte et « Mes commandes » (FEAT-027)

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. La publication distante
(création de la PR sur GitHub) reste une étape humaine ou une intégration
DRAFT (docs/pipeline/draft-integrations.md).
-->

## Objectif

FEAT-027 — phase 1, partie 2 de la refonte de l'interface : le site client a une vraie barre (où livrer, recherche
pendant la frappe, notifications, panier compté), un visiteur remplit son panier sans compte, et le client retrouve ses
commandes sur une page « Mes commandes ». Interfaces seulement : aucune ligne de `apps/api`, `apps/worker` ni
`packages/core`, aucune migration ; le SDK gagne trois fonctions pour des routes qui existent déjà.

## Avant / après

|                      | Avant (0.32.0)                                             | Après (0.33.0)                                                                                                                                                     |
| -------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Barre, téléphone     | logo, « N'Djamena » fixe, « Panier (2) », le prénom        | logo, « Livrer à » + le quartier de l'adresse par défaut (panneau pour en changer), loupe, cloche avec les non lues, panier compté (« Panier, 2 plats »)           |
| Onglets              | Accueil, Restaurants, Panier, Adresses, Profil             | Accueil, Restaurants, Commandes, Compte (allumé aussi sur `/profil` et `/adresses`)                                                                                |
| Barre, ordinateur    | « Mes adresses », « Panier », le prénom ; pas de recherche | une seule barre : « Livrer à », Restaurants, Mes commandes, champ de recherche, cloche, panier, initiales (Mon profil, Mes adresses, Déconnexion)                  |
| Recherche            | mots entiers, à l'envoi : « fat » ne trouve rien           | suggestions dès 2 lettres, sans accents ni majuscules (restaurants, catégories) ; les résultats ajoutent les noms qui contiennent le texte : « fat » → Chez Fatimé |
| Notifications        | aucune dans le site                                        | cloche : les 10 dernières en français, avec restaurant, numéro et heure ; en ouvrir une la marque lue et ouvre la commande                                         |
| Panier d'un visiteur | « Ajouter au panier » et `/panier` envoient vers `/compte` | panier gardé dans le navigateur ; à la connexion, il devient celui du compte (« Votre panier précédent a été remplacé », plats plus proposés nommés)               |
| Commandes            | seulement la page d'une commande, par son lien             | « Mes commandes » : en cours avec « Suivre », passées avec total et « Recommander »                                                                                |
| `/compte` connecté   | renvoyait à l'accueil                                      | page Compte : initiales, nom, numéro, Mes adresses, Mon profil, Conditions d'utilisation, Déconnexion                                                              |
| Page d'un restaurant | logo étiré en bande sur téléphone (`FE-13`)                | logo carré ; « Voir le panier » au-dessus des onglets quand le panier a des plats                                                                                  |

## Specs et critères couverts

Cinq specs, toutes `implemented` : SPEC-027-01@1 (barre, onglets, Compte), SPEC-027-02@2 (recherche), SPEC-027-03@1
(cloche), SPEC-027-04@3 (panier sans compte, « Voir le panier »), SPEC-027-05@1 (« Mes commandes », `FE-13`). Matrice
`node scripts/pipeline/check-specs.mjs --matrix FEAT-027` (0 erreur) : les 33 scénarios sont reliés à un test, sauf
SPEC-027-01-SC09 et SPEC-027-05-SC06 (mesurés dans Chrome, `progress.md`) et SPEC-027-05-SC07 (revue : aucun fichier
backend). Critères FEAT-027-AC01 à AC12 tous couverts.

## Changements d'architecture

- **Kit** (`packages/ui`, présentation) : `MobileNav` accepte `activePaths` (d'autres pages allument un onglet),
  `Popover` un `label` (nom de son panneau), `useOverlay` est exporté. Tout est facultatif : rien ne change ailleurs.
- **Jetons** : cinq icônes Lucide (`bell`, `chevron-down`, `arrow-left`, `tag`, `plus`), comparées à `lucide` par le
  test des icônes.
- **SDK** (client) : `notifications.list`, `unreadCount`, `markRead`, sur les routes existantes.
- **Site** (`apps/web`) : la barre et ses parties dans `components/site/` (présentation) ; la logique pure dans `lib/`
  (recherche sans accents, catalogue, textes des notifications, panier du navigateur et son passage au compte,
  « Recommander », commandes en cours ou passées), testée sans React ; `CartIndicator` devient un bouton compté ;
  pages `/commandes` (nouvelle), `/compte`, `/panier`, `/restaurants`, formulaire d'un plat ; `/adresses?ajout=1`
  ouvre le formulaire d'ajout (quatre lignes).
- **Tests de composants** : `jsdom`, Testing Library (dépendances de développement de `apps/web`, versions du kit) ; un
  faux API partagé (`src/test/fake-api.ts`).
- Aucune entrée de baseline ajoutée ni retirée ; aucune migration ; aucun test existant affaibli.

## Vérifications exécutées

`verify --full`, base de données neuve et isolée (`djafat_s067`), Redis 11, fournisseurs simulés, `NODE_ENV` retiré :
voir `verification.md` (rapport collé dans `review.md`). Aucun nouvel échec ; « NOT all green » parce que la suite
E2E n'existe pas encore (indisponible, comme pour chaque PR). `test:int` (75 s) passe sur la base neuve.

Dans Chrome, sur la construction de production de la branche (environnement privé) : 19 pages × 7 tailles, en visiteur
puis connectée — largeur du document = fenêtre partout, fin de page visible au-dessus des onglets et de « Voir le
panier », aucune erreur ; la recherche, la cloche, « Livrer à », le panier d'un visiteur et son passage au compte,
« Recommander », le clavier. Détails : `progress.md`, « Vérification visuelle ».

## Captures

`assets/exec-*.png` (16), face aux maquettes faisant foi `navigation-site-attendu-telephone-1.png` (VIS03),
`-telephone-2.png` (VIS04) et `-ordinateur.png` (VIS05). Écart gardé : « Acceptée » en orange foncé (5,9:1) plutôt que
l'orange de la maquette (4,4:1, sous le minimum de 4,5:1).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide.

## Risques, exceptions, migrations, limites

- Pas de migration ; aucun changement de l'API ni de ses contrats.
- Pas essayé sur un vrai téléphone ni avec un lecteur d'écran. Dans Chrome, la session a été ouverte par l'API avant
  `/compte?redirect=%2Fpanier` : le formulaire de connexion (inchangé) n'a pas été rempli.
- Le passage du panier au compte et « Recommander » font une demande par plat : une route unique est sur la liste du
  backend (propriétaire du dépôt), avec le nom du restaurant dans `GET /orders/mine`, les textes des notifications et la
  recherche par début de mot (`API-03`).
- Une recherche lit toute la liste des restaurants côté serveur pour les noms : bien pour le catalogue d'aujourd'hui, à
  revoir quand l'API cherchera par début de mot.
- Construire en local après avoir changé `packages/ui` : supprimer le `.next` du site avant `next build`. La CI et le
  serveur construisent à neuf.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
