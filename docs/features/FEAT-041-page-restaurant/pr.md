# feat(web): version 0.48.0, la page d'un restaurant refaite (FEAT-041)

<!--
Contenu de PR préparé par /feature-pr, poussé avec l'accord de l'utilisateur (19 déc.). Dans le même commit : la
version 0.48.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md`, R-01 à R-09 et R-12 cochés dans
`docs/REFONTE-CE-QUI-RESTE.md`. Les synchronisations de `docs_2/` (S-110, S-111) sont dans des commits à part.
-->

## Objectif

FEAT-041 — qu'un client choisisse ses plats sans quitter la page du restaurant : il saute à une catégorie ou cherche un
plat, ajoute d'un « + » et voit « Ajouté au panier · Annuler », ouvre un plat par-dessus le menu, est prévenu avant de
perdre un panier ou une ligne, sait ce qui manque pour le minimum, et voit son panier à côté du menu sur ordinateur
(R-01 à R-09 et R-12 de `docs/REFONTE-CE-QUI-RESTE.md`).

## Avant / après

|                              | Avant (0.47.0)                                                                    | Après                                                                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| En-tête du restaurant        | émojis ⭐ 📍 🍽 ; sur ordinateur, la couverture remplit le premier écran          | icônes dessinées (étoile, horloge, repère) ; couverture 16:9 sur téléphone, bandeau de 180 à 240 px sur ordinateur                                           |
| Parcourir le menu            | une longue liste                                                                  | une rangée d'onglets collée sous la barre, qui suit la lecture ; une loupe qui filtre les plats (sans accents ni majuscules)                                 |
| Ajouter un plat              | ouvrir sa page, « Ajouter au panier », puis `/panier`                             | « + » sur chaque plat, qui devient « − N + » ; un plat à options s'ouvre par-dessus le menu ; on reste sur le menu avec « Ajouté au panier · Annuler » (5 s) |
| Panier d'un autre restaurant | l'avertissement « Votre panier contient un autre restaurant » sur la page du plat | « Commencer un nouveau panier ? » — « Garder mon panier » / « Vider et ajouter »                                                                             |
| Retirer, vider               | immédiat                                                                          | « Retirer ce plat ? », « Vider le panier ? » (« Garder » d'abord), partout : `/panier`, colonne, mini-panier, compteur du menu                               |
| Minimum de commande          | affiché, pas appliqué (B-61)                                                      | une barre « Plus que X pour le minimum » ; « Commander » grisé « Il manque X »                                                                               |
| Panier sur ordinateur        | le bouton de la barre mène à `/panier`                                            | une colonne du panier à droite du menu à partir de 1 240 px ; un mini-panier au clic sur le bouton à partir de 905 px                                        |
| Autres onglets               | gardent l'ancien nombre                                                           | le panier suit : tout de suite pour un visiteur, au retour sur l'onglet pour un client connecté (aussi `/panier`)                                            |
| Restaurant fermé, en pause   | badge seul                                                                        | « Fermé temporairement » / « Fermé pour le moment », « Vous pouvez voir le menu. », les « + » grisés                                                         |

## Specs et critères couverts

SPEC-041-01@1, 02@1, 03@1, 04@1, toutes `implemented`. Chaque scénario est prouvé par un test, sauf deux dont la preuve
est manuelle et se trouve dans `progress.md` (« Captures ») : SPEC-041-01-SC09 (les 7 tailles, captures
`assets/exec-*.png`) et SPEC-041-04-SC03 (accessibilité et décalage mesurés). Sortie de
`node scripts/pipeline/check-specs.mjs --matrix FEAT-041` (0 erreur) :

| Critère                                     | Spec (version)              | Scénario         | Preuve                                                                                                                                                       |
| ------------------------------------------- | --------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FEAT-041-AC01                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC01 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/menu-view.spec.ts`<br>`scripts/e2e/browser/restaurant-page.spec.mjs`             |
| FEAT-041-AC01                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC02 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`scripts/e2e/browser/restaurant-page.spec.mjs`                                                     |
| FEAT-041-AC01                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC03 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/menu-view.spec.ts`                                                               |
| FEAT-041-AC02                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC04 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/menu-view.spec.ts`                                                               |
| FEAT-041-AC02                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC05 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/menu-view.spec.ts`                                                               |
| FEAT-041-AC02                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC06 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`                                                                                                       |
| FEAT-041-AC10                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC07 | `apps/web/src/components/ProductOptionsForm.spec.tsx`<br>`apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/menu-view.spec.ts`      |
| FEAT-041-AC10                               | SPEC-041-01@1 (implemented) | SPEC-041-01-SC08 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/menu-view.spec.ts`                                                               |
| FEAT-041-AC01, FEAT-041-AC10                | SPEC-041-01@1 (implemented) | SPEC-041-01-SC09 | _manual_                                                                                                                                                     |
| FEAT-041-AC03, FEAT-041-AC05                | SPEC-041-02@1 (implemented) | SPEC-041-02-SC01 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                         |
| FEAT-041-AC03                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC02 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                         |
| FEAT-041-AC03, FEAT-041-AC04                | SPEC-041-02@1 (implemented) | SPEC-041-02-SC03 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`                                                                                                       |
| FEAT-041-AC03                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC04 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`                                                                                                       |
| FEAT-041-AC04                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC05 | `scripts/e2e/browser/restaurant-page.spec.mjs`                                                                                                               |
| FEAT-041-AC04                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC06 | `scripts/e2e/browser/restaurant-page.spec.mjs`                                                                                                               |
| FEAT-041-AC05                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC07 | `apps/web/src/components/ProductOptionsForm.spec.tsx`<br>`scripts/e2e/browser/restaurant-page.spec.mjs`                                                      |
| FEAT-041-AC05                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC08 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`<br>`packages/ui/src/feedback/Toast.spec.tsx`            |
| FEAT-041-AC11                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC09 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                         |
| FEAT-041-AC11, FEAT-041-AC05                | SPEC-041-02@1 (implemented) | SPEC-041-02-SC10 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                         |
| FEAT-041-AC03, FEAT-041-AC05, FEAT-041-AC11 | SPEC-041-02@1 (implemented) | SPEC-041-02-SC11 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                         |
| FEAT-041-AC05                               | SPEC-041-02@1 (implemented) | SPEC-041-02-SC12 | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                         |
| FEAT-041-AC06                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC01 | `apps/web/src/app/panier/CartConfirm.spec.tsx`                                                                                                               |
| FEAT-041-AC06                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC02 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                                 |
| FEAT-041-AC06                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC03 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/components/cart/MiniCart.spec.tsx`<br>`apps/web/src/components/menu/RestaurantMenu.spec.tsx` |
| FEAT-041-AC06                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC04 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                                 |
| FEAT-041-AC07                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC05 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/minimum.spec.ts`                                                                         |
| FEAT-041-AC07                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC06 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/minimum.spec.ts`                                                                         |
| FEAT-041-AC07                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC07 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/minimum.spec.ts`                                                                         |
| FEAT-041-AC08                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC08 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                                 |
| FEAT-041-AC08                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC09 | `apps/web/src/app/panier/CartConfirm.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                                 |
| FEAT-041-AC09                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC10 | `apps/web/src/components/cart/MiniCart.spec.tsx`<br>`scripts/e2e/browser/restaurant-page.spec.mjs`                                                           |
| FEAT-041-AC09                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC11 | `apps/web/src/components/cart/CartColumn.spec.tsx`<br>`scripts/e2e/browser/restaurant-page.spec.mjs`                                                         |
| FEAT-041-AC09                               | SPEC-041-03@1 (implemented) | SPEC-041-03-SC12 | `apps/web/src/components/cart/CartColumn.spec.tsx`<br>`apps/web/src/lib/site-cart-store.spec.ts`                                                             |
| FEAT-041-AC12                               | SPEC-041-04@1 (implemented) | SPEC-041-04-SC01 | `apps/web/src/lib/site-emoji.spec.ts`                                                                                                                        |
| FEAT-041-AC12                               | SPEC-041-04@1 (implemented) | SPEC-041-04-SC02 | `scripts/e2e/browser/restaurant-page.spec.mjs`                                                                                                               |
| FEAT-041-AC12                               | SPEC-041-04@1 (implemented) | SPEC-041-04-SC03 | _manual_                                                                                                                                                     |
| FEAT-041-AC12                               | SPEC-041-04@1 (implemented) | SPEC-041-04-SC04 | `scripts/e2e/browser/order-journey.spec.mjs`                                                                                                                 |

Avertissements de FEAT-041 dans la même sortie : SPEC-041-01-SC09 et SPEC-041-04-SC03, preuve manuelle (ci-dessus).

## Changements d'architecture

- **Kit (`packages/ui`)** :
  - `Toast` : une action (« Annuler »), une clé (un message à la fois), `dismiss`, le maintien au survol ou au focus,
    `ToastProvider placement="end"` (en bas à droite à partir de 905 px) ;
  - `ProductCard` : `action` (rendue à côté du lien, jamais dedans) et `scroll` ;
  - `useOverlay` rend `isOnTop()` ; le `Popover` ignore un appui tant qu'une fenêtre est ouverte par-dessus lui (comme
    Échap déjà).
  - Changements compatibles : sans les nouvelles propriétés, rendu inchangé. Seul `apps/web` s'en sert.
- **Site (`apps/web`)** :
  - un seul état du panier pour la page, `lib/site-cart-store.ts` (instance `siteCart`), lu par `useSiteCart` ; la
    barre du haut, « Voir le panier », la colonne, le mini-panier et le compteur du menu le lisent ;
  - règles pures dans `lib/` : `menu-view.ts` (onglets, recherche, section lue, restaurant fermé), `minimum.ts`,
    `cart-summary.ts` (`serverUnitMinor`, un seul calcul du prix d'une ligne) ; `catalog-index.ts` donne les minimums ;
  - le plat par-dessus le menu : route interceptée `app/restaurants/[slug]/@panel/(.)products/[productId]` (avec
    `loading.tsx` et `error.tsx`) ; la page du plat ouverte directement reste entière ;
  - composants `components/menu/*` et `components/cart/*` ; `globals.css` : `--djafat-toast-offset` et
    `--djafat-site-header-height` (la barre écrit sa hauteur mesurée).
- **Aucun changement** du serveur, de `packages/core`, du SDK, des types, de Prisma ; pas de migration. Le panier du
  visiteur garde son format dans le navigateur (`djafat.cart.guest`).
- **Aucune entrée de baseline** ajoutée ou retirée ; `check:arch` passe.
- **Hors périmètre, petit** : `scripts/e2e/browser/order-journey.spec.mjs` (FEAT-037) vise la carte de la commande
  (`article`) et non sa colonne, pour accepter et préparer la bonne commande même si le tableau en montre d'autres.

## Vérifications exécutées

`node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-041-page-restaurant/verification.md`, sur l'état
final du code et des specs : base isolée `djafat_e2e` recréée, Redis 13 vidé, secrets jetables et variables de la tâche
d'intégration de la CI, aucun `.env`. Rapport du 2026-12-19 à 14:36 UTC, recopié tel quel :

| Vérification       | Résultat            | Détail                          |
| ------------------ | ------------------- | ------------------------------- |
| `format`           | ✅ pass             | 9s                              |
| `specs`            | ✅ pass             | 0s                              |
| `hygiene`          | ✅ pass             | 0s                              |
| `arch`             | ✅ pass             | 1s                              |
| `pipeline-tooling` | ✅ pass             | 2s                              |
| `prisma`           | ✅ pass             | 1s                              |
| `typecheck`        | ✅ pass             | 24/24 tasks ok                  |
| `lint`             | ✅ pass             | 24/24 tasks ok                  |
| `test`             | ✅ pass             | 24/24 tasks ok                  |
| `build`            | ✅ pass             | 16/16 tasks ok                  |
| `audit`            | ✅ pass             | no advisory beyond the baseline |
| `test:int`         | ✅ pass             | 74s                             |
| `e2e`              | ❌ **nouvel échec** | exit 1                          |

**Verdict de l'outil : NEW FAILURE(S): 1.** Ce n'est pas « tout vert ».

| Vérification                       | Classement                       | Détail                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format` à `test:int` (12)         | pass                             | —                                                                                                                                                                                                                                                                                                                                                                                 |
| `e2e` dans `verify --full`         | **nouvel échec** (selon l'outil) | SPEC-037-01-SC02 (un admin annule une commande) : `POST /auth/mfa/setup` → 409 « MFA is already enabled for this account ». `verify --full` lance `test:int` puis `e2e` sur la **même** base, et `apps/api/test/identity.int.spec.ts` (l. 158) a déjà activé la double authentification de l'admin du seed. Ni ce test, ni `verify.mjs`, ni le banc, ni SC02 ne sont touchés ici. |
| `e2e` seul, base neuve, même build | pass                             | `pnpm test:e2e --no-build` (14:37 UTC) : 9 passés sur 9 (47 s), dont les 5 de `restaurant-page.spec.mjs` et SC02. En CI, `e2e` est une tâche à part avec sa propre base.                                                                                                                                                                                                          |
| Échecs préexistants                | aucun                            | `known-failures.json` est vide ; rien n'y est ajouté.                                                                                                                                                                                                                                                                                                                             |
| Sautés, indisponibles              | aucun                            | —                                                                                                                                                                                                                                                                                                                                                                                 |

FEAT-041 est la première fonctionnalité dont le `verify --full` lance à la fois `test:int` et `e2e` (FEAT-037 à 040 n'ont
pas de rapport `--full`). Les passes précédentes : la 1re, `test:int` échouait partout (il manquait au lanceur local les
variables de la tâche d'intégration de la CI, corrigé) et `e2e` passait ; la 2e, `e2e` échouait sur SPEC-037-01-SC01 (le
sélecteur du tableau du restaurant prenait la colonne, où étaient aussi les commandes des tests d'intégration, corrigé
dans `order-journey.spec.mjs`) ; la 3e et la 4e, l'échec ci-dessus.

Autres vérifications :

- `pnpm verify:fast` (2026-12-19 14:51 UTC, état final) : format, specs, hygiene, arch, lint (10/10), typecheck (10/10), tests unitaires (10/10) passent.
- `node scripts/pipeline/check-specs.mjs --matrix FEAT-041` : 0 erreur (tableau plus haut).
- Navigateur, à la souris, sur le banc : « Retirer » dans le mini-panier retire le plat, le mini-panier reste ouvert
  (avant la correction du constat #1 de la revue : panier inchangé).
- 20 captures refaites sur le build d'après la revue et relues (`progress.md` « Captures »).

## Captures

Build de production sur le banc (`pnpm test:e2e --serve`), base neuve, état d'après la revue. Références « actuel »
(`assets/*-actuel-*.png`, FEAT-041-VIS01 à VIS07) face aux captures d'exécution :

| Référence (avant)                                         | Exécution (après)                                                                                                                   |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `restaurant-actuel-390.png`, `restaurant-actuel-1366.png` | `exec-restaurant-{320,360,390,768,1024,1366,1920}.png`, `exec-restaurant-{390,1366}-entiere.png`                                    |
| `plat-actuel-390.png`, `plat-actuel-1366.png`             | `exec-plat-panneau-390.png`, `exec-plat-panneau-1366.png`                                                                           |
| `panier-actuel-390.png`, `panier-actuel-1366.png`         | `exec-panier-390.png`, `exec-panier-1366.png`, `exec-retirer-390.png`, `exec-colonne-minimum-1366.png`, `exec-mini-panier-1366.png` |
| —                                                         | `exec-recherche-390.png`, `exec-ajoute-390.png`, `exec-autre-restaurant-390.png`, `exec-restaurant-pause-390.png`                   |

Mesure (SPEC-041-04-SC03), `node scripts/e2e/browser/measure.mjs --pages=site-accueil,site-restaurant,site-plat,site-panier`
(Lighthouse, téléphone d'entrée de gamme en 3G lente simulée), build d'après la revue ; l'accueil et le restaurant
mesurés trois fois. En face, `main` 0.47.0 sur le même banc (`.cache/e2e/f040-ts-sim`, 19 déc.) :

| Page       | Accessibilité | CLS           | LCP simulé    | Poids (dont code)        | `main` 0.47.0                        |
| ---------- | ------------- | ------------- | ------------- | ------------------------ | ------------------------------------ |
| accueil    | 100           | 0,076         | 10,4 à 11,4 s | 356 à 464 Kio (329, 330) | 100 · 0,076 · 9,4 s · 351 Kio (319)  |
| restaurant | 100           | 0,001 à 0,019 | 6,6 à 11,8 s  | 382 à 407 Kio (328, 353) | 100 · 0,001 · 10,0 s · 358 Kio (304) |
| plat       | 100           | 0,014         | 11,0 s        | 363 Kio (335)            | 100 · 0,001 · 6,4 s · 353 Kio (325)  |
| panier     | 100           | 0,001         | 10,2 s        | 320 Kio (318)            | 100 · 0,001 · 9,6 s · 310 Kio (307)  |

- SPEC-041-04-SC03 tient : accessibilité 100 partout, décalage sous 0,1.
- **Code ajouté** (photos et préchargements à part) : +23 Kio sur la page du restaurant (menu, colonne du panier,
  panneau du plat et son `error.tsx`) ; +10 à 11 Kio sur l'accueil, le plat et le panier (l'état du panier, le
  mini-panier de la barre, `/panier` préchargé).
- **Le LCP simulé dépend d'une course**, déjà là avant FEAT-041 : le contenu de la page arrive dans un bloc caché que
  React montre tout de suite s'il arrive avant la première image du navigateur, sinon ~300 ms plus tard ; Lighthouse
  compte alors toutes les requêtes parties entre-temps. Sur un même build, la page du restaurant donne 6,6 ou 11,8 s.
  Avant FEAT-041, l'accueil donnait de 6,4 à 16 s (le titre arrivait tard dans 7 mesures simulées sur 8), le plat de
  6,4 à 13,9 s ; son CLS (0,001 ou 0,014) suit la même course (0,014 dans 4 mesures sur 5).
- Le reste de l'écart de poids : trois photos de l'accueil chargées ou non avant la fin de la mesure (jusqu'à
  +108 Kio), les pages du pied de page préchargées ou non (+23 Kio).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide (`tasks: {}`, `commands: {}`).

## Risques, exceptions, migrations, limites

- **Le minimum n'est pas appliqué par le serveur** (B-61, `ORD-03`) : le site grise « Commander » sous le minimum, mais
  un appel direct à l'API commande encore. Inchangé par cette PR.
- **L'heure de réouverture** d'un restaurant fermé n'est pas dans ses données publiques : la page dit « Fermé pour le
  moment » sans heure. Besoin noté pour le propriétaire : **B-84** (`docs/PLAN-DE-SUIVI.md` §3.5).
- **Lecture partagée de 2 s** (FEAT-039) : en revenant sur un onglet moins de 2 s après sa dernière lecture, un
  changement fait entre-temps dans un autre onglet n'apparaît qu'à la lecture suivante (`review.md` #5, accepté).
- Les « − » / « + » de `/panier` restent en texte comme avant (hors périmètre).
- **`verify --full` en local** : `test:int` et `e2e` partagent une base, et le parcours de l'admin échoue après les tests
  d'intégration (voir « Vérifications »). À corriger dans `scripts/pipeline/verify.mjs` (une base neuve pour `e2e`, comme
  en CI), hors périmètre de cette PR.
- **Observation, hors périmètre** : sur les pages à `loading.tsx` (l'accueil), le contenu arrive dans un bloc caché que
  React montre jusqu'à ~300 ms après le premier affichage ; c'est ce qui fait varier le LCP mesuré (voir « Captures »).
  Déjà le cas sur `main`.
- **Retour arrière** : annuler le commit de fusion suffit ; pas de migration, pas de donnée changée côté serveur, le
  panier du visiteur garde son format.
- Le message « Ajouté au panier » sur ordinateur est en bas à droite pour tout le site (`ToastProvider placement="end"`
  dans `app/layout.tsx`) : les autres messages du site s'y affichent aussi.
