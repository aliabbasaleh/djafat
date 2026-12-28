# FEAT-043 — Avancement

<!--
Journal ordinaire (pas un moteur de workflow) : c'est ce que lit
/feature-resume pour reprendre. Mettre à jour à la fin de chaque étape.
Un résultat de vérification n'est valable que pour le commit indiqué :
après toute modification de code, spec, capture ou config qualité, relancer.
-->

| Étape                   | Statut | Date       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------- | ------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| Intake                  | fait   | 2026-12-20 | `feature.md` transcrit des réponses et confirmé ; un troisième tour à l'intake (« Recommander » existe déjà, FEAT-027) ; 9 captures « actuel » prises et lues (banc `run.mjs --serve`, base neuve). Voir « Intake ».                                                                                                                                                                                                                |
| Specs                   | fait   | 2026-12-20 | SPEC-043-01 (points de confiance, bande), 02 (« Recommander » : vérifier avant le panier, fermé ou absent, « Mes commandes »), 03 (la carte de l'accueil), 04 (la rangée de filtres) ; `draft`, v1 ; chaque critère couvert, `check:specs` sans erreur.                                                                                                                                                                             |
| Grill-me                | fait   | 2026-12-20 | Q01 à Q12 tranchées par l'utilisateur ; Q13 à Q27 hypothèses (aucune bloquante). SPEC-043-02 : vérifier les plats avant toute question (Q13). Specs `clarified`, v1.                                                                                                                                                                                                                                                                |
| Brief                   | fait   | 2026-12-20 | Écrit après le grill-me, versions épinglées `@1` ; une ligne par fichier avec sa couche, une par scénario avec l'oracle cité.                                                                                                                                                                                                                                                                                                       |
| Tests dérivés des specs | fait   | 2026-12-20 | Écrits d'abord : 49 nouveaux tests en échec pour la bonne raison (fonctions, composants absents, ancien comportement), 13 déjà verts (ce qui reste « comme aujourd'hui »). Voir « Tests ».                                                                                                                                                                                                                                          |
| Implémentation          | fait   | 2026-12-20 | `verify:fast` tout vert ; parcours du navigateur : 13 tests des autres features verts, ceux de FEAT-043 corrigés puis 4/4 verts sur la dernière construction. Voir « Implémentation » et « Captures ».                                                                                                                                                                                                                              |
| Captures (7 tailles)    | fait   | 2026-12-20 | 50 vues prises sur la dernière construction (base de test du banc), aucune plus large que l'écran ; 21 gardées (`assets/exec-*`, 390 et 1366 px, et les états), toutes ouvertes et lues. Un constat corrigé (la catégorie choisie hors de l'écran). Voir « Captures ». Mesures : deux constats (liste 98, accueil 0,16) corrigés ; SPEC-043-01, 03, 04 en v2 ; toutes les pages du site à 100, décalage sous 0,1. Voir « Mesures ». |
| Revue qualité           | fait   | 2026-12-20 | Sous-agent `spec-reviewer` : 1 majeur, 8 mineurs, 8 notes ; le majeur et les 8 mineurs corrigés, 2 notes faites, 1 sans objet, 4 laissées avec leur raison, la dernière à l'étape PR. SPEC-043-01, 03, 04 en v3. Parcours du navigateur 19/19 ; captures de la liste refaites. Voir `review.md` et « Revue ».                                                                                                                       |     |
| PR                      | prête  | 2026-12-20 | `pr.md` ; version 0.50.0, ligne du journal de `docs/ROADMAP.md`, R-14 et R-15 cochées dans `docs/REFONTE-CE-QUI-RESTE.md` ; specs `implemented`. Rien de commité ni d'envoyé sans l'accord de l'utilisateur.                                                                                                                                                                                                                        |     |

## Décisions

- Huit réponses de l'utilisateur en deux tours, toutes « Recommended », puis le document confirmé (« Yes, build
  directly ») ; puis, à l'intake, trois réponses sur « Recommander » (toutes « Recommended ») : voir l'en-tête de
  `feature.md`.
