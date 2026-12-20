# feat(web): version 0.50.0, accueil et liste des restaurants refaits (FEAT-043)

<!--
Contenu de PR préparé par /feature-pr, en local : rien n'est envoyé sans l'accord de l'utilisateur. Dans le même commit
que le code : la version 0.50.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md`, R-14 et R-15 cochées dans
`docs/REFONTE-CE-QUI-RESTE.md`, B-86 dans `docs/PLAN-DE-SUIVI.md`. La synchronisation de `docs_2/` (S-115) va dans un
commit à part, avant.
-->

## Objectif

FEAT-043 (R-14 et R-15 de la refonte) — que l'accueil rassure et fasse gagner du temps : trois points de confiance, la
dernière commande d'un client à recommander d'un geste, la bande « Devenir livreur · Inscrire mon restaurant » ; que
« Recommander » ne touche plus au panier avant de savoir ce qui peut revenir ; que la liste des restaurants se filtre
d'un toucher, par une rangée collée en haut au lieu d'un formulaire.

## Avant / après

|                      | Avant (0.49.0)                                                                                                         | Après                                                                                                                                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Haut de l'accueil    | Salut, titre, recherche                                                                                                | + trois points de confiance (paiement à la livraison ou mobile money, livreurs du quartier, suivi en direct), en lignes sur téléphone, en colonnes sur ordinateur                                                          |
| Dernière commande    | Seulement dans « Mes commandes »                                                                                       | « Votre dernière commande » sur l'accueil d'un client connecté : le restaurant, les plats (une ligne, « … »), « Recommander » ou « Fermé pour le moment » ; rien pour un visiteur ni pour un restaurant retiré du site     |
| Bande de fin         | Aucune                                                                                                                 | « Devenir livreur · Inscrire mon restaurant », dernière section de l'accueil, vers les inscriptions qui existent (`/compte?inscription=…`)                                                                                 |
| « Recommander »      | Vide le panier si « Remplacer », puis ajoute : si aucun plat ne revient, le panier reste vide ; la question en `Modal` | Lit la commande et chaque plat d'abord ; si rien ne peut revenir, le panier ne change pas ; les plats plus proposés sont nommés ; la question par le bas sur téléphone (`ConfirmDialog`, « Annuler » d'abord)              |
| « Mes commandes »    | « Recommander » sur toute commande passée                                                                              | « Fermé pour le moment » quand le restaurant est fermé ; rien quand il n'est plus sur le site                                                                                                                              |
| Filtres de la liste  | Une case « Ouvert maintenant » et une liste « Trier par » sous la recherche, sans catégories                           | Une rangée collée sous la barre : « Ouvert maintenant », « Trier : … » (fenêtre par le bas sur téléphone, menu sur ordinateur), les catégories ; une ligne à toutes les largeurs, la catégorie choisie amenée dans l'écran |
| Titres de la liste   | Noms des restaurants en `<h3>` sous le `<h1>` (Lighthouse : accessibilité 98, `heading-order`)                         | `<h2>` (100) ; l'accueil garde `<h3>`                                                                                                                                                                                      |
| Arrivée de l'accueil | Le salut pousse toute la page de 77 px après le premier affichage (décalage 0,16 avec la carte)                        | Sa place est gardée dès le premier affichage pour une visite connectée : décalage 0,084 (la carte seule)                                                                                                                   |

## Specs et critères couverts

Specs : SPEC-043-01@3, SPEC-043-02@1, SPEC-043-03@3, SPEC-043-04@3, toutes `implemented` (`brief.md` épingle ces
versions). `node scripts/pipeline/check-specs.mjs --matrix FEAT-043` (0 erreur) :

| Critère                      | Spec (version)              | Scénario         | Preuve                                                                                                                                                                                                |
| ---------------------------- | --------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FEAT-043-AC01                | SPEC-043-01@3 (implemented) | SPEC-043-01-SC01 | `apps/web/src/app/page.spec.tsx`                                                                                                                                                                      |
| FEAT-043-AC01                | SPEC-043-01@3 (implemented) | SPEC-043-01-SC02 | `scripts/e2e/browser/home-and-list.spec.mjs`                                                                                                                                                          |
| FEAT-043-AC06                | SPEC-043-01@3 (implemented) | SPEC-043-01-SC03 | `apps/web/src/app/page.spec.tsx`                                                                                                                                                                      |
| FEAT-043-AC06, FEAT-043-AC01 | SPEC-043-01@3 (implemented) | SPEC-043-01-SC04 | `apps/web/src/app/page.spec.tsx`                                                                                                                                                                      |
| FEAT-043-AC10                | SPEC-043-01@3 (implemented) | SPEC-043-01-SC06 | `apps/web/src/components/HomeGreeting.spec.tsx`<br>`apps/web/src/lib/pre-paint.spec.ts`<br>`scripts/e2e/browser/home-and-list.spec.mjs`                                                               |
| FEAT-043-AC10                | SPEC-043-01@3 (implemented) | SPEC-043-01-SC05 | _manual_                                                                                                                                                                                              |
| FEAT-043-AC03                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC01 | `apps/web/src/lib/reorder.spec.ts`                                                                                                                                                                    |
| FEAT-043-AC03                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC02 | `apps/web/src/app/commandes/MyOrders.spec.tsx`<br>`apps/web/src/lib/reorder.spec.ts`                                                                                                                  |
| FEAT-043-AC03                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC03 | `apps/web/src/app/commandes/MyOrders.spec.tsx`                                                                                                                                                        |
| FEAT-043-AC04                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC04 | `apps/web/src/lib/reorder.spec.ts`                                                                                                                                                                    |
| FEAT-043-AC04                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC05 | `apps/web/src/app/commandes/MyOrders.spec.tsx`<br>`apps/web/src/components/LastOrderCard.spec.tsx`<br>`apps/web/src/lib/reorder.spec.ts`                                                              |
| FEAT-043-AC04                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC06 | `apps/web/src/lib/reorder.spec.ts`                                                                                                                                                                    |
| FEAT-043-AC03, FEAT-043-AC04 | SPEC-043-02@1 (implemented) | SPEC-043-02-SC07 | `apps/web/src/lib/reorder.spec.ts`                                                                                                                                                                    |
| FEAT-043-AC05                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC08 | `apps/web/src/app/commandes/MyOrders.spec.tsx`<br>`apps/web/src/lib/reorder.spec.ts`                                                                                                                  |
| FEAT-043-AC05                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC09 | `apps/web/src/app/commandes/MyOrders.spec.tsx`<br>`apps/web/src/lib/reorder.spec.ts`                                                                                                                  |
| FEAT-043-AC05                | SPEC-043-02@1 (implemented) | SPEC-043-02-SC10 | `apps/web/src/app/commandes/MyOrders.spec.tsx`<br>`apps/web/src/lib/reorder.spec.ts`                                                                                                                  |
| FEAT-043-AC03, FEAT-043-AC10 | SPEC-043-02@1 (implemented) | SPEC-043-02-SC11 | _manual_                                                                                                                                                                                              |
| FEAT-043-AC02                | SPEC-043-03@3 (implemented) | SPEC-043-03-SC01 | `apps/web/src/app/page.spec.tsx`<br>`apps/web/src/components/LastOrderCard.spec.tsx`                                                                                                                  |
| FEAT-043-AC02                | SPEC-043-03@3 (implemented) | SPEC-043-03-SC02 | `apps/web/src/components/LastOrderCard.spec.tsx`                                                                                                                                                      |
| FEAT-043-AC02                | SPEC-043-03@3 (implemented) | SPEC-043-03-SC03 | `apps/web/src/components/LastOrderCard.spec.tsx`<br>`apps/web/src/components/LastOrderCard.unreadable.spec.tsx`                                                                                       |
| FEAT-043-AC03                | SPEC-043-03@3 (implemented) | SPEC-043-03-SC04 | `apps/web/src/components/LastOrderCard.spec.tsx`                                                                                                                                                      |
| FEAT-043-AC03                | SPEC-043-03@3 (implemented) | SPEC-043-03-SC05 | `apps/web/src/components/LastOrderCard.spec.tsx`                                                                                                                                                      |
| FEAT-043-AC02                | SPEC-043-03@3 (implemented) | SPEC-043-03-SC06 | `apps/web/src/components/LastOrderCard.spec.tsx`                                                                                                                                                      |
| FEAT-043-AC02, FEAT-043-AC10 | SPEC-043-03@3 (implemented) | SPEC-043-03-SC08 | `scripts/e2e/browser/home-and-list.spec.mjs`                                                                                                                                                          |
| FEAT-043-AC02, FEAT-043-AC10 | SPEC-043-03@3 (implemented) | SPEC-043-03-SC07 | _manual_                                                                                                                                                                                              |
| FEAT-043-AC07                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC01 | `apps/web/src/app/restaurants/page.spec.tsx`<br>`apps/web/src/components/RestaurantFilters.spec.tsx`                                                                                                  |
| FEAT-043-AC07, FEAT-043-AC09 | SPEC-043-04@3 (implemented) | SPEC-043-04-SC02 | `apps/web/src/app/restaurants/page.spec.tsx`<br>`apps/web/src/components/RestaurantFilters.spec.tsx`<br>`apps/web/src/lib/restaurant-filters.spec.ts`                                                 |
| FEAT-043-AC08                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC03 | `apps/web/src/components/RestaurantFilters.spec.tsx`<br>`apps/web/src/lib/restaurant-filters.spec.ts`<br>`scripts/e2e/browser/home-and-list.spec.mjs`                                                 |
| FEAT-043-AC08                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC04 | `apps/web/src/components/RestaurantFilters.spec.tsx`<br>`scripts/e2e/browser/home-and-list.spec.mjs`                                                                                                  |
| FEAT-043-AC09                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC05 | `apps/web/src/app/restaurants/page.spec.tsx`<br>`apps/web/src/components/RestaurantFilters.spec.tsx`<br>`apps/web/src/lib/restaurant-filters.spec.ts`<br>`scripts/e2e/browser/home-and-list.spec.mjs` |
| FEAT-043-AC09                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC06 | `apps/web/src/components/RestaurantFilters.spec.tsx`<br>`apps/web/src/lib/restaurant-filters.spec.ts`<br>`scripts/e2e/browser/home-and-list.spec.mjs`                                                 |
| FEAT-043-AC09                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC07 | `apps/web/src/app/restaurants/page.spec.tsx`                                                                                                                                                          |
| FEAT-043-AC09                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC08 | `apps/web/src/app/restaurants/page.spec.tsx`                                                                                                                                                          |
| FEAT-043-AC09                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC09 | `apps/web/src/app/restaurants/page.spec.tsx`                                                                                                                                                          |
| FEAT-043-AC09                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC10 | `apps/web/src/app/page.spec.tsx`<br>`apps/web/src/app/restaurants/page.spec.tsx`                                                                                                                      |
| FEAT-043-AC07, FEAT-043-AC10 | SPEC-043-04@3 (implemented) | SPEC-043-04-SC11 | `scripts/e2e/browser/home-and-list.spec.mjs`                                                                                                                                                          |
| FEAT-043-AC10                | SPEC-043-04@3 (implemented) | SPEC-043-04-SC12 | _manual_                                                                                                                                                                                              |

Preuves à la main (`progress.md`, « Captures », « Revue » et « Mesures ») : SPEC-043-01-SC05 et SPEC-043-04-SC12
(aux 7 tailles dans l'écran, accessibilité 100, décalage 0,084 au plus avec `measure.mjs`) ; SPEC-043-02-SC11
(« Recommander » depuis « Mes commandes » puis « Remplacer » : `/panier` montre la commande, dans l'écran aux 7 tailles) ;
SPEC-043-03-SC07 (la carte sous les points de confiance, captures lues à 390 et 1366 px).

## Changements d'architecture

- Couche présentation seulement : `apps/web` et le kit (`packages/ui` : `RestaurantCard` prend `headingLevel`, 3 par
  défaut). Aucun changement dans `apps/api`, `apps/worker`, `packages/sdk`, `packages/core`, `packages/types`, Prisma,
  ni dans les consoles, l'application livreur et l'application Expo.
- Décisions dans `apps/web/src/lib/` : `reorder.ts` (`planReorder` lit la commande puis chaque plat, en lecture seule ;
  `applyReorder` ; `nothingToReorder` ; `reorderOffer` — « Recommander », « Fermé pour le moment » ou rien ; l'ancien
  `reorder` gardé pour « Le délai de paiement est passé », FEAT-028, inchangé), `restaurant-filters.ts` (les adresses
  des puces), `catalog-index.ts` (l'état de chaque restaurant, la liste relue après 5 minutes), `pre-paint.ts` et
  `auth-storage.ts` (la marque `data-session` d'une visite connectée).
- Composants : `useReorder.tsx` (le parcours commun à l'accueil et à « Mes commandes »), `LastOrderCard`,
  `RestaurantFilters`, `HomeGreeting` (la place gardée) ; `ConfirmDialog` (FEAT-041) gagne `cancelLabel` et
  `confirmVariant`, ses valeurs par défaut (« Garder », `danger`) ne changent pas pour le panier ; `SearchForm` perd
  `showFilters` et garde les filtres en champs cachés.
- `app/layout.tsx` : un petit script en ligne dans `<head>` (texte fixe) et `suppressHydrationWarning` sur `<html>` ;
  l'exception est écrite dans `docs/12-strategies-offline-perf-securite.md` §D.3 (une future CSP l'autorisera par son
  empreinte `sha256-`).
- `scripts/e2e/browser/measure.mjs` mesure aussi la liste et « Mes commandes ».
- Baselines : aucune entrée ajoutée ni retirée (architecture, audit, échecs connus).

## Vérifications exécutées

`node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-043-accueil-liste/verification.md`, sur le code
final (base `djafat_e2e` recréée, Redis 13 vidé, secrets jetables, variables de la tâche d'intégration de la CI, aucun
`.env` ; le parcours du navigateur sur sa propre base), 2026-12-20 10:30 UTC :

| Vérification       | Résultat | Détail                          |
| ------------------ | -------- | ------------------------------- |
| `format`           | ✅ pass  | 10s                             |
| `specs`            | ✅ pass  | 0s                              |
| `hygiene`          | ✅ pass  | 0s                              |
| `arch`             | ✅ pass  | 2s                              |
| `pipeline-tooling` | ✅ pass  | 2s                              |
| `prisma`           | ✅ pass  | 1s                              |
| `typecheck`        | ✅ pass  | 24/24 tasks ok                  |
| `lint`             | ✅ pass  | 24/24 tasks ok                  |
| `test`             | ✅ pass  | 24/24 tasks ok                  |
| `build`            | ✅ pass  | 16/16 tasks ok                  |
| `audit`            | ✅ pass  | no advisory beyond the baseline |
| `test:int`         | ✅ pass  | 73s                             |
| `e2e`              | ✅ pass  | 149s                            |

Aucun échec nouveau, aucun échec connu, rien de sauté ni d'indisponible. Site : 64 fichiers / 408 tests ; kit :
39 fichiers / 175 tests. Après ce rapport, seuls des documents ont changé (`review.md`, ce
fichier) : `pnpm verify:fast` relancé ensuite, 2026-12-20 10:32 UTC — format, specs, hygiene, arch ok ; lint, typecheck,
test:unit 24/24 ok.

Parcours du navigateur seul, sur le banc (base neuve, même construction) : 19/19, dont les 7 tests de
`scripts/e2e/browser/home-and-list.spec.mjs`.

## Captures

`docs/features/FEAT-043-accueil-liste/assets/` : les références « actuel » (`main` 0.49.0) et les captures d'exécution,
lues une à une (`progress.md`, « Captures » et « Captures après la revue ») :

| Référence (avant)                                             | Exécution (après)                                                                                                          | Constat                                                                                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `actuel-accueil-visiteur-{390,1366}.png`                      | `exec-accueil-visiteur-{390,1366}.png`                                                                                     | Les points en lignes (390) et en colonnes (1366) ; la bande en dernier ; pas de carte                                             |
| `actuel-accueil-client-{390,1366}.png`                        | `exec-accueil-client-{390,1366}.png`, `exec-accueil-ferme-{390,1366}.png`                                                  | La carte entre les points et « Catégories » ; « Fermé pour le moment » à la place du bouton                                       |
| —                                                             | `exec-accueil-longue-commande-390.png`                                                                                     | Six plats aux noms longs : une ligne, « … »                                                                                       |
| —                                                             | `exec-accueil-question-{390,1366}.png`, `exec-panier-apres-{390,1366}.png`                                                 | La question par le bas (390) et au centre (1366), « Annuler » d'abord ; `/panier` avec la commande                                |
| `actuel-commandes-{390,1366}.png`                             | `exec-commandes-{390,1366}.png`, `exec-commandes-ferme-{390,1366}.png`, `exec-commandes-recommander-panier-{390,1366}.png` | « Fermé pour le moment » ; « Remplacer » depuis « Mes commandes » mène à `/panier` avec la commande                               |
| `actuel-liste-{390,1366}.png`, `actuel-liste-ouverts-390.png` | `exec-liste-{390,1366}.png`, `exec-liste-filtres-390.png`, `exec-liste-collee-390.png`, `exec-liste-vide-390.png`          | La rangée sous la recherche, sur une ligne, collée une fois défilée ; puces choisies pleines ; « Aucun restaurant ne correspond » |
| —                                                             | `exec-liste-tri-{390,1366}.png`                                                                                            | La fenêtre par le bas (390) ; le menu entier sous la puce (1366)                                                                  |

Aux 8 largeurs (320 à 1920 px), aucune page plus large que l'écran ; la rangée fait 72 px de haut sous 905 px, 68 px
au-dessus, et reste sur une ligne avec 20 catégories (test du navigateur). `measure.mjs` (Lighthouse, 3G lente,
412 × 823 px) : accessibilité 100 sur les 8 pages du site, décalage 0,084 au plus (l'accueil connecté).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide (`tasks` et `commands`).

## Risques, exceptions, migrations, limites

- **Migrations** : aucune. **Rollback** : annuler le commit (rien n'est gardé dans le navigateur ni sur le serveur ; la
  marque `data-session` vient de la session déjà gardée).
- **Le décalage de l'accueil connecté** (0,084) : la carte arrive après le premier affichage et pousse la suite une
  fois ; sa hauteur ne dépend plus de la commande (une ligne pour le nom et les plats). Garder sa place demanderait de
  retenir dans le navigateur qu'elle était là (contraire à SPEC-043-03 R3) — FEAT-043-Q16.
- **Script en ligne** : bloqué par une future CSP qui ne l'autoriserait pas, le site marche comme en 0.49.0 (le salut
  pousse la page à l'arrivée). La place du salut recopie les tailles du salut du kit ; vérifiée au pixel près dans
  Chromium seulement (360 et 1366 px), pas sur Safari ni avec la police d'émoji d'Apple (`review.md` n° 13).
- **Catégories** : une puce cherche le nom de la catégorie (`search=<nom>`), ce qui trouve aussi un restaurant dont un
  plat porte ce nom ; un vrai filtre attend le serveur (B-86, au propriétaire).
- **« Recommander »** : une demande par plat pour la vérification, puis une par plat pour l'ajout, comme avant (une
  seule demande attend B-47 → F-15). Le message « … ne sont plus proposés » de « Mes commandes » est en haut de la page,
  comme le veut la spec, parfois loin de la commande touchée sur un téléphone (`review.md` n° 14).
- **SPEC-027-05** (FEAT-027) est en partie remplacée par SPEC-043-02 (restaurant fermé, la question) sans renvoi dans
  son texte : une nouvelle version rendrait le brief de FEAT-027 périmé (`review.md` n° 15).
- **Reste à faire** : l'essai sur un vrai téléphone.
