# FEAT-045 — Avancement

<!--
Journal ordinaire (pas un moteur de workflow) : c'est ce que lit
/feature-resume pour reprendre. Mettre à jour à la fin de chaque étape.
Un résultat de vérification n'est valable que pour le commit indiqué :
après toute modification de code, spec, capture ou config qualité, relancer.
-->

| Étape                   | Statut   | Date       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait     | 2026-12-25 | deux séries de questions (« Questions, then build directly ») ; 5 captures de `main` (0.51.1) prises et ouvertes (VIS01–VIS05) ; puis le troisième message de l'utilisateur pendant la construction (F-05 retiré, le site pour les clients seulement)                                                                                                                                                                                 |
| Specs                   | fait     | 2026-12-26 | SPEC-045-01 à 06 ; SPEC-045-01 v3 (le site pour les clients seulement à la place de F-05, puis la connexion depuis le lien d'un autre portail, SC08, SC09), SPEC-045-02 v3 (les revues des paiements, SC16 à SC18), SPEC-045-05 v3 (F-70 coché après le passage Windows) ; d'autres features notées : SPEC-022-01 v4, 022-08 v7, 023-05 v3, 028-02 v2, 029-01 v3, 029-04 v4, 031-03 v2, 043-01 v5, 044-05 v3, leurs briefs réépinglés |
| Grill-me                | fait     | 2026-12-26 | `clarifications.md` : Q01–Q08, Q24, Q25, Q36 tranchées (utilisateur), Q05 remplacée par Q24 ; Q11, Q13–Q23, Q26–Q35 hypothèses, à confirmer par l'utilisateur ; Q09 et Q10 sans objet ; Q12 ouverte (cocher R-18 ?), non bloquante                                                                                                                                                                                                    |
| Brief                   | fait     | 2026-12-26 | `brief.md` épingle 01@3, 02@3, 03@1, 04@1, 05@3, 06@1 ; réécrit après le retrait de F-05, puis pour les versions 3                                                                                                                                                                                                                                                                                                                    |
| Implémentation et tests | fait     | 2026-12-26 | après la dernière correction : site 71 fichiers / 637 tests verts, vérification des types et `eslint` sans erreur ; tout est relancé avant la PR (plus bas)                                                                                                                                                                                                                                                                           |
| Banc (SC15, R-25, F-04) | fait     | 2026-12-26 | 18/18 sur une construction neuve de la branche finale (1,7 min) ; avant, 18/18 le 25 déc. sur la construction d'alors                                                                                                                                                                                                                                                                                                                 |
| R-18                    | fait     | 2026-12-26 | départ et branche mesurés, égaux ; `experimental.inlineCss` essayé, retiré (perte sur la page d'un restaurant) ; arrêt (R4) ; la ligne R-18 réécrite ; mesurée sur la construction finale : à 26 ms au plus de `main` ; Q12 à trancher                                                                                                                                                                                                |
| Visuel                  | fait     | 2026-12-26 | captures refaites sur la construction finale, comparées une à une à celles du 25 déc. et vues : l'inscription du livreur changée comme prévu (S4), quatre vues de l'accueil changées par l'heure seulement, cinq identiques ; une nouvelle, le paiement après « J'ai payé » (Q34)                                                                                                                                                     |
| Revue qualité           | fait     | 2026-12-26 | sept passages par des relecteurs neufs (plus bas), le dernier arrêté avant son rapport, à la demande de l'utilisateur ; `verify --full` sur `ec76a2e`, la branche à jour de `main` (16:29 à 16:35 UTC) : les 13 passent ; `review.md` : prêt pour la pull request                                                                                                                                                                     |
| PR                      | en cours | 2026-12-26 | PR #82 ouverte le 26 déc. sur `0e45cf2`, toutes ses vérifications au vert (Linux et Windows) ; F-70 cochée avec la 0.52.1 sur son passage Windows ; la fusion, approuvée par l'utilisateur, une fois les vérifications de nouveau au vert                                                                                                                                                                                             |

## Point de départ

Branche `feat/site-finitions`, partie de `0a16ba7` (`main` 0.51.1 et la synchronisation S-121), sans branche distante.
Deux commits locaux avant le code : `422e33a` (synchronisation docs_2 S-122) et `ee6a587` (feature et clarifications,
fondu ensuite dans le commit de la feature, `922bed3`). Ordre des portails décidé le 2026-12-25 : site, livreur,
admin, restaurant ; une feature et une PR par portail (mémoire `djafat-portal-by-portal`).

## Le changement de cap (2026-12-25, pendant la construction)

Le troisième message de l'utilisateur : « Just use se déconnecte only no need for the other one se deconnecter de tous
les appareil. And also remove that question or advertisement that says do you want to be delivery guy or a restaurant.
The client side must be only for client side no need other portal advertisement and the same for delivery and
restaurant portal ».

- **F-05 retiré (FEAT-045-Q24).** Il était construit et vérifié (le SDK `signOutEverywhere`, la fenêtre
  `SignOutEverywhere.tsx` sur `/compte` et `/profil`, l'essai du navigateur `sign-out-everywhere.spec.mjs`, vert sur le
  banc). Tout est enlevé avant le premier commit du code : `packages/sdk/src/auth.ts`, `auth.spec.ts`,
  `apps/web/src/app/compte/CompteHub.tsx`, `.module.css`, `.spec.tsx` et `lib/session.ts` remis comme sur `main`, puis
  `session.ts` changé pour la revue (n° 8) ; les trois fichiers de F-05 effacés ; SPEC-027-01 et le brief de FEAT-027
  revenus à leur version 2. Rien de F-05 n'est livré ; `POST /auth/logout-all` reste dans l'API. La page Compte garde
  « Déconnexion », « Mon profil » « Se déconnecter ».
- **Le site pour les clients seulement (FEAT-045-Q25, SPEC-045-01 v2, F-85).** Retirés : la bande « Travailler avec
  DJAFAT » de l'accueil, la section des inscriptions de « À propos », le choix « Quel compte voulez-vous créer ? »
  (`AccountTypeChoice.tsx` effacé) et la carte « Travailler avec DJAFAT » de « Mon profil ». « Créer un compte » ouvre
  le formulaire du client ; `?inscription=livreur` ou `restaurant` ouvre « Étape 1 sur 2 », sans « Changer de type ».
- **Gardé, à confirmer (FEAT-045-Q26).** Les liens « Pas encore de compte ? » de l'application livreur et de la console
  restaurant ouvrent toujours leur formulaire sur le site (ces portails n'ont pas d'inscription à eux) ; un compte déjà
  connecté arrive sur « Mon profil » avec la seule carte de ce rôle (`/profil?devenir=…`).
- **Les tests du comportement retiré** (la bande, les cartes, « Changer de type », la carte de « Mon profil » pour
  tous, la fenêtre de F-05) sont réécrits pour dire le nouveau comportement, chacun avec l'ID de son scénario ; aucun
  n'est sauté. `page.spec.tsx`, `SiteFooter.spec.tsx`, `Steps.spec.tsx`, `Profil.spec.tsx`, `CompteHub.spec.tsx`,
  `home-and-list.spec.mjs`. SPEC-043-01-SC03, retiré par sa v4, est tenu par le test qui vérifie l'absence de la bande.
- **Pour les portails livreur et restaurant** : la même règle (rien des autres portails), à vérifier avec leur PR.

## Ce qui a été construit

- **Le site pour les clients seulement (SPEC-045-01 v2, puis v3)** : ci-dessus. Puis, après les revues : connecté
  depuis le lien de l'application livreur ou de la console restaurant, le compte va sur « Mon profil » avec la carte de
  ce type (`/profil?devenir=…`, SC08) ; après WhatsApp, « Créer un compte » ouvre le formulaire du lien, le numéro rempli
  (SC09) ; dans les deux étapes, le focus sur le champ refusé ou sur l'e-mail au retour du code, le compte des étapes à
  droite, la barre dite comme une étape (constats S3 à S6).
- **F-06 (SPEC-045-02).** `api.payments.cancel` ; `payment-memory.ts` (la mémoire `djafat.payments`) et
  `payment-change.ts` (l'ordre et les réponses) ; le panier (`MobileMoneyStep`) et la page de la commande
  (`PaymentPicker`). Trouvé en écrivant les tests de la mémoire : un stockage refusé faisait revenir le compteur des
  changements à 1, et un deuxième « Payer autrement » dans le même panier aurait repris la clé `…-1`, donc rejoué le
  paiement annulé. Le panier garde maintenant son propre compte (`Math.max`) ; le test « SPEC-045-02 R5, R7 — stockage
  refusé » échoue sans la correction (vu) et passe avec. Puis, après les revues : « J'ai payé » vaut pour toute la
  commande, aussi pendant qu'il attend sa réponse et depuis un autre onglet (R1, Q27, Q30, Q33) ; un changement arrêté
  en route règle ce qui est parti et ne remontre pas le paiement touché (SC16, Q28) ; un paiement qu'un autre onglet
  oublie quitte l'écran (SC18) ; une fois « J'ai payé » répondu, ni lien ni espèces, et sa réponse est dite partout,
  « le montant ne correspond pas » compris (Q34) ; le focus ne bouge que s'il était dans le paiement. Enfin, après la
  quatrième vérification (Q35) : « J'ai payé » est indisponible tant que la fenêtre « Payer autrement ? » est ouverte,
  et la fenêtre ne s'ouvre pas pendant qu'il attend sa réponse : un changement arrêté en route et une déclaration ne
  se croisent plus ; chaque réponse garde son heure, et la plus récente, de cet onglet ou d'un autre, est celle qui se
  dit ; dans le panier, un opérateur coché de nouveau redit la réponse de son propre paiement ; quand les espèces
  partent alors qu'elles avaient le focus, il va au titre « Comment voulez-vous payer ? ».
- **Le défaut de l'adresse (SPEC-045-03).** `toAddressInput` envoie `instructions: null` quand on les vide en modifiant.
- **F-73 (SPEC-045-04).** `.next` n'est plus exclu de `apps/web/tsconfig.json` ; `typecheck` efface `.next/types`,
  lance `next typegen`, puis `tsc`. Les trois liens que la vérification refusait sont typés là où ils sont donnés ; le
  garde-fou `typed-routes.spec.ts` (`@ts-expect-error` sur `'/nope'`) et la configuration vérifiée par un test.
- **R-25 pour le site et F-04 (SPEC-045-05).** Deux fichiers d'essai du navigateur (`site-pages`, `network-cut`). Une
  retouche trouvée par eux : la rangée « Recevoir un code par » (« WhatsApp » sortait de son bouton sous 370 px
  environ, FEAT-045-Q22).
- **`measure.mjs` (SPEC-045-06 R6).** `--visitor`, `--runs=N`, `--out=NOM`, `--slow4g` ; le LCP en ms, son élément et
  les demandes échouées. Sans option, il fait ce qu'il faisait.

## Vérifications faites

**Le 2026-12-26, après les deux tests de la cinquième vérification (Y1) :** site `vitest run` — 71 fichiers, 637
tests, tous verts, aucun avertissement dans la sortie ; les quatre fichiers des paiements, 141 tests (la mémoire 15,
le changement 15, la page de la commande 50, le panier 61) ; `tsc --noEmit` du site, `eslint --max-warnings=0` sur les
deux fichiers de test, `check:specs` (0 erreur) et la matrice de FEAT-045 : rien. `pnpm verify:fast` (12:23 UTC,
`ee6a587` et les changements non commités) : format, specs, hygiène, architecture, lint 24/24, types 24/24, tests
unitaires 24/24 — tout passe.

**Le 2026-12-26, après la quatrième correction des paiements (FEAT-045-Q35) — dépassé, deux tests ont suivi :** site
`vitest run` — 71 fichiers, 635 tests, tous verts, aucun avertissement dans la sortie ; les quatre fichiers des
paiements, 139 tests (la mémoire 15, le changement 15, la page de la commande 49, le panier 60). Lancés sur le code
d'avant, 21 tests nouveaux ou réécrits : 16 échouaient, chacun pour la raison attendue ; les 5 autres gardent un
comportement déjà juste. Contre-épreuve : 24 variantes du code, chacune défaisant ou faussant une seule correction ;
23 font échouer au moins un test ; la 24ᵉ (dans le panier, le paiement montré d'un essai arrêté sans réponse claire
n'est plus retiré de l'écran) passait : un test SC16 de plus l'attrape. Les fichiers remis, sommes de contrôle
vérifiées. `tsc --noEmit` du site, `eslint --max-warnings=0` sur les fichiers touchés : rien ; `check:specs` : 0
erreur, et chaque scénario de FEAT-045 a sa preuve (`--matrix`). `pnpm verify:fast` (12:03 UTC, `ee6a587` et les
changements non commités) : format, specs, hygiène, architecture, lint 24/24, types 24/24, tests unitaires 24/24 —
tout passe.

**Le 2026-12-26, après la troisième correction des paiements (périmé : la quatrième a suivi) :** site `vitest run` —
71 fichiers, 621 tests, tous verts ; les quatre fichiers des paiements, 125 tests ; `tsc --noEmit` du site sans
erreur ; `eslint --max-warnings=0` sur les fichiers touchés, rien. Avant la correction, 17 des 22 nouveaux tests
échouaient, chacun pour la raison attendue. Contre-épreuve : sans le retour anticipé des écouteurs `storage` une fois
« J'ai payé » répondu, exactement les deux tests SC18 qui le gardent échouent. `check:specs` : 0 erreur.

**Le 2026-12-25 (périmées : le compte et les paiements ont changé depuis)**, après le retrait de F-05 et la première
revue :

- site : `vitest run` — 71 fichiers, 541 tests, tous verts ; `pnpm --filter @djafat/web typecheck` (types des routes
  générés, puis `tsc`) sans erreur ; `eslint src --max-warnings=0` : une erreur trouvée dans `session.spec.ts`
  (`await` d'une fonction qui ne rend rien), corrigée, puis rien.
- sdk : `vitest run` — 20 fichiers, 151 tests, tous verts (sans les tests de F-05) ; `tsc --noEmit` sans erreur ;
  reconstruit.
- `check:specs` : 0 erreur ; `--matrix FEAT-045` : chaque scénario a son test, ou sa preuve manuelle ou de revue.
- Plus tôt (avant le retrait) : **SPEC-045-04-SC03 (manuel)**, toujours valable (`OrderBar.tsx`, `tsconfig.json` et
  `package.json` du site non touchés depuis) — un lien de `OrderBar.tsx` changé un moment en `href="/nope"` : la
  vérification des types échoue (`TS2322 : Type '"/nope"' is not assignable to type 'UrlObject | RouteImpl<unknown>'`)
  et `next build` aussi
  (`"/nope" is not an existing route. If it is intentional, please type it explicitly with "as Route"`). Le fichier
  remis, les deux passent. La configuration d'avant remise un moment (`.next` exclu) : la vérification échoue sur
  `Unused '@ts-expect-error' directive`, comme prévu.

## `verify --full` (2026-12-26, 16:29 à 16:35 UTC, sur `ec76a2e`, la branche à jour de `main`, sans modification en cours)

Le banc arrêté. Base `djafat_e2e` recréée, migrée et peuplée, Redis 13 vidé, secrets jetables, les seules variables de
la tâche d'intégration de la CI ; le parcours du navigateur sur sa propre base (`djafat_e2e_verify_e2e`, Redis 15).
Rapport : `verification.md`, repris dans `review.md` (section 1).

- Les 13 vérifications passent : `format`, `specs`, `hygiene`, `arch`, `pipeline-tooling`, `prisma`, `typecheck`
  (24/24), `lint` (24/24), `test` (24/24), `build` (16/16), `audit`, `test:int` (73 s), `e2e` (225 s). Aucun nouvel
  échec, aucun échec connu, rien de sauté ni d'indisponible.
- `audit` passe depuis la mise à jour : la base des avis de `main` (PR #80) accepte, avec leur raison, les 7 avis de
  `cron-parser` et de `domutils` qui le faisaient échouer à 15:36 UTC (sur `ee6a587` et les changements non commités :
  12 sur 13), et l'entrée `glob` de l'avertissement en est partie.
- Un passage à 16:13 UTC sur `1bd1bef` donnait déjà les 13 ; ce commit et les deux d'avant ont été refaits ensuite
  (ci-dessous), d'où ce passage-ci. Après lui, sur `ec76a2e` : le site, 71 fichiers et 637 tests, tous verts, aucun
  avertissement ; la matrice de FEAT-045, 0 erreur, identique.
- Après ce passage, des documents seulement (`verification.md`, `review.md`, `pr.md`, `progress.md`) :
  `pnpm verify:fast` — format, specs, hygiène et architecture passent ; lint, types et tests unitaires sautés, aucun
  paquet touché (ils passent dans le passage complet sur `ec76a2e`).

## Avant l'envoi (2026-12-26)

- `pnpm check:audit` (16:22 UTC) : 69 avis, tous dans la base ; aucune erreur, aucun avertissement.
- `gitleaks` 8.24.3 sur les commits de la branche, comme la tâche `gitleaks` de la CI pour une pull request
  (`--no-merges --first-parent 0a16ba7^..HEAD`, la configuration `.gitleaks.toml`). Le premier passage (16:22 UTC, sur
  `1bd1bef`) relève deux `generic-api-key` dans `apps/web/src/lib/payment-memory.spec.ts` (deux tests de SPEC-045-02
  R1) : la clé d'idempotence d'un paiement Tigo de test, `pay-o-1-…`, écrite en toutes lettres — pas un secret, mais
  la CI aurait fait le même relevé sur les commits de la PR. Ce paiement passe maintenant par une fonction `tigo()`,
  comme `airtel()` : la même valeur, les mêmes assertions, les 15 tests du fichier passent, `prettier` et `eslint`
  sans remarque. Rien n'étant envoyé, les trois commits ont été refaits avec ce seul fichier changé — mêmes messages,
  mêmes auteurs et dates d'auteur, même résolution de la fusion, comparés commit par commit : `922bed3`, `199c1cc`,
  `ec76a2e` (avant : `0ce4b33`, `0f3084f`, `1bd1bef`). Le second passage, sur les 4 commits : rien. Aucune entrée
  ajoutée à la configuration de `gitleaks`.
- Relancés juste avant l'envoi : `gitleaks` sur les 6 commits (rien), l'activité du propriétaire (rien de nouveau,
  `main` à `97ac125`), la visibilité du dépôt (public).

## La pull request #82 (2026-12-26)

Ouverte sur `0e45cf2`. Sur GitHub, tout passe : intégration (Postgres et Redis), lint · types · tests · construction,
installation sous Windows, parcours du navigateur, gitleaks, pnpm audit ; « docs (format · specs) » sauté, comme pour
toute PR qui touche au code (son travail principal fait ces vérifications). Le passage Windows donne les temps de F-70
(plus haut) : F-70 cochée avec la 0.52.1, un envoi de plus, approuvé par l'utilisateur.

## Sur le banc (base `djafat_e2e_045` neuve, Redis 13, fournisseurs simulés, Airtel Money et Tigo Cash ouverts dans cette base seulement)

**Sur la construction finale (base neuve, le 2026-12-26) :** `home-and-list.spec.mjs`, `site-pages.spec.mjs` et
`network-cut.spec.mjs` — 18 tests sur 18 en 1,7 min.

**Après le retrait (construction neuve de la branche, le soir du 2026-12-25) :** les trois mêmes fichiers, 18 tests
sur 18 en 1,8 min. L'accueil n'a plus la bande aux 7 tailles et finit sur « Voir tous les restaurants »
(SPEC-045-01-SC01) ; les pages du site, aucune plus large que la fenêtre ; le serveur coupé, des phrases françaises
dans les quatre applications.

**Plus tôt, le même jour :**

- `network-cut.spec.mjs` : 8/8 après deux corrections. La console restaurant : l'interrupteur du kit est une case sous
  son étiquette, l'essai touche l'étiquette (une erreur de l'essai, pas de la console). L'application livreur : après
  le refus d'« En ligne », l'état relu échoue aussi et l'accueil devient « Connexion au serveur impossible. » avec
  « Réessayer » ; c'est du français clair, sans « Failed to fetch » (F-04 tenu), mais pas la phrase que la spec
  prévoyait d'après une lecture du code. La spec dit maintenant ce que l'application fait (FEAT-045-Q21) ; garder
  l'interrupteur et sa phrase quand le réseau manque va sur la liste du portail livreur. L'interrupteur est maintenant
  trouvé par son nom (revue n° 13).
- `site-pages.spec.mjs` : 3/3 après deux corrections de l'essai (le panier vide n'a pas de titre de niveau 1 : son
  titre est celui de l'état vide, « Votre panier est vide », comme la page introuvable ; connectée, la page Compte a
  pour titre « Compte »). 8 pages de visiteur et 7 pages de cliente aux 7 tailles : aucune plus large que la fenêtre.
- **SPEC-045-02-SC15 (manuel).** Une cliente (son propre numéro), deux Frites, « Mobile money », « Commander » :
  l'étape montre Airtel Money (clé `pay-<commande>-airtel_money`, gardée dans la mémoire). La page de la commande
  ouverte de nouveau : « Payer avec Airtel Money » et les instructions redonnées par le serveur. « Choisir un autre
  moyen de paiement », la fenêtre, « Payer autrement » : le paiement Airtel Money est `cancelled` sur le serveur ;
  « Comment voulez-vous payer ? » propose les espèces, Airtel Money et Tigo Cash ; les espèces : la commande est
  `placed`. La mémoire finit à `{ changes: 1, payments: [] }`. Captures : `assets/exec-paiement-1-panier-390.png` à
  `exec-paiement-5-especes-390.png`, ouvertes une à une. Les corrections de la revue changent la logique (le focus,
  « J'ai payé » pour toute la commande, les clés après « Garder »), pas ces écrans : pas de nouvelle capture.

## R-18 (SPEC-045-06)

Protocole, la machine au calme, le banc servi (`run.mjs --serve`) : pour chacun des deux profils, visiteur, l'accueil
et la page de Chez Fatimé, 6 passages (les rapports vont dans `.cache/e2e/lighthouse-{real,slow4g}/<version>/`) :

```bash
node scripts/e2e/browser/measure.mjs --visitor --real --runs=6 --pages=site-accueil,site-restaurant --out=<version>
node scripts/e2e/browser/measure.mjs --visitor --slow4g --runs=6 --pages=site-accueil,site-restaurant --out=<version>
```

**Départ, `main` (0.51.1, `wt-base`), 6 passages :**

| Profil     | Page        | Médiane LCP | Passages (ms)                      | FCP médian | Élément du LCP         |
| ---------- | ----------- | ----------- | ---------------------------------- | ---------- | ---------------------- |
| `--real`   | accueil     | 4017        | 4105, 4017, 4018, 4017, 4007, 4010 | 4017       | le titre de l'accueil  |
| `--real`   | Chez Fatimé | 5780,5      | 7461, 7969, 5562, 5783, 5607, 5778 | 4131,5     | la photo de couverture |
| `--slow4g` | accueil     | 1510,5      | 1509, 1524, 1512, 1503, 1513, 1505 | —          | le titre de l'accueil  |
| `--slow4g` | Chez Fatimé | 2068        | 2549, 2058, 2050, 2071, 2065, 2083 | —          | la photo de couverture |

**Cette branche avant tout changement de vitesse** (la construction du 2026-12-25, `djafat_e2e_045`), 6 passages :

| Profil     | Page        | Médiane LCP | Passages (ms)                      | FCP médian | Écart à `main` |
| ---------- | ----------- | ----------- | ---------------------------------- | ---------- | -------------- |
| `--real`   | accueil     | 4021        | 4026, 4017, 4015, 4025, 4008, 4035 | 4021       | + 4 ms         |
| `--real`   | Chez Fatimé | 5764,5      | 5762, 7888, 5784, 5767, 5759, 5758 | 4114       | − 16 ms        |
| `--slow4g` | accueil     | 1508,5      | 1523, 1495, 1507, 1518, 1507, 1510 | 1508,5     | − 2 ms         |
| `--slow4g` | Chez Fatimé | 2040        | 2092, 2042, 2035, 2038, 1978, 2067 | 1520       | − 28 ms        |

Rien ne bouge (FEAT-045 ne touchait alors ni l'accueil ni la page d'un restaurant) ; accessibilité 100 partout. Le
retrait de la bande, plus tard, enlève un bloc sous le premier écran de l'accueil : sans effet sur l'élément du LCP
(le titre) ; mesuré sur la construction finale, plus bas : rien ne bouge.

**La construction finale** (le 2026-12-26, base neuve, le banc servi, la machine au calme ; 6 passages, accessibilité
100 partout ; l'élément du LCP inchangé, le titre de l'accueil et la photo de couverture) :

| Profil     | Page        | Médiane LCP | Passages (ms)                      | FCP médian | Écart à `main` | Écart au 25 déc. | Passages réussis |
| ---------- | ----------- | ----------- | ---------------------------------- | ---------- | -------------- | ---------------- | ---------------- |
| `--real`   | accueil     | 4027,5      | 4012, 4027, 4028, 4028, 4030, 4015 | 4027,5     | + 10,5 ms      | + 6,5 ms         | 6/6              |
| `--real`   | Chez Fatimé | 5773        | 5759, 7881, 7866, 5771, 5762, 5775 | 4115       | − 7,5 ms       | + 8,5 ms         | 6/6              |
| `--slow4g` | accueil     | 1505,5      | 1519, 1495, 1519, 1504, 1495, 1507 | 1505,5     | − 5 ms         | − 3 ms           | 6/6              |
| `--slow4g` | Chez Fatimé | 2042        | 2047, 1702, 2074, 2047, 2037, 2031 | 1520       | − 26 ms        | + 2 ms           | 6/6              |

Rien ne bouge : à 26 ms au plus de `main`, dans l'écart d'un passage à l'autre (les passages lents de Chez Fatimé en
3G lente, vers 7,9 s, se voient aussi sur `main`).

Sur la 4G lente de `docs/03`, les deux pages sont déjà sous 2,5 s ; sur le profil de la ligne R-18 (3G lente), non.

**Ce qui retient la première image (3G lente, `--real`, lu dans les rapports).** Ce profil met 1,5 s de latence à
chaque demande (`requestLatencyMs` 1500, 360 kbit/s). La page arrive à 1,9 s ; ses 8 à 10 feuilles de style (20 Kio en
tout) partent à 1,6 s et arrivent entre 3,1 et 4,1 s, en même temps que la police (37 Kio, 4,5 s). Le premier affichage
attend la dernière feuille : 4,0 s. Sur Chez Fatimé, la photo de couverture est vue à 1,9 s mais ne part qu'à 3,5 s,
quand les feuilles se terminent, et arrive à 5,8 s. Les feuilles écrites dans la page (`experimental.inlineCss`)
enlèvent cette attente : c'est le changement essayé.

**Essai 1 — `experimental.inlineCss: true`** (`apps/web/next.config.mjs`, seul changement ; construit et mesuré le
2026-12-25, 6 passages, accessibilité 100 partout) :

| Profil     | Page        | Avant (branche) | Avec   | Écart     | Passages avec (ms)                 |
| ---------- | ----------- | --------------- | ------ | --------- | ---------------------------------- |
| `--real`   | accueil     | 4021            | 2844   | − 1177 ms | 2846, 2825, 2833, 2853, 2842, 2862 |
| `--real`   | Chez Fatimé | 5764,5          | 7193   | + 1428 ms | 6889, 7146, 7183, 7203, 7261, 7244 |
| `--slow4g` | accueil     | 1508,5          | 1136,5 | − 372 ms  | 1139, 1133, 1129, 1136, 1137, 1140 |
| `--slow4g` | Chez Fatimé | 2040            | 2264   | + 224 ms  | 2261, 2251, 2267, 2281, 2255, 2290 |

Premier affichage : 4,0 → 2,0 s en 3G lente, 1,5 → 0,8 s en 4G lente, sur les deux pages. Mais la page grossit : 20 →
59 Kio compressés (la feuille est écrite deux fois, dans `<style>` et dans les données de la page pour la navigation).
La photo de couverture est vue plus tard (2,8 s au lieu de 1,9 s) et part en même temps que les scripts, qui
n'attendent plus les feuilles : elle arrive 1,4 s plus tard en 3G lente. **Retiré** (R2 : une perte sur la page d'un
restaurant, sur les deux profils). `next.config.mjs` est revenu à celui de `main`.

**Arrêt (R4).** Les autres pistes de FEAT-045-Q20 ne peuvent plus rien ici : la photo de couverture a déjà la priorité
haute (`priority`) et la bonne taille (750 px pour un téléphone à 412 px × 1,75) ; envoyer d'abord le haut de l'accueil
ne change rien tant que le premier affichage attend les feuilles ; des feuilles plus petites gagneraient au plus 0,1 à
0,2 s (20 Kio en tout). La seule piste qui reste, la police sans préchargement (37 Kio partis à 1,5 s, jamais
affichés sur la première page d'une visite lente : `display: 'optional'`), défait une décision de l'utilisateur
(FEAT-038-Q01 : « toujours préchargée ») : elle n'est essayée que s'il le demande. Aucune piste trouvée qui ne dépende
que du serveur.

**Ce que disent les chiffres pour R-18 (FEAT-045-Q12).** Sur la 4G lente de `docs/03` (la cible « LCP < 2,5 s sur 4G
lente émulée »), `main` y est déjà : 1,5 s l'accueil, 2,0 à 2,1 s la page d'un restaurant. Sur la 3G lente de la ligne
R-18, 2,5 s n'est pas atteignable pour une page dont le contenu principal est une photo : chaque demande y attend 1,5 s,
la page puis la photo, soit 4 s au moins. La ligne R-18 de `docs/REFONTE-CE-QUI-RESTE.md` le dit (revue n° 1), non
cochée.

## F-70 — les temps relus et le test le plus lent (SPEC-045-05 R8 v2, FEAT-045-Q23)

Les 26 passages Windows réussis depuis la correction (13 au 24 déc. ; 5 passages sans le travail Windows, 1 annulé par
un envoi plus récent ; aucun échec), relus un à un (`gh run view --job … --log`) : le plus lent des tests de connexion
de chaque passage va de 1 494 à 4 163 ms, presque toujours SPEC-029-03-SC01 ; 4 163 ms le 18 déc. (passage
`50303183062`), plus de 3,5 s six fois du 13 au 18 déc., au plus 2,5 s depuis le 20 déc. SC01 et SC02 remplissent
maintenant le compte d'un seul changement par champ (`setAccount`) ; leurs vérifications du code ne changent pas.

En local (3 passages chacun, la version de `main` lancée à côté puis effacée) : SC01 211 → 150 ms, SC02 97 → 47 ms,
verts. SC01 est le premier test du fichier : le reste est surtout la mise en route et les six chiffres du code, ce
qu'il vérifie. Ramené au passage Windows le plus lent, environ 3,0 s au lieu de 4,2 s.

**Le passage Windows de la pull request** (PR #82, passage `51977673478`, sur `0e45cf2`, le 26 déc.) :
SPEC-029-03-SC01 en 535 ms, SC02 sous 300 ms (vitest ne nomme que les tests plus lents que 300 ms) ; le plus lent des
tests de connexion en 1 625 ms (SPEC-029-04-SC01, `Steps.spec.tsx`) ; par fichier, `Helpers.spec.tsx` 7 tests en
1 471 ms, `Errors.spec.tsx` 7 en 1 576 ms, `Steps.spec.tsx` 10 en 6 358 ms. Bien sous la limite de 5 s : F-70 cochée
avec la 0.52.1 (revue n° 14).

## La vérification visuelle (construction de production, banc ; refaite le 2026-12-26 sur la construction finale)

Prises le 25 déc., puis reprises le 26 déc. sur la construction finale et comparées octet par octet. Identiques : « À
propos », l'inscription du client, la page Compte, le bas de « Mon profil » et la carte « Livreur » de « Mon profil »
(la phrase de 2.2 n'y change rien : le formulaire y est proposé). Changées comme prévu : l'inscription du livreur,
« Étape 1 sur 2 · Livreur » passé à droite (S4). Changées par l'heure seulement : les quatre vues de l'accueil
(« Bonjour » au lieu de « Bonsoir », l'ordre des restaurants ouverts), vues côte à côte avec celles du 25 déc.
Nouvelle : le paiement après « J'ai payé » (Q34). Les captures changées ou nouvelles remplacent celles du 25 déc.

Captures `assets/exec-*.png`, vues une à une. Le script de capture relève aussi, sur chaque page, la largeur qui
dépasse (0 partout), les mots des autres portails et les liens d'inscription livreur ou restaurant :

- `exec-accueil-visiteur-390.png`, `-1366.png` (SPEC-045-01-SC01) : les trois points, « Catégories », « Restaurants »,
  « Voir tous les restaurants », puis le pied de page ; ni la bande, ni « Devenir livreur », ni lien d'inscription.
- `exec-a-propos-390.png` (SC02) : le titre et la phrase de ce qu'est DJAFAT, rien d'autre.
- `exec-inscription-client-390.png` (SC03) : « Créer un compte » ouvre le formulaire du client — nom, numéro, e-mail,
  mot de passe, confirmation, « Créer mon compte » ; ni choix du type, ni « Étape ».
- `exec-inscription-livreur-390.png` (SC04, `/compte?inscription=livreur`) : « Étape 1 sur 2 · Livreur » à droite,
  la barre à moitié, « Vous », « Continuer » ; ni « Changer de type », ni « Retour ».
- `exec-compte-390.png` (SC07) : « Mes adresses », « Mon profil », « Conditions d'utilisation », puis « Déconnexion »
  seule.
- `exec-profil-devenir-livreur-390.png` (SC06, connectée, le lien de l'application livreur) : la carte « Livreur »
  seule, son formulaire ouvert (« Pour devenir livreur, confirmez d'abord votre adresse e-mail » : cette cliente n'a pas
  d'e-mail confirmé) ; rien du restaurant.
- `exec-profil-bas-1366.png` (SC05) : « E-mail », « Mot de passe », puis « Se déconnecter » ; pas de carte des autres
  portails.
- `exec-fe06-accueil-390.png`, `-1366.png` (FE-06, connectée) : la barre du site sur une ligne ; l'icône du site répond
  200 (`image/png`).
- `exec-connexion-320.png`, `-360.png`, `-390.png` (plus tôt, fichiers non touchés depuis) : sous 380 px un moyen par
  ligne, rien ne dépasse ; à 390 px trois colonnes, « WhatsApp » (107 px) dans son bouton de 110 px (FEAT-045-Q22).
- `exec-paiement-1` à `-5` : voir le banc, plus haut.
- `exec-paiement-6-jai-paye-390.png` (SPEC-045-02 R1, Q34 ; une cliente à elle, la page de la commande, Airtel
  Money) : après « J'ai payé », « Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura
  reçu le transfert. Cette page se met à jour toute seule. », « J'ai payé » toujours là, plus de « Choisir un autre
  moyen de paiement », ni espèces (relevé par le script avant la capture : le lien là avant, parti après). La mémoire
  du navigateur garde le paiement déclaré, avec l'heure de sa réponse (Q35). La capture est un écran, défilé jusqu'à
  la carte : en pleine page, la barre du bas du site, fixe, couvrait « J'ai payé ».
- Effacées : `exec-compte-320.png` et `exec-compte-fenetre-390.png` (F-05). `exec-compte-390.png` et
  `exec-profil-bas-1366.png` refaites.
- Vu en passant, sans lien avec FEAT-045 : « À propos » a son titre collé sous la barre du site, sans marge (le code
  des autres pages d'information est le même, depuis FEAT-031) ; sur un banc tout juste reconstruit, la première
  demande de chaque taille d'une photo de restaurant peut échouer une fois. Notés pour plus tard.

## Les revues

Chaque passage par un relecteur neuf, en lecture seule (sous-agents) ; chaque constat vérifié dans le code, puis
corrigé avec un test vu en échec avant la correction, ou laissé avec sa raison. Le détail, constat par constat, est
dans `review.md` (section 2).

1. **Première revue** (`spec-reviewer`, 25 déc., avant le retrait de F-05) : « corrections requises », 2 majeurs (la
   ligne R-18 sans les mesures ; un paiement déclaré payé encore annulable depuis la page de la commande), 6 mineurs,
   10 notes. Corrigés, ou sans objet après le retrait de F-05 ; le n° 14 (le temps Windows de F-70) fait le 26 déc.
   (0.52.1).
2. **Seconde revue** (25 déc., après le retrait) : 12 constats, 3 mineurs (`claimed` sur la page de la commande, la
   phrase de la carte « Livreur », « Garder » après un essai arrêté en route), corrigés ; Q26 posée à l'utilisateur.
3. **Deux critiques** (26 déc.) — l'argent : « J'ai payé » qui attend sa réponse ou répondu dans un autre onglet, un
   paiement annulé ailleurs, le texte anglais d'un refus (M1 à M4) ; le site : la connexion depuis le lien d'un autre
   portail perdait le rôle (S1, majeur), WhatsApp puis « Créer un compte » (S2), le focus et la barre des deux étapes
   (S3 à S6). Corrigés.
4. **Vérification des corrections** (26 déc., deux relecteurs) : un majeur (V1, la clé d'un paiement fini reprise par le
   panier d'un autre onglet : le serveur rejouait le paiement), des mineurs sur « J'ai payé » répondu ailleurs et le
   focus (V2 à V9), des tests manquants (A1 à A4). Corrigés, sauf A2 (d'avant, dans le SDK : écrit dans les limites de
   `pr.md`).
5. **Troisième vérification des paiements et critique d'ensemble** (26 déc.) : P-1 à P-5 et N-1 à N-6 (le panier qui
   gardait un paiement annulé, la fenêtre restée ouverte, la réponse « le montant ne correspond pas » oubliée, les
   espèces proposées après « J'ai payé » répondu ailleurs, Q34) corrigés avec 22 tests ; C-1 à C-17 (surtout des
   documents : ce fichier, le brief, des specs d'autres features) corrigés, C-1 (garder sur le site les formulaires des
   autres portails ?) posé à l'utilisateur.
6. **Quatrième vérification des paiements** (26 déc., lecture seule, sur le code figé de la troisième correction) : X1
   à X11. Une réponse plus récente dans un autre onglet jamais dite (X1) ; une régression de la correction de P2 (X2 :
   « J'ai payé » envoyé derrière la fenêtre, puis refusé, pouvait retirer le paiement d'un opérateur choisi
   entre-temps et proposer les espèces sans l'avoir annulé) ; la réponse lue selon l'ordre des paiements, pas selon
   l'heure (X9) ; le focus sur les espèces quand elles partent (X7) ; le contour d'un titre du panier (X10) ; un
   opérateur coché de nouveau qui taisait sa réponse (X11) ; des tests manquants (X4). Corrigés avec 14 tests, X2
   autrement (Q35 : « J'ai payé » indisponible pendant la fenêtre) ; X3, X5 et X8 sans objet ensuite, X6 sans objet ou
   laissé, avec sa raison.
7. **Cinquième vérification** (26 déc., lecture seule, sur le code figé de la quatrième correction) : arrêtée avant
   son rapport, à la demande de l'utilisateur. Ses variantes du code, déjà passées, ont montré un trou : une réponse
   inchangée, relue sur un autre signal de la mémoire, n'était tenue par aucun test (Y1) ; deux tests la tiennent
   maintenant, vus échouer sans la comparaison. Y2 et Y3 laissés, avec leur raison.

## Pour le propriétaire (ajouté au plan, `docs/PLAN-DE-SUIVI.md` §3.5)

Numéros à partir de B-92 : la PR #81 du propriétaire, ouverte, prend B-88 à B-91 et F-84 (la tâche du site pour les
clients est donc F-85).

- **B-92** : la modification d'une adresse ne peut pas vider `label`, `street`, `landmark` (`.min(1)`, pas
  `.nullable()`).
- **B-93** : une route qui donne les paiements d'une commande à sa cliente (retrouver un paiement sur un autre
  téléphone).
- **B-94** : `POST /payments/:id/cancel` et un paiement en espèces (le site ne l'envoie jamais, le serveur l'accepte).
- **B-95** : `POST /payments/:id/cancel` annule un paiement déjà déclaré payé (« J'ai payé ») ; le site ne le demande
  plus, mais une réponse perdue ou un autre téléphone le peuvent encore. Demandé : un refus (409) avec son code.

## Pour les portails suivants

- Livreur et restaurant : rien des autres portails (la règle de FEAT-045-Q25) ; aujourd'hui leur écran de connexion
  n'a que « Pas encore de compte ? », vers le site (FEAT-045-Q26).
- Livreur : garder l'interrupteur « En ligne » et sa phrase quand le réseau manque (ne pas relire l'état après un refus
  du réseau) — FEAT-045-Q21.
- Consoles et livreur : leur rangée des moyens de code à 320 et 360 px (celle du site est corrigée) — FEAT-045-Q22.
- Admin : F-36 prévoit aussi « Se déconnecter de tous les appareils » pour l'équipe ; à redemander à l'utilisateur
  avant le portail admin (FEAT-045-Q24 ne parle que du site).
- L'application client Expo (`apps/mobile`, après le pilote) pose encore « Quel compte voulez-vous créer ? »
  (`RegisterForm.tsx`) : hors du périmètre, à aligner à son tour.

## Questions pour l'utilisateur (avant la fusion)

- C1 (Q26, Q31, Q32) : tranchée le 26 déc. (Q36) — chaque portail a sa connexion et son inscription à son adresse. À
  confirmer : les formulaires du site gardés jusqu'à la PR de chaque portail (F-86 livreur, F-87 restaurant) ; F-88
  (l'équipe, console admin) à décider avant ce portail.
- Q12 : le profil de R-18 (la 3G lente de la ligne, ou la 4G lente de `docs/03`) ; la police sans préchargement
  (FEAT-038-Q01) seulement s'il le demande.
- Les hypothèses Q28 à Q35, dont Q34 (plus d'espèces proposées après « J'ai payé ») et Q35 (« J'ai payé »
  indisponible tant que la fenêtre « Payer autrement ? » est ouverte).
- F-36 (« Se déconnecter de tous les appareils » dans l'admin) : à redemander avant le portail admin.

## Reste à faire

- La fusion de la PR #82 (approuvée par l'utilisateur le 26 déc.), une fois toutes les vérifications Linux et Windows
  de nouveau au vert ; puis la branche supprimée, sur GitHub et ici.
- Après la fusion : la synchronisation `docs_2` de la fusion, en tête de la branche suivante (le portail livreur).
