# FEAT-027 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                      |
| ----------------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-05 | code actuel lu ; site capturé (VIS01, VIS02) ; maquettes sur les vrais écrans (VIS03 à VIS05)              |
| Specs                   | fait   | 2026-12-05 | SPEC-027-01 (barre, onglets, Compte) à -05 (« Mes commandes ») ; confirmées « yes build it »               |
| Grill-me                | fait   | 2026-12-06 | aucune question bloquante ; FEAT-027-Q01 à Q16, puis Q17 à Q19 vues en construisant                        |
| Brief                   | fait   | 2026-12-06 | specs épinglées : 01@1, 02@2, 03@1, 04@3, 05@1                                                             |
| Tests dérivés des specs | fait   | 2026-12-06 | 81 nouveaux tests citant les scénarios (logique 37, composants 42, SDK 1, kit 1) ; chaque scénario mappé   |
| Implémentation          | fait   | 2026-12-06 | barre du site, recherche, cloche, panier sans compte, « Mes commandes », Compte ; interfaces seulement     |
| Vérification visuelle   | fait   | 2026-12-06 | construction de production, environnement privé ; 16 captures `assets/exec-*` ; écarts corrigés            |
| Revue qualité           | fait   | 2026-12-06 | `review.md` : 2 majeurs et 5 mineurs corrigés, notes laissées avec leur raison ; aucun bloquant            |
| PR                      | prête  | 2026-12-06 | `pr.md` ; `verify --full` sans nouvel échec (`verification.md`) ; à publier quand l'utilisateur le demande |

## Intake (2026-12-05)

Branche `feat/site-client-navigation`, partie de `main` à `a2d2431` (0.32.0). Code actuel :

- AC01, AC09 : `apps/web/src/app/layout.tsx:42-47` (en-tête du kit : logo, « N'Djamena », « Mes adresses »,
  `CartIndicator`) et `:80-88` (barre du bas : Accueil, Restaurants, Panier, Adresses, Profil).