- Branche `feat/accueil-liste` depuis `cd00c9e` (`main`, 0.49.0) ; la synchronisation `docs_2` S-115 (non commitée) y est
  aussi, pour un commit à part. Rien n'est envoyé sans l'accord de l'utilisateur.
- Aucune PR ouverte du propriétaire ne touche `apps/web`, `packages/ui` ni `packages/tokens` (#53, #58, #61, #65, #67,
  backend, inchangées depuis le 14 déc. ; vérifié le 20 déc.).

## Intake

`pnpm check:specs` : la feature n'a plus que les erreurs « critère non couvert par une spec » (statut `ready`, les specs
viennent à l'étape suivante). Deux corrections de forme faites dans le document (l'identifiant de la feature suivante, qui
n'existe pas encore, remplacé par « la feature suivante » ; le tableau des références ajouté).

Le code existant, critère par critère :

- **AC01** (points de confiance) : absents. L'en-tête de l'accueil est `apps/web/src/app/page.tsx:59-65` (salut, titre,
  `SearchForm`). Le site propose bien les espèces et le mobile money (`docs/PLAN-DE-SUIVI.md` §1).
- **AC02** (« Votre dernière commande ») : absente. L'accueil est rendu par le serveur ; le salut est un îlot client
  (`components/HomeGreeting.tsx`, lit l'utilisateur gardé). De quoi la construire : `api.orders.listMine`
  (`packages/sdk/src/orders.ts:111`, les plats en noms et quantités, l'identifiant du restaurant) et l'index du catalogue
  (`lib/catalog-index.ts:53-76` : nom, slug et état `availability` de chaque restaurant public).
- **AC03, AC04** (« Recommander ») : **existe déjà** pour « Mes commandes » (FEAT-027, SPEC-027-05 R4) :
  `lib/reorder.ts` (lit `GET /orders/:id`, ajoute chaque plat qui a son identifiant avec ses options, le premier avec
  `replaceCart`, nomme ceux refusés), `app/commandes/MyOrders.tsx:104-145` (la question « Remplacer votre panier par cette
  commande ? » quand le panier a des plats, `Modal` aux lignes 245-258), le message au panier
  (`lib/cart-handover.ts:105`, `rememberCartNotice`). Écart avec AC04 : `reorder` vide le panier **avant** d'ajouter
  (`if (replaceCart) await client.cart.clear()`) — si rien ne peut être remis après « Remplacer », le panier reste vide.
- **AC05** : `MyOrders.tsx:217-231` met « Recommander » sur toute commande passée (livrée, annulée, refusée, expirée),
  sans regarder si le restaurant est ouvert ni s'il est encore sur le site (SPEC-027-05 R4 : « Un restaurant fermé
  n'empêche pas »). Ce qui change : « Fermé pour le moment », et rien pour un restaurant absent.
- **AC06** (bande) : absente de l'accueil ; les inscriptions existent : `/compte?inscription=livreur` et
  `/compte?inscription=restaurant` (`app/a-propos/page.tsx:27-28`, `components/account/WorkSection.tsx`).
- **AC07 à AC09** (liste) : `app/restaurants/page.tsx:84-186` rend `SearchForm` avec `showFilters`
  (`components/SearchForm.tsx`) : une case « Ouvert maintenant » et une liste « Trier par » (VIS05, VIS06) ; aucune
  catégorie sur la liste. La pagination garde `search`, `openNow`, `sort` (lignes 173-180) ; sans résultat, « Aucun
  résultat » (lignes 127-132). Les catégories de l'accueil mènent à `/restaurants?search=<nom>`
  (`components/CategoryChipRow.tsx:21`).
- **Serveur** (rien à changer) : `GET /restaurants` accepte `openNow`, `sort` (`recommended`, `rating`,
  `delivery_time`, `name` — `apps/api/src/modules/catalog/restaurant-sort.ts:3`), `search` (nom, plats et rubriques,
  `catalog.service.ts:318-330`) ; `GET /categories` rend des noms regroupés d'un restaurant à l'autre, sans identifiant
  (`catalog.service.ts:359-375`). Son `categoryId` ne vise qu'une rubrique du menu d'un seul restaurant
  (`catalog.service.ts:311-317`) : d'où la recherche par nom, et une tâche B- pour un vrai filtre.
- **Kit** : `Drawer` avec `side="bottom"` (`packages/ui/src/overlay/Drawer.tsx:16`), `AdaptiveDialog`, `Popover`,
  `CategoryChip` (`packages/ui/src/catalog/CategoryChip.tsx`), `Modal`. La barre du haut est collante
  (`components/site/SiteHeader.module.css:25`).
- **Plan** : F-15 (« Recommander » en une seule demande) attend B-47 ; FEAT-043 garde une demande par plat, comme
  aujourd'hui.

Les images : les 9 références (`feature.md`, VIS01 à VIS09) ont été ouvertes et lues. Le « 👋 » du salut (VIS03, VIS04)
vient du kit (`packages/ui/src/feedback/Greeting.tsx`) et y est gardé exprès (SPEC-025-04-SC01, test
`brand-invariants.spec.ts`) : hors de R-14, inchangé.

Questions : aucune bloquante. Le troisième tour (« Recommander » qui existe déjà) est tranché ; les détails techniques
iront dans `clarifications.md`.

## Tests

Écrits avant le code (`/feature-tests`), chacun cite son scénario. Fichiers : `lib/reorder.spec.ts` (étendu),
`app/commandes/MyOrders.spec.tsx` (étendu), `components/LastOrderCard.spec.tsx` et `LastOrderCard.unreadable.spec.tsx`
(fichier à part : la liste publique est gardée par page, comme `SiteSearch.unreadable.spec.tsx`), `lib/restaurant-filters.spec.ts`,
`components/RestaurantFilters.spec.tsx`, `app/page.spec.tsx`, `app/restaurants/page.spec.tsx`,
`scripts/e2e/browser/home-and-list.spec.mjs` ; `test/fake-api.ts` gagne `catalog.getProduct`, `productDetail`,
`offerProducts`.

Premier passage, sur le code d'avant : 49 échecs pour la bonne raison, 13 verts — les comportements qui restent (la
question puis « Remplacer » ou « Annuler », toutes les commandes passées avec « Recommander », la recherche qui garde
les filtres et la pagination, le lien de la catégorie de l'accueil).

Tests de FEAT-027 (Q23) : gardés avec leurs identifiants et leurs valeurs attendues ; leur faux client répond à
`getProduct`. Une seule attente change, et elle cite SPEC-043-02 : dans SPEC-027-05-SC04 (`MyOrders.spec.tsx`),
`orders.get` « pas appelé » après « Annuler » devient « appelé une fois » — la commande et ses plats sont maintenant lus
avant la question (SPEC-043-02 point 1) ; « non ne change rien » reste vérifié (ni vidage, ni ajout, ni `/panier`). Dans
`lib/reorder.spec.ts`, les scénarios SPEC-027-05 passent par les deux étapes (`checkAndReorder` = `planReorder` puis
`applyReorder`), mêmes valeurs attendues.

Trois erreurs dans mes nouveaux tests, corrigées avant qu'ils aient jamais été verts (aucune attente de la spec
changée) : une recherche de rôle par expression régulière (non prise en charge par Testing Library, remplacée par la
liste des liens et boutons de la rangée) ; le nom d'un restaurant présent deux fois dans sa carte ; et SPEC-043-03-SC04,
qui attendait un message de panier vide — quand tous les plats reviennent, le site n'en garde aucun
(`rememberCartNotice`), et la spec demande seulement qu'aucun plat ne soit nommé.

## Implémentation

- `lib/reorder.ts` : `planReorder` (lit la commande, puis chaque plat distinct par `GET /products/:id`, en parallèle ;
  lecture seule), `nothingToReorder`, `applyReorder` (vide si « Remplacer », ajoute, nomme dans l'ordre de la commande),
  `reorderOffer`. **`reorder` est gardé** pour « Le délai de paiement est passé » (`app/panier/PaymentTimeUp.tsx`,
  FEAT-028 SPEC-028-02 R9), un troisième appelant que le brief n'avait pas vu : le panier n'y est jamais vidé
  (`replaceCart: false`), le défaut d'AC04 ne s'y produit pas ; hors de SPEC-043-02, son comportement ne change pas
  (test `SPEC-028-02 R9` ajouté : il ne relit pas les plats).
- `components/useReorder.tsx` : le parcours commun ; la question réutilise `components/cart/ConfirmDialog.tsx`
  (FEAT-041, `AdaptiveDialog`), qui gagne deux props facultatives (`cancelLabel`, `confirmVariant`) — ses valeurs par
  défaut (« Garder », bouton `danger`) ne changent pas pour le panier.
- `app/commandes/MyOrders.tsx` : `useReorder`, « Fermé pour le moment » ou rien selon `reorderOffer` ; le `Modal` et
  ses styles retirés.
- `components/LastOrderCard.tsx` (+ CSS), `lib/catalog-index.ts` (`availabilityById`), `lib/restaurant-filters.ts`,
  `components/RestaurantFilters.tsx` (+ CSS), `components/SearchForm.tsx` (`showFilters` retiré, `keep` en champs
  cachés), `app/restaurants/page.tsx` (rangée, catégories, « Aucun restaurant ne correspond »), `app/page.tsx` (+ CSS).

`pnpm verify:fast` (2026-12-20 05:54 UTC, `cd00c9e` + changements non commités) : format, specs, hygiène, architecture,
lint, typecheck, tests unitaires — tout « ok ». Un premier passage avait trouvé une erreur de lint nouvelle dans
`test/fake-api.ts` (fonction `async` sans `await`), corrigée.

### Parcours du navigateur (premier passage)

`FRESH=1 e2e.sh` (base neuve, construction de production, 2026-12-20) : 13 verts, 2 en échec, tous deux dans le nouveau
fichier `home-and-list.spec.mjs`, et dus au test : la cale qui donne de quoi défiler était hors du bloc de la rangée (une
rangée collante ne reste que dans son bloc ; avec 4 restaurants sur une ligne à 1366 px, le bloc finit avant 600 px), et
la fenêtre de tri mesurée pendant qu'elle montait encore. Corrigé (la cale dans le bloc de la liste, l'attente de la fin
des animations) ; le fichier passe 4/4 sur la construction finale. Le parcours entier sera relancé sur une base neuve
avec `verify --full`.

## Captures

Script `.cache/e2e/capture-043-exec.mjs` (non suivi) sur le banc : l'accueil visiteur et client, la liste aux 7 tailles
(`scrollWidth − innerWidth` ≤ 0 partout) ; la fenêtre de tri (390) et le menu (1366) ; la liste filtrée, vide, défilée ;
« Mes commandes » ; « Recommander » depuis l'accueil avec un plat au panier (la question, puis « Remplacer » et
`/panier`, dans l'écran aux 7 tailles) ; Chez Fatimé fermé un instant (horaires du propriétaire, remis ensuite) pour
« Fermé pour le moment » sur la carte et dans « Mes commandes ».

Lu sur les images : les points en lignes (390) et en colonnes (1366) ; la carte entre les points et « Catégories » ; la
bande en dernier ; la rangée sous la recherche, de côté à 390 px, sur une ligne à 1366 px, collée sous la barre une fois
défilée ; la fenêtre par le bas et le menu sous la puce, « Recommandés » marqué ; les puces choisies pleines ; « Aucun
restaurant ne correspond » et « Retirer les filtres » ; la question par le bas (390) et au centre (1366), « Annuler »
d'abord ; `/panier` avec les plats de la commande ; « Fermé pour le moment » à la place du bouton.

Constat corrigé : à 390 px, sur `?search=Pizzas`, la puce « Pizzas » choisie était hors de l'écran (à droite) — le choix
ne se voyait pas (SPEC-043-04 point 6). La rangée défile maintenant de côté jusqu'à la puce choisie, juste assez pour
la montrer (test du navigateur `SPEC-043-04-SC05 (point 6)`). Limite qui reste : sur un téléphone, « Ouvert maintenant »
et « Trier » choisis passent alors à gauche, hors de l'écran — la rangée est plus longue que l'écran ; la recherche
montre « Pizzas » et un glissement les rend visibles.

## Mesures (`measure.mjs --pages=site`, 3G lente, 412 × 823 px)

Premier passage (construction avant correction) : deux constats contre « accessibilité 100 et décalage sous 0,1 ».

- `site-liste` : accessibilité 98, `heading-order` — le nom de chaque restaurant en titre de niveau 3 juste sous
  « Restaurants » (niveau 1). Déjà le cas en 0.49.0 (la liste n'était pas mesurée avant ; `measure.mjs` la mesure
  depuis FEAT-043). Corrigé : la carte du kit prend `headingLevel` (3 par défaut, l'accueil ne change pas), la liste
  passe 2 ; même rendu (capture à 390 px identique au pixel près).
- `site-accueil` : décalage 0,16. `measure.mjs` mesure l'accueil **connecté** (le client de démonstration) : FEAT-043-Q16
  disait « en visiteur », c'était faux. Relevé dans un vrai navigateur (`PerformanceObserver`) : le salut, arrivé à
  1,8 s, pousse toute la page de 77 px (0,077, déjà en 0.49.0) ; la carte, à 2,2 s, pousse « Catégories » et
  « Restaurants » de 208 px (0,084). Corrigé pour le salut : une marque posée sur `<html>` avant le premier affichage
  (`lib/pre-paint.ts`, d'après la session déjà gardée) et une place cachée de la même taille (`HomeGreeting`) — SPEC-043-01
  v2 point 6, SC06. La carte garde son décalage d'une fois (Q16 revue : garder sa place demanderait de retenir dans le
  navigateur qu'elle était là, contraire à SPEC-043-03 R3, ou un cadre vide chez tous les clients connectés).
  SPEC-043-01, 03 et 04 en v2, brief régénéré.

Après correction (nouvelle construction) :

| Page             | Accessibilité | Décalage | Performance | LCP    |
| ---------------- | ------------- | -------- | ----------- | ------ |
| `site-accueil`   | 100           | 0,084    | 70          | 6,8 s  |
| `site-liste`     | 100           | 0,001    | 70          | 13,0 s |
| `site-commandes` | 100           | 0,001    | 70          | 10,4 s |
| autres pages     | 100           | ≤ 0,008  | 70 à 72     |        |

Décalage de l'accueil relevé dans un vrai navigateur (4G lente), client avec une commande livrée : 0,084 à 412 × 823,
0,085 à 390 × 844, 0,038 à 360 × 640 (le salut : 0,0006) ; visiteur : 0. Le test du navigateur `SPEC-043-01-SC06` vérifie,
pour un client et un visiteur à 360 et 1366 px, que le titre est au même endroit au premier affichage (scripts du site
retenus, la marque posée, la place de 85 px à 360 px) et après.

## Revue

`review.md` : 17 constats du sous-agent `spec-reviewer`, chacun vérifié dans le code avant d'être traité.

- **Majeur, corrigé** : après une puce de catégorie, le champ de recherche gardait l'ancien texte (Next garde l'état
  d'un composant quand seule l'adresse change de paramètres). Le formulaire est reconstruit quand la recherche change ;
  nouveau test du navigateur qui touche les puces (en échec sur l'ancienne construction : « poulet » au lieu de
  « Pizzas »).
- **Mineurs, corrigés** : la carte de l'accueil sur une hauteur fixe (nom et plats sur une ligne, « … »), SC08 ; la
  marque de session suivie à la connexion et à la déconnexion ; le bouton « Recommander » de l'accueil garde le focus
  pendant la vérification ; la liste publique relue après 5 minutes (Q28) ; une option sans identifiant met le plat de
  côté ; « Aucun résultat » au-delà de la dernière page ; la rangée sur une ligne à toutes les largeurs (deux listes :
  « Ouvert maintenant » et « Trier » restent, les catégories défilent — Q18 revue) ; le test « la bande en dernier »
  renforcé.
- **Notes** : l'exception du script en ligne écrite dans `docs/12` §D.3 ; le cas 403 et un témoin pour le test
  « restaurant absent » ajoutés ; laissées, avec leur raison dans `review.md` : le renommage de `reorder` (FEAT-028),
  la place du salut qui recopie les tailles du kit, le message de « Mes commandes » en haut de page (conforme à la spec),
  le renvoi dans SPEC-027-05 (une nouvelle version rendrait le brief de FEAT-027 périmé).

Après les corrections (banc reconstruit sur une base neuve, 2026-12-20) : parcours du navigateur entier 19/19 ; tests
unitaires du site verts ; `pnpm verify:fast` tout « ok ».

### Captures après la revue

Script `.cache/e2e/capture-043-list.mjs` (non suivi) : la liste aux 8 largeurs (320 à 1920 px, dont 905), la fenêtre
de tri (390) et le menu (1366), la liste filtrée, vide et défilée — toutes refaites, la rangée ayant changé de
balisage ; Chez Fatimé ouvert toute la journée, comme les premières. La rangée : 72 px de haut sous 905 px, 68 px à
partir de 905 px, une ligne partout ; aucune page plus large que l'écran. Lu sur les images : la rangée sur une ligne à
905 et 1366 px, les catégories coupées au bord et qui défilent ; le menu « Trier » entier sous sa puce à 1366 px ; à
390 px, « Pizzas » choisie amenée dans l'écran.

Script `.cache/e2e/capture-043-review.mjs` : à 1366 px avec 20 catégories (copies des puces), la rangée reste sur une
ligne, l'anneau du focus entier ; une longue commande (six plats aux noms longs, réponse simulée) : la ligne des plats
coupée par « … » à 390 et 1366 px (`exec-accueil-longue-commande-390.png`). Une première prise à 905 px montrait trois
photos cassées : les photos d'essai viennent d'un site distant par l'optimiseur d'images de Next, dont la première
lecture à cette taille avait échoué ; relancée, toutes chargées (contrôle `.cache/e2e/img-check-043.mjs`) — sans lien
avec FEAT-043.

SPEC-043-02-SC11, tel qu'écrit (`.cache/e2e/reorder-commandes-043.mjs`) : depuis « Mes commandes », avec un Jus de
bissap au panier, « Recommander » puis « Remplacer » : `/panier` montre 2 × Frites, la commande, et plus le jus ; dans
l'écran aux 7 tailles (`exec-commandes-recommander-panier-{390,1366}.png`). Jusque-là, ce parcours n'avait été pris que
depuis la carte de l'accueil.

### Mesures après la revue

`measure.mjs --pages=site` (même profil, client de démonstration avec des commandes livrées) :

| Page              | Accessibilité | Décalage | Performance | LCP    |
| ----------------- | ------------- | -------- | ----------- | ------ |
| `site-accueil`    | 100           | 0,084    | 70          | 6,8 s  |
| `site-liste`      | 100           | 0,001    | 72          | 6,8 s  |
| `site-commandes`  | 100           | 0,001    | 72          | 10,2 s |
| `site-restaurant` | 100           | 0,001    | 71          | 7,2 s  |
| `site-plat`       | 100           | 0,001    | 70          | 10,6 s |
| `site-panier`     | 100           | 0,001    | 72          | 10,2 s |
| `site-commande`   | 100           | 0,008    | 70          | 11,2 s |
| `site-compte`     | 100           | 0,001    | 70          | 8,8 s  |

Le LCP de la liste passe de 13,0 s à 6,8 s entre les deux passages ; rien dans les corrections ne l'explique (le cache
de l'optimiseur d'images était chaud au second) : pas compté comme un gain. Décalage de l'accueil dans un vrai
navigateur : client 0,084 (412 × 823), 0,085 (390 × 844), 0,038 (360 × 640), le salut 0,0006 ; visiteur 0.

## Bloquants

- Aucun.

## Reste à faire

- `verify --full` sur l'état final fait (2026-12-20 10:30 UTC : tout passe, `verification.md`), puis `verify:fast`
  après les derniers documents (10:32 UTC, tout passe). Reste l'accord de l'utilisateur pour commiter et envoyer (la
  synchronisation `docs_2` S-115 dans un commit à part, avant).
- Ensuite : R-17 (formulaires des adresses et du profil), la feature suivante.
