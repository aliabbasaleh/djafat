# feat(admin,restaurant,mobile): version 0.32.0, menus des consoles et onglets du livreur (FEAT-026)

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. La publication distante
(création de la PR sur GitHub) reste une étape humaine ou une intégration
DRAFT (docs/pipeline/draft-integrations.md).
-->

## Objectif

FEAT-026 — phase 1, partie 1 de la refonte de l'interface : les deux consoles ont enfin un menu sur téléphone et
tablette, et l'application livreur passe à quatre onglets. Interfaces seulement : aucune ligne de `apps/api`,
`apps/worker`, `packages/core`, `packages/sdk` ni migration ; les compteurs lisent des routes qui existent déjà.

## Avant / après

|                         | Avant (0.31.1)                                                        | Après (0.32.0)                                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Console restaurant, tél | un seul lien visible (le logo) de 320 à 768 px                        | barre du haut (logo, nom du restaurant, état) ; onglets Commandes, Menu, Historique et « Plus » (les cinq autres pages, la personne, « Déconnexion »)           |
| Console restaurant, PC  | neuf liens en ligne                                                   | colonne étroite de 96 px à 1024 px (protège le tableau des commandes), menu latéral de 256 px dès 1240 px                                                       |
| Console admin           | 13 liens en ligne : pages de 1334 px dans 1024 et 1427 px dans 1366   | bouton « Menu » sous 905 px ; menu latéral rangé par métier (Opérations, Clients, Finance, Réglages) ; aucune page plus large que l'écran                       |
| Ce qui attend           | rien n'est compté                                                     | « Commandes » porte les commandes nouvelles (en direct) ; Demandes, Remboursements, Versements livreurs portent leur nombre, lu avec sa phrase                  |
| État du restaurant      | seulement sur la page Profil                                          | toujours visible, lien vers Profil ; suit « Fermer maintenant » aussitôt                                                                                        |
| Application livreur     | un écran d'accueil avec « Déconnexion », « Gains » et « Mes papiers » | onglets Accueil, Courses, Gains, Profil ; une barre garde la course en vue (nouvelle course et son décompte, livraison en cours) ; colonne de 480 px sur le web |
| Clavier                 | rien pour sauter le menu                                              | « Aller au contenu » d'abord ; les panneaux gardent le focus et le rendent au bouton qui les a ouverts                                                          |

## Specs et critères couverts

Quatre specs, toutes `implemented` : SPEC-026-01@1 (structure commune), SPEC-026-02@2 (restaurant), SPEC-026-03@1
(admin), SPEC-026-04@2 (livreur). Matrice `node scripts/pipeline/check-specs.mjs --matrix FEAT-026` (0 erreur) :
chaque scénario est relié à un test, sauf ceux que la spec marque `[evidence: manual]` (mesurés dans Chrome,
`progress.md`) ou `[evidence: review]` (`review.md`).

| Critères         | Scénarios                                      | Preuve                                                                          |
| ---------------- | ---------------------------------------------- | ------------------------------------------------------------------------------- |
| AC08-AC11        | SPEC-026-01-SC01 à SC09                        | `packages/ui/src/navigation/AppShell.spec.tsx`, `shell-nav.spec.ts`             |
| AC08, AC09       | SPEC-026-01-SC10, SPEC-026-03-SC08, 04-SC09/10 | Chrome, constructions de production, 7 tailles (`progress.md`)                  |
| AC01, AC02, AC05 | SPEC-026-02-SC01 à SC03, SC05                  | `apps/restaurant/src/lib/restaurant-nav.spec.ts`                                |
| AC05             | SPEC-026-02-SC04                               | Chrome : une commande arrive pendant la page Menu, le compteur monte en 1 à 2 s |
| AC12             | SPEC-026-02-SC06                               | revue du diff (`review.md`)                                                     |
| AC03-AC05        | SPEC-026-03-SC01 à SC07                        | `apps/admin/src/lib/admin-nav.spec.ts`                                          |
| AC06, AC07       | SPEC-026-04-SC01 à SC08                        | `apps/courier/lib/tabs.spec.ts`, `tabs-routes.spec.ts`                          |