- AC02 : `components/SearchForm.tsx` et `app/restaurants/page.tsx:58-66` (recherche de l'API). Mesuré le 2026-12-05 :
  « piz » trouve Pizza N'Djam (catégorie Pizzas), « fat » ne trouve rien, « poulet » trouve Chez Fatimé et Snack Rapide.
- AC03 : routes de notifications (`apps/api/src/modules/notifications/notifications.controller.ts`), cinq types ; des
  clés de texte, pas de texte ; aucune fonction du SDK.
- AC04 : adresses et adresse par défaut (`packages/sdk/src/addresses.ts`).
- AC05 : un visiteur est envoyé vers `/compte` (`ProductOptionsForm.tsx:62-64`, `panier/page.tsx:56-58`) ; un seul
  restaurant par panier (`CART_RESTAURANT_MISMATCH`).
- AC07 : `GET /orders/mine` sans nom de restaurant ; le détail d'une commande garde `productId` et `optionId`.
- AC08 : `/compte` renvoie un client connecté (`compte/page.tsx:48-56`).
- AC12 : `FE-13`, logo étiré (`restaurants/[slug]/page.module.css`).
- Images : VIS01 à VIS05 ouvertes et inspectées ; maquettes dessinées sur les constructions de production avec les
  données d'une cliente de l'environnement privé.

## Tests (2026-12-06)

Écrits depuis les specs, avant le code de chaque partie ; `vitest`, composants en `jsdom` (première ligne du fichier).

| Fichier                                                  | Niveau            | Tests | Scénarios                                              |
| -------------------------------------------------------- | ----------------- | ----- | ------------------------------------------------------ |
| `apps/web/src/lib/site-search.spec.ts`                   | logique           | 8     | SPEC-027-02-SC01, SC02, SC04 à SC06, R2 ; VIS03, VIS05 |
| `apps/web/src/lib/site-notifications.spec.ts`            | logique           | 4     | SPEC-027-03-SC01, SC05                                 |
| `apps/web/src/lib/guest-cart.spec.ts`                    | logique           | 5     | SPEC-027-04-SC01 à SC03, « Erreurs »                   |
| `apps/web/src/lib/cart-handover.spec.ts`                 | logique, faux API | 8     | SPEC-027-04-SC04, SC05, R4 (un seul passage)           |
| `apps/web/src/lib/my-orders.spec.ts`, `reorder.spec.ts`  | logique, faux API | 10    | SPEC-027-05-SC01 à SC04                                |
| `apps/web/src/lib/cart-summary.spec.ts`                  | logique           | 2     | SPEC-027-01 R5, SPEC-027-04-SC06                       |
| `apps/web/src/components/site/SiteHeader.spec.tsx`       | composant         | 12    | SPEC-027-01-SC01 à SC05, SC08, R7, « Erreurs »         |
| `apps/web/src/components/site/NotificationBell.spec.tsx` | composant         | 7     | SPEC-027-03-SC01 à SC04, R4, « Erreurs »               |
| `apps/web/src/components/site/SiteSearch.spec.tsx` (+ 1) | composant         | 5     | SPEC-027-02-SC03, R1, R3, R7, « Erreurs »              |
| `apps/web/src/components/site/CartBar.spec.tsx`          | composant         | 5     | SPEC-027-04-SC06, R6, R7                               |
| `apps/web/src/app/commandes/MyOrders.spec.tsx`           | composant         | 8     | SPEC-027-05-SC01 à SC05, R1, R6, « Erreurs »           |
| `apps/web/src/app/compte/CompteHub.spec.tsx`             | composant         | 5     | SPEC-027-01-SC06, SC07, R6                             |
| `packages/sdk/src/notifications.spec.ts`                 | SDK               | 1     | SPEC-027-03 R5                                         |
| `packages/ui/src/navigation/MobileNav.spec.tsx` (ajout)  | kit               | 1     | SPEC-027-01-SC03                                       |

Preuves hors tests automatiques : SPEC-027-01-SC09 et SPEC-027-05-SC06 dans Chrome (ci-dessous), SPEC-027-05-SC07 en
revue. `SiteSearch.unreadable.spec.tsx` est à part : le catalogue est lu une fois par chargement de page (un module le
garde), un échec de lecture doit donc être la première lecture d'un module neuf.

Un bogue vu dans Chrome a d'abord été reproduit par un test : le faux API de `NotificationBell.spec.tsx` refuse
désormais une page de plus de 25 commandes, comme l'API (`OrdersCustomerQuerySchema`) ; le test a échoué sur le code
d'avant (ni restaurant ni numéro dans les lignes), puis passé avec la correction (FEAT-027-Q19).

## Implémentation (2026-12-06)

Interfaces seulement (FEAT-027-AC12) : aucun fichier de `apps/api`, `apps/worker`, `packages/core`, aucune migration.

- **Kit et jetons** : `MobileNav` (`activePaths`), `Popover` (`label`), `useOverlay` exporté ; cinq icônes Lucide
  (`bell`, `chevron-down`, `arrow-left`, `tag`, `plus`).
- **SDK** : `notifications` (`list`, `unreadCount`, `markRead`) sur les routes existantes.
- **Barre du site** (`components/site/`) : `SiteHeader` (lien d'évitement, logo, « Livrer à », liens de l'ordinateur,
  recherche, cloche, panier, menu du compte), `AddressChip`, `SiteSearch` (champ de l'ordinateur, fenêtre du téléphone),
  `SuggestionList`, `NotificationBell`, `AccountMenu`, `CartBar`, `site-tabs.tsx` (les quatre onglets), `useSession`,
  `useCartSummary`, `useSuggestions` ; `CartIndicator` devient un bouton compté.
- **Logique** (`lib/`) : `site-search`, `catalog-index`, `site-notifications`, `guest-cart`, `cart-handover`,
  `site-cart`, `cart-summary`, `my-orders`, `reorder`.
- **Pages** : `layout.tsx` ; `/commandes` (`MyOrders`) ; `/compte` (`CompteHub` pour une session ouverte, sans
  `redirect` ni `inscription`) ; `/panier` (`GuestCartView`, passage au compte avant la lecture, message) ;
  `/restaurants` (résultats de l'API puis noms qui contiennent le texte, sur une page) ; formulaire d'un plat (ajout d'un
  visiteur) ; `/adresses?ajout=1` ouvre le formulaire (Q18) ; logo carré (`FE-13`).

Écarts au brief, notés : `GuestCartView` à côté de la page du panier, et « Voir le panier » rendue par la mise en page
après le pied de page plutôt que dans les deux pages (Q17, SPEC-027-04 v3) ; fichiers de plus : `site-tabs.tsx`,
`SuggestionList.tsx`, `useSuggestions.ts`, `SearchSuggestField.tsx`, `src/test/fake-api.ts`, et quatre lignes dans
`app/adresses/page.tsx` (Q18).

## Vérification visuelle (2026-12-06)

Construction de production de la branche (`next build` après `rm -rf .next`), servie sur 3200 devant l'API privée
(3101, base `djafat_nav`, Redis 12, fournisseurs simulés) ; Chrome sans tête. Cliente d'essai : Hawa Oumar (une
commande acceptée, une livrée, deux annulées ; 2 plats au panier ; 5 non lues ; une adresse à Moursal). Captures :
`assets/exec-*` (16).

| Scénario                     | Résultat observé                                                                                                                                                                                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-027-01-SC09, R8, AC10   | 19 pages (9 en visiteur, 10 connectée) × 320, 360, 390, 768, 1024, 1366, 1920 : largeur du document = fenêtre partout ; fin de page visible au-dessus des onglets et de « Voir le panier » partout ; aucune erreur ni 4xx        |
| SPEC-027-01-SC01, SC02, SC05 | 390 : logo, « Livrer à Moursal », loupe, « Notifications, 5 non lues », « Panier, 2 plats » ; visiteur : « N'Djamena », loupe, « Panier, vide », pas de cloche ; 1366 : une barre, liens, champ, initiales « HO »                |
| SPEC-027-01-SC03             | onglet allumé : Accueil sur `/`, Restaurants sous `/restaurants/…`, Commandes sous `/commandes/…`, Compte sur `/compte`, `/profil`, `/adresses` ; aucun sur `/panier` et `/conditions` ; pas d'onglets dès 1024                  |
| SPEC-027-01-SC04             | panneau : « Maison · Moursal » (choisie), « Bureau · Chagoua » ; choisir Bureau : l'API la donne par défaut, la barre dit « Livrer à Chagoua »                                                                                   |
| SPEC-027-01-SC08, R7         | 1366 : premier Tab « Aller au contenu », Entrée → focus sur `#contenu` ; « Livrer à » au clavier : Entrée ouvre, Échap ferme et rend le focus                                                                                    |
| SPEC-027-01-SC06             | `/compte` : « Compte », « HO », Hawa Oumar, « +235 66 55 54 07 », Mes adresses, Mon profil, Conditions d'utilisation, Déconnexion                                                                                                |
| SPEC-027-02-SC03, SC04       | téléphone : la loupe ouvre « Rechercher », le focus dans le champ ; « fat » → Chez Fatimé (Ouvert) ; ordinateur : « piz » → Pizza N'Djam (Fermé pour le moment), Pizzas (1 restaurant) ; `/restaurants?search=fat` → Chez Fatimé |
| SPEC-027-03-SC01 à SC03      | « Commande acceptée · Chez Fatimé · DJF-D1ECE1CD75 · il y a 18 h »… cinq lignes non lues ; Échap ferme et rend le focus à la cloche                                                                                              |
| SPEC-027-04-SC01, SC02       | visiteur : « Demi » puis « Ajouter au panier » → `/panier` : Chez Fatimé, Poulet braisé, Demi, 3 000 FCFA, « Frais de livraison et total après la connexion » ; un plat de Pizza N'Djam → l'avertissement, le panier reste       |
| SPEC-027-04-SC04             | « Commander » → `/compte?redirect=%2Fpanier` ; session ouverte → `/panier` : « Votre panier précédent a été remplacé », Poulet braisé (Demi), total du serveur ; panier du navigateur effacé                                     |
| SPEC-027-04-SC06             | « 2 · Voir le panier · 4 000 FCFA » sur la page d'un restaurant et d'un plat, de 320 à 768 ; absente dès 1024                                                                                                                    |
| SPEC-027-05-SC01, SC02, SC04 | « En cours » : Acceptée et « Suivre » ; « Passées » : Annulée, Annulée, Livrée, totaux, « Recommander » ; panier rempli → la question, « Remplacer » → `/panier` : Poulet braisé (Demi) et Frites                                |
| SPEC-027-05-SC06 (`FE-13`)   | logo du restaurant 72 × 72 à 390                                                                                                                                                                                                 |

Écarts avec les maquettes trouvés puis corrigés : la croix du navigateur en plus de « Effacer » et un second contour
de focus dans le champ ; le correcteur d'orthographe soulignant « piz » ; les lettres trouvées non soulignées, les
chevrons des lignes, la seconde ligne d'une adresse (« Près du marché »), le texte du champ de l'ordinateur ; « Mes
commandes » (titres, total à droite, états colorés) et Compte (titre, Déconnexion) dessinés comme VIS04 ; le nombre de
« Voir le panier » dans un disque. Contraste : « Acceptée » écrit en orange foncé (5,9:1) plutôt que l'orange de la
maquette (4,4:1, sous 4,5:1).

Vu en construisant, puis corrigé : la cloche demandait 50 commandes, l'API en permet 25 (422) — les lignes n'avaient ni
restaurant ni numéro (Q19). Écart d'environnement, pas du site : l'API privée n'accepte que le port 3200 pour le site.

Non vérifié ici : un vrai téléphone (iOS, Android) et un lecteur d'écran ; la connexion par le formulaire (la session a
été ouverte par l'API, puis `/compte?redirect=%2Fpanier` ouvert).

## Décisions

- Plan du 2026-11-29 (D1, D3, D4) et huit réponses du 2026-12-05 : `feature.md`.
- Hypothèses techniques : `clarifications.md` (Q17 à Q19 vues en construisant).

## Bloquants

- Aucun.

## Dernière vérification

`verify --full` (2026-12-06, `a2d2431` + modifications non commitées, base neuve `djafat_s067`, Redis 11, fournisseurs
simulés) : aucun nouvel échec ; tout passe, `test:int` compris (75 s) ; E2E indisponible (pas de suite versionnée).
Rapport : `verification.md`, collé dans `review.md`.

## Reste à faire

- Publier quand l'utilisateur le demande : commit (version 0.33.0 et ligne du journal déjà prêtes), audit `S-069` (déjà
  écrit) puis `S-070` pour ce commit, `check:audit` du jour, scan des secrets, pull request vers `main`.
- Essayer sur un vrai téléphone, avec un lecteur d'écran.
