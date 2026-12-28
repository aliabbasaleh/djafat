# FEAT-041 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                                                                                                                                                                                             |
| ----------------------- | ------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| Intake                  | fait   | 2026-12-19 | `feature.md` transcrit des réponses et confirmé (« Yes, go on ») ; `check:specs` sans erreur ; 7 captures « actuel » lues (banc `pnpm test:e2e --serve`, `main` 0.47.0).                                                                                                          |
| Specs                   | fait   | 2026-12-19 | SPEC-041-01 à 04, `clarified`, v1.                                                                                                                                                                                                                                                |
| Grill-me                | fait   | 2026-12-19 | Q12 à Q30 ; Q21 (pas d'« Annuler » après « Vider et ajouter ») et Q22 (« Vider le panier ? ») tranchées par l'utilisateur.                                                                                                                                                        |
| Brief                   | fait   | 2026-12-19 | Versions épinglées `@1`.                                                                                                                                                                                                                                                          |
| Tests dérivés des specs | fait   | 2026-12-19 | Voir « Tests » ci-dessous.                                                                                                                                                                                                                                                        |
| Implémentation          | fait   | 2026-12-19 | `verify:fast` passe ; parcours du navigateur 9/9 sur une base neuve.                                                                                                                                                                                                              |
| Captures (7 tailles)    | fait   | 2026-12-19 | 20 captures `assets/exec-*.png` lues ; deux corrections (voir « Captures ») ; `measure.mjs` : accessibilité 100, CLS 0,076 au plus.                                                                                                                                               |
| Revue qualité           | fait   | 2026-12-19 | `review.md` : 16 constats du sous-agent `spec-reviewer` (2 majeurs), 15 corrigés, 1 accepté (#5) ; retour à l'implémentation puis tests et `verify:fast` refaits.                                                                                                                 |
| PR                      | fait   | 2026-12-19 | `pr.md` ; poussée en 0.48.0 avec l'accord de l'utilisateur, sur le dernier `main` (`bdcdeb7`, PR #71 du propriétaire, qui ne touche que `docs/PLAN-DE-SUIVI.md`) ; `verify --full` : tout passe sauf `e2e`, base partagée avec `test:int` (voir `review.md` §1) ; `e2e` seul 9/9. |     |

## Décisions

- Onze réponses de l'utilisateur (FEAT-041-Q01 à Q11), toutes « Recommended » sauf Q08 : retirer un plat demande
  d'abord « Retirer ce plat ? » au lieu d'« Annuler » après coup.
- Construire directement, sans maquette (Q11).
- Branche `feat/page-restaurant` depuis `2984527` (`main`, 0.47.0) ; rien n'est envoyé sans l'accord de l'utilisateur.
- Aucune PR ouverte du propriétaire ne touche `apps/web` ni `packages/ui` (#53, #58, #61, #65, #67 vérifiées le 19 déc.).
- Construction :
  - un seul état du panier pour la page, `lib/site-cart-store.ts` (instance `siteCart` dans `lib/site-cart.ts`), lu par
    `useSiteCart` ; `useCartSummary` (barre du haut, « Voir le panier ») en devient un lecteur ;
  - « Annuler » est un objet `{ run, valid }` : le message retire son bouton dès que le panier change ailleurs (R3) ;
  - kit : `Toast` reçoit une action, une clé (un message à la fois), `dismiss`, le maintien au survol/focus et
    `placement="end"` (en bas à droite à partir de 905 px) ; `ProductCard` reçoit `action` (hors du lien) et `scroll` ;
  - le plat par-dessus le menu : `app/restaurants/[slug]/layout.tsx`, `@panel/default.tsx`,
    `@panel/(.)products/[productId]/page.tsx` ; `DishDetail` sert la page du plat et le panneau ;
  - le message « Ajouté » monte au-dessus des onglets et de « Voir le panier » sous 905 px (`--djafat-toast-offset`,
    `globals.css`) ; la rangée des catégories et la colonne se collent sous la barre (`--djafat-site-header-height`).
- L'onglet actif suit une mesure au défilement (une fois par image, `sectionBeingRead` dans `lib/menu-view.ts`) et non
  plus un `IntersectionObserver` : le parcours du navigateur (1re passe) a montré qu'un toucher sur « Boissons », la
  dernière catégorie, laissait « Plats » actif — la page ne peut pas descendre assez pour que le titre passe sous la
  rangée, et l'observateur gardait la première section visible. Règle retenue : la dernière section dont le titre a
  passé la ligne (bas de la rangée + 8 px) ; en bas de page, la dernière section à l'écran ; l'onglet touché reste actif
  jusqu'à ce que la personne fasse défiler elle-même (molette, toucher, clavier, appui — la barre de défilement aussi).
- Recherche du menu : la petite croix du navigateur (`type="search"`) est masquée, comme dans la recherche du site
  (`SiteSearch.module.css`) ; il reste une seule croix sur la rangée, « Fermer la recherche ».
- Après la revue (`review.md`) :
  - kit : `useOverlay` rend `isOnTop()` ; le `Popover` ignore un appui tant qu'une fenêtre est ouverte par-dessus
    (« Retirer » dans le mini-panier ne faisait rien à la souris) ;
  - le panier de la page : pas d'« Annuler » avant la première lecture d'un client connecté ; une réponse de changement
    passe avant une lecture en route ; résultat `full` (déjà 99) ;
  - `/panier` suit les autres onglets (`storage`, retour sur l'onglet) et relit sans repasser par le chargement ;
  - le focus après un retrait confirmé : `ConfirmDialog` reçoit `returnFocus` ;
  - le panneau d'un plat a `loading.tsx` et `error.tsx` ;
  - la barre du site écrit sa hauteur mesurée ; le bandeau d'ordinateur s'arrête à 240 px (spec) ;
  - un compteur ne parle que s'il est utilisé, et dit « 99 au plus » ; « Note » est dit avant la note du restaurant.
- Écart au brief : les scénarios du « + » sont testés dans `RestaurantMenu.spec.tsx` (qui rend `DishAddButton`) et
  ceux de `/panier` dans `app/panier/CartConfirm.spec.tsx` (le catalogue est lu une fois par fichier de test, il fallait
  un fichier où il porte les minimums dès le début).

## Tests

| Fichier                                                | Scénarios                                                                                                                                            |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/lib/menu-view.spec.ts`                   | SPEC-041-01-SC03 à SC08                                                                                                                              |
| `apps/web/src/lib/minimum.spec.ts`                     | SPEC-041-03-SC05 à SC07                                                                                                                              |
| `apps/web/src/lib/site-cart-store.spec.ts`             | SPEC-041-02-SC01, SC02, SC08 à SC12 ; SPEC-041-03-SC02, SC04, SC08, SC09, SC12                                                                       |
| `apps/web/src/components/menu/RestaurantMenu.spec.tsx` | SPEC-041-01-SC01 à SC08 ; SPEC-041-02-SC01 à SC04, SC08 à SC12 ; 041-03-SC03                                                                         |
| `apps/web/src/components/ProductOptionsForm.spec.tsx`  | SPEC-041-02-SC07 ; SPEC-041-01-SC07                                                                                                                  |
| `apps/web/src/components/cart/CartColumn.spec.tsx`     | SPEC-041-03-SC11, SC12                                                                                                                               |
| `apps/web/src/components/cart/MiniCart.spec.tsx`       | SPEC-041-03-SC10, SC03 (jusqu'à « Retirer », le focus reste dans le mini-panier)                                                                     |
| `apps/web/src/components/cart/LineStepper.spec.tsx`    | SPEC-041-02 « Erreurs » (99 au plus), un seul compteur lu (revue #9, #10)                                                                            |
| `apps/web/src/components/site/SiteHeader.spec.tsx`     | la hauteur mesurée de la barre (revue #11)                                                                                                           |
| `packages/ui/src/overlay/useOverlay.spec.tsx`          | une fenêtre ouverte depuis un `Popover` ne le ferme pas (revue #1)                                                                                   |
| `apps/web/src/app/panier/CartConfirm.spec.tsx`         | SPEC-041-03-SC01 à SC09 (client connecté et visiteur)                                                                                                |
| `apps/web/src/lib/site-emoji.spec.ts`                  | SPEC-041-04-SC01                                                                                                                                     |
| `packages/ui/src/feedback/Toast.spec.tsx`              | SPEC-041-02-SC08 ; tests d'appui (clé, message sans action)                                                                                          |
| `packages/ui/src/catalog/ProductCard.spec.tsx`         | tests d'appui (l'action hors du lien, la carte sans action)                                                                                          |
| `scripts/e2e/browser/restaurant-page.spec.mjs`         | SPEC-041-01-SC01, SC02, SC09 ; SPEC-041-02-SC05 à SC07 ; 041-03-SC10, SC11 ; 041-04-SC02 (panier de 2 plats : page, panneau, `/panier`, mini-panier) |
| `scripts/e2e/browser/order-journey.spec.mjs`           | SPEC-041-04-SC04 (le parcours ajoute depuis le panneau, voit « Ajouté au panier »)                                                                   |

## Captures (étape 7)

Build de production sur le banc (`pnpm test:e2e --serve`, base neuve), script `.cache/e2e/capture-041.mjs` (non
versionné). Chaque capture attend que les photos à l'écran soient arrivées. Les 20 captures sont refaites sur le build
d'après la revue (bandeau à 240 px au plus, constat #13) et relues.

| Capture                                                                                      | Critère                                                                     | Constat                                                                      |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `exec-restaurant-{320,360,390,768,1024,1366,1920}.png`, `exec-restaurant-{390,1366}-entiere` | SPEC-041-01-SC09, SPEC-041-04-SC01/02 : 16:9 puis bandeau, icônes, colonnes | conforme ; à 768 px la couverture 16:9 occupe ~400 px, comme la spec le veut |
| `exec-recherche-390.png`                                                                     | SPEC-041-01 point 3                                                         | corrigé : la croix du navigateur doublait « Fermer la recherche »            |
| `exec-plat-panneau-{390,1366}.png`                                                           | SPEC-041-02-SC05                                                            | conforme (1re série prise avant l'arrivée de la photo, refaite)              |
| `exec-ajoute-390.png`                                                                        | SPEC-041-02-SC08, Q26                                                       | message au-dessus de « Voir le panier », compteur « − 1 + » sur le plat      |
| `exec-autre-restaurant-390.png`                                                              | SPEC-041-02-SC10                                                            | conforme, deux choix                                                         |
| `exec-colonne-minimum-1366.png`, `exec-mini-panier-1366.png`                                 | SPEC-041-03-SC05, SC10, SC11                                                | conforme ; bouton gris « Il manque 200 FCFA »                                |
| `exec-panier-{390,1366}.png`, `exec-retirer-390.png`                                         | SPEC-041-03-SC01, SC05                                                      | conforme ; les « − » / « + » de `/panier` restent en texte (déjà ainsi)      |
| `exec-restaurant-pause-390.png`                                                              | SPEC-041-01-SC07                                                            | « Fermé temporairement », « + » grisés                                       |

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

## Bloquants

- Aucun.

## Dernière vérification

- `verify --full` (2026-12-19 14:36 UTC, état final du code et des specs) : rapport `verification.md`, base isolée
  `djafat_e2e` recréée, Redis 13, secrets jetables et variables de la CI, aucun `.env`. Tout passe sauf `e2e`, que
  l'outil compte comme nouvel échec : SPEC-037-01-SC02 reçoit 409 « MFA is already enabled », car `test:int` a déjà
  enrôlé l'admin du seed dans la même base (`review.md` §1). Pas « tout vert ».
- Parcours du navigateur seul (`pnpm test:e2e --no-build`, base neuve, même build, 14:37 UTC) : 9 passés sur 9.
- `pnpm verify:fast` (2026-12-19 14:51 UTC, état final) : format, specs, hygiene, arch, lint (10/10), typecheck (10/10), tests unitaires (10/10) passent.
- Banc servi après coup : « Retirer » dans le mini-panier, à la souris, retire le plat (constat #1) ; 20 captures et
  mesures refaites.

## Reste à faire

- Fusion dans `main` quand toutes les vérifications de la CI (Linux et Windows) sont vertes ; puis l'essayer sur un
  vrai téléphone (F-01 du plan de suivi).
- Besoin côté serveur pour le propriétaire : noté **B-84** dans `docs/PLAN-DE-SUIVI.md` §3.5 (FEAT-041-Q20).
- À proposer : une base neuve pour `e2e` dans `verify --full` (`scripts/pipeline/verify.mjs`).