## Changements d'architecture

- **Kit** (`packages/ui`, couche présentation) : `AppShell` et sa logique pure `shell-nav.ts` ; `Drawer` gagne le côté
  `bottom`. `AppShell` ne lit aucune donnée : chaque console lui passe ses entrées, ses compteurs, son contexte et la
  personne connectée.
- **Icônes** : les dessins Lucide passent de `packages/ui` à `@djafat/tokens/icons` (nouvelle entrée du paquet), pour que
  le web et l'application livreur partagent le même jeu ; 37 icônes, toutes comparées à `lucide` par un test.
- **Consoles** (composition et logique client) : `restaurant-nav.ts`, `restaurant-shell.ts`, `admin-nav.ts` ; les
  layouts remplacent `Header` par `AppShell`. Le contrôle d'accès et le filtre par rôle de l'admin ne changent pas
  (mêmes fonctions de `auth-storage.ts`).
- **Livreur** : groupe d'onglets `(tabs)` d'expo-router, barre d'onglets dessinée (`CourierTabBar`), données partagées
  par l'Accueil et la barre (`courier-live.tsx` : un chargement, un abonnement temps réel) ; nouvelle dépendance
  `react-native-svg` 15.11.2, la version d'Expo SDK 53.
- **Page touchée hors structure** : la page Profil du restaurant signale un changement de nom ou d'état au menu
  (FEAT-026-Q13, quatre lignes).
- **Tests existants adaptés** : les deux `brand-invariants.spec.ts` (FEAT-025) lisaient la propriété `logoHref` de
  l'ancien en-tête ; le même lien s'appelle `homeHref` dans `AppShell`.
- **Exception de lint retirée** : le chargement déplacé de l'accueil du livreur (FU-REACT-01) dépend de `signOut`, stable.
- Aucune entrée de baseline ajoutée ni retirée ; aucune migration.

## Vérifications exécutées

`verify --full`, base de données neuve et isolée (`djafat_s067`), Redis 11, fournisseurs simulés, `NODE_ENV` retiré :
voir `verification.md` (rapport collé dans `review.md`). Aucun nouvel échec ; « NOT all green » parce que la suite
E2E n'existe pas encore (indisponible, comme pour chaque PR).

Dans Chrome, sur les constructions de production de la branche (environnement privé) : 20 pages × 7 tailles, la
largeur du document égale la fenêtre partout ; le clavier et les panneaux ; les compteurs ; une commande arrivant
pendant la page Menu ; « Fermer maintenant » ; les rôles support et finance ; les quatre onglets du livreur, une offre
réelle et une livraison. Détails : `progress.md`, « Vérification visuelle ».

## Captures

`assets/exec-*.png` (21), face aux maquettes faisant foi `navigation-attendu-telephone.png` (VIS03),
`-tablette.png` (VIS04), `-ordinateur.png` (VIS05) et `-livreur.png` (VIS06). Écart gardé : le repère de l'onglet
Accueil est un point, la maquette montre « 1 » (FEAT-026-Q15).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide.

## Risques, exceptions, migrations, limites

- Pas de migration ; aucun changement de l'API ni de ses contrats.
- Non essayé sur de vrais téléphones : l'application livreur seulement dans sa construction web ; l'annonce de la barre
  par VoiceOver (iOS) n'a pas pu être écoutée. À faire avant la mise en ligne de l'application.
- La page des commandes du restaurant garde son propre abonnement temps réel ; le menu en ouvre un second dans le même
  onglet (FEAT-026-Q03), à réunir en phase 4.
- Le compteur des demandes lit la file des restaurants entière pour en garder deux nombres : une route de comptage est
  sur la liste du backend (propriétaire du dépôt).
- Construire en local après avoir changé `packages/ui` : supprimer le `.next` de l'application avant `next build`
  (son cache gardait l'ancien kit). La CI et le serveur construisent à neuf.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
