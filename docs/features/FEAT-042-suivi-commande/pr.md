# feat(web): version 0.49.0, suivi de commande, « Commande en cours » et hors connexion (FEAT-042)

<!--
Contenu de PR préparé par /feature-pr, en local : rien n'est envoyé sans l'accord de l'utilisateur. Dans le même commit
que le code : la version 0.49.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md`, R-10, R-11, R-13 et R-16
cochés dans `docs/REFONTE-CE-QUI-RESTE.md`, B-85 et F-83 dans `docs/PLAN-DE-SUIVI.md`. La synchronisation de `docs_2/`
(S-114) va dans un commit à part.
-->

## Objectif

FEAT-042 — qu'un client sache toujours où en est sa commande : la page de suivi dit d'abord l'étape, puis le code à
donner au livreur, la carte et comment demander de l'aide ; une barre « Commande en cours » le suit sur tout le site
jusqu'à la livraison ; un bandeau lui dit quand le site est coupé de DJAFAT, et quand la connexion revient. Plus aucun
émoji ne sert d'icône sur le site.

## Avant / après

|                             | Avant                                                                                       | Après                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Titre du suivi              | « Merci pour votre commande ! », l'étape en dessous avec un émoji                           | L'étape est le titre de la page (`<h1>`), avec une icône dessinée dans une pastille (13 états)                                                   |
| Code de livraison           | Sous l'étape, même taille à toutes les largeurs                                             | Même place ; plus petit sous 360 px, pour que 4 à 6 chiffres restent entiers à 320 px (vérifié en navigateur)                                    |
| Aide                        | Aucune                                                                                      | « Un problème avec la commande ? » : WhatsApp (message avec le numéro de la commande, jamais le code de livraison) et Appeler, 48 px, tous états |
| Carte                       | 🍽️ 🏠 🛵                                                                                    | Repères dessinés (`store`, `house`), `motorbike` devant l'estimation ; le nom du restaurant écrit comme du texte dans sa bulle                   |
| Commande en cours, ailleurs | Seulement dans « Mes commandes »                                                            | « Commande en cours · En route › » au-dessus des onglets (téléphone) ou sous la barre du haut (ordinateur), en direct, partie à la livraison     |
| Coupure réseau              | Rien, sauf le message d'erreur du SDK (« Connexion au serveur impossible… ») après un échec | « Vous êtes hors connexion. Vérifiez votre réseau. » sous la barre du haut, puis « De nouveau en ligne » 3 s                                     |
| Émoji                       | Dans 9 fichiers du site, et ceux du SDK (`WHATSAPP_ICON`) dans l'étape WhatsApp             | Aucun dans `apps/web/src` (règle `site-emoji.spec.ts`, « ✓ » compris) ; le SDK et l'application Expo inchangés                                   |
| Direct (socket.io)          | Chargé avec le suivi de commande et l'étape Mobile Money                                    | Chargé seulement à l'ouverture d'un canal, dans un morceau à part (12,7 Kio compressés), jamais avec la page                                     |

## Specs et critères couverts

Specs : SPEC-042-01@2, SPEC-042-02@3, SPEC-042-03@2, SPEC-042-04@1, toutes `implemented` (`brief.md` épingle ces
versions). `node scripts/pipeline/check-specs.mjs --matrix FEAT-042` (0 erreur) :

| Critère                      | Spec (version)              | Scénario         | Preuve                                                                                                                                        |
| ---------------------------- | --------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| FEAT-042-AC01                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC01 | `apps/web/src/components/OrderTracker.spec.tsx`                                                                                               |
| FEAT-042-AC01                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC02 | `apps/web/src/components/OrderTracker.spec.tsx`                                                                                               |
| FEAT-042-AC01, FEAT-042-AC02 | SPEC-042-01@2 (implemented) | SPEC-042-01-SC03 | `apps/web/src/app/commandes/[id]/page.spec.tsx`                                                                                               |
| FEAT-042-AC02                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC04 | `scripts/e2e/browser/order-tracking.spec.mjs`                                                                                                 |
| FEAT-042-AC03                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC05 | `apps/web/src/app/commandes/[id]/page.spec.tsx`<br>`apps/web/src/components/OrderHelp.spec.tsx`<br>`apps/web/src/lib/support-contact.spec.ts` |
| FEAT-042-AC03                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC06 | `apps/web/src/components/OrderHelp.spec.tsx`<br>`apps/web/src/lib/support-contact.spec.ts`                                                    |
| FEAT-042-AC04                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC07 | `apps/web/src/components/LiveMap.spec.tsx`<br>`apps/web/src/lib/icon-svg.spec.ts`                                                             |
| FEAT-042-AC04                | SPEC-042-01@2 (implemented) | SPEC-042-01-SC08 | _review_                                                                                                                                      |
| FEAT-042-AC05                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC01 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`                                                      |
| FEAT-042-AC05                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC02 | `apps/web/src/lib/order-bar.spec.ts`                                                                                                          |
| FEAT-042-AC05                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC03 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`                                                      |
| FEAT-042-AC05                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC04 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`                                                      |
| FEAT-042-AC06                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC05 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/realtime.spec.tsx`                                                      |
| FEAT-042-AC06                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC06 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`                                                      |
| FEAT-042-AC06                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC07 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`<br>`apps/web/src/lib/realtime.spec.tsx`              |
| FEAT-042-AC06                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC08 | `apps/web/src/components/site/OrderBar.spec.tsx`                                                                                              |
| FEAT-042-AC06                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC09 | `apps/web/src/components/site/OrderBar.spec.tsx`                                                                                              |
| FEAT-042-AC05                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC10 | `scripts/e2e/browser/order-tracking.spec.mjs`                                                                                                 |
| FEAT-042-AC06                | SPEC-042-02@3 (implemented) | SPEC-042-02-SC11 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`                                                      |
| FEAT-042-AC05, FEAT-042-AC06 | SPEC-042-02@3 (implemented) | SPEC-042-02-SC12 | `apps/web/src/components/site/OrderBar.spec.tsx`<br>`apps/web/src/lib/order-bar.spec.ts`                                                      |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC01 | `apps/web/src/components/site/OfflineBanner.spec.tsx`<br>`apps/web/src/lib/connectivity.spec.ts`                                              |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC02 | `apps/web/src/components/site/OfflineBanner.spec.tsx`<br>`apps/web/src/lib/api.spec.ts`<br>`apps/web/src/lib/connectivity.spec.ts`            |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC03 | `apps/web/src/lib/api.spec.ts`<br>`apps/web/src/lib/connectivity.spec.ts`                                                                     |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC04 | `apps/web/src/components/site/OfflineBanner.spec.tsx`<br>`apps/web/src/lib/connectivity.spec.ts`                                              |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC05 | `apps/web/src/components/site/OfflineBanner.spec.tsx`<br>`apps/web/src/lib/connectivity.spec.ts`                                              |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC06 | `apps/web/src/lib/api.spec.ts`<br>`apps/web/src/lib/connectivity.spec.ts`                                                                     |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC07 | `apps/web/src/lib/connectivity.spec.ts`                                                                                                       |
| FEAT-042-AC07                | SPEC-042-03@2 (implemented) | SPEC-042-03-SC08 | `scripts/e2e/browser/order-tracking.spec.mjs`                                                                                                 |
| FEAT-042-AC08                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC01 | `apps/web/src/lib/site-emoji.spec.ts`                                                                                                         |
| FEAT-042-AC08                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC02 | `apps/web/src/components/account/WhatsappStep.spec.tsx`                                                                                       |
| FEAT-042-AC08                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC03 | `apps/web/src/components/account/SignupDone.spec.tsx`<br>`apps/web/src/lib/account.spec.ts`                                                   |
| FEAT-042-AC08                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC04 | `packages/ui/src/icons/icon-nodes.spec.ts`                                                                                                    |
| FEAT-042-AC09                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC05 | `scripts/e2e/browser/order-tracking.spec.mjs`                                                                                                 |
| FEAT-042-AC09                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC06 | _review_                                                                                                                                      |
| FEAT-042-AC09                | SPEC-042-04@1 (implemented) | SPEC-042-04-SC07 | _manual_                                                                                                                                      |

SPEC-042-01-SC08 et SPEC-042-04-SC06 : preuves de revue (`review.md`) ; SPEC-042-04-SC07 : à la main (`progress.md`,
« Captures »).

## Changements d'architecture

- Couche présentation seulement (`apps/web`) et le kit (`packages/tokens` : quatre icônes Lucide ajoutées, `chef-hat`,
  `wifi-off`, `mic`, `square` ; rien de retiré). Aucun changement dans `apps/api`, `apps/worker`, `packages/sdk`,
  `packages/core`, `packages/types`, Prisma, ni dans les applications livreur et Expo.
- Décisions pures dans `apps/web/src/lib/` : `order-bar.ts` (ce que dit la barre, quand elle relit),
  `connectivity.ts` (l'état de la connexion, sans importer le client : la vérification lui est passée),
  `support-contact.ts` (les numéros de l'aide, partagés avec la page Contact), `icon-svg.ts` (une icône du kit en
  texte pour Leaflet). Les composants (`OrderBar`, `OfflineBanner`, `OrderHelp`) ne font que lire et afficher.
- `lib/api.ts` : dans le navigateur, le client du SDK reçoit un `fetchImpl` qui signale une demande sans réponse et une
  réponse reçue ; il appelle `globalThis.fetch(...)` à chaque demande (sinon « Illegal invocation » dans les
  navigateurs ; test `lib/api.spec.ts`). Le rendu côté serveur garde le `fetch` ordinaire.
- `lib/realtime.ts` : `socket.io-client` chargé par `import()` à l'ouverture d'un canal ; `onChange` reçoit
  `'connect'` ou `'event'` (les appelants existants l'ignorent).
- `--djafat-order-bar-space` (écrite par la barre) : la place gardée en bas de page, `--djafat-toast-offset`,
  « Voir le panier » et la barre de « Commander » en tiennent compte, sous 905 px seulement.
- Baselines : aucune entrée ajoutée ni retirée (architecture, audit, échecs connus).

## Vérifications exécutées

`node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-042-suivi-commande/verification.md`, sur le code
final (base `djafat_e2e` recréée, Redis 13 vidé, secrets jetables, variables de la tâche d'intégration de la CI, aucun
`.env` ; le parcours du navigateur sur sa propre base), 2026-12-19 19:51 UTC :

| Vérification       | Résultat | Détail                          |
| ------------------ | -------- | ------------------------------- |
| `format`           | ✅ pass  | 9s                              |
| `specs`            | ✅ pass  | 0s                              |
| `hygiene`          | ✅ pass  | 0s                              |
| `arch`             | ✅ pass  | 1s                              |
| `pipeline-tooling` | ✅ pass  | 2s                              |
| `prisma`           | ✅ pass  | 1s                              |
| `typecheck`        | ✅ pass  | 24/24 tasks ok                  |
| `lint`             | ✅ pass  | 24/24 tasks ok                  |
| `test`             | ✅ pass  | 24/24 tasks ok                  |
| `build`            | ✅ pass  | 16/16 tasks ok                  |
| `audit`            | ✅ pass  | no advisory beyond the baseline |
| `test:int`         | ✅ pass  | 72s                             |
| `e2e`              | ✅ pass  | 139s                            |

Aucun échec nouveau, aucun échec connu, rien de sauté ni d'indisponible. Après ce rapport, seuls des documents ont
changé (statut des specs, version 0.49.0, journal, plan, refonte, `review.md`, ce fichier) : `pnpm verify:fast` relancé
ensuite, 2026-12-19 19:56 UTC — format, specs, hygiene, arch ok ; lint, typecheck, test:unit 24/24 ok.

Parcours du navigateur seul (`pnpm test:e2e`, base neuve) : 12/12, dont les 3 nouveaux tests de
`scripts/e2e/browser/order-tracking.spec.mjs` et le parcours de commande existant avec la barre à l'écran. Site :
55 fichiers / 313 tests passent.

## Captures

`docs/features/FEAT-042-suivi-commande/assets/` : les références « actuel » (`main` 0.48.1) et les captures
d'exécution, lues une à une (`progress.md`, « Captures ») :

| Référence (avant)                                 | Exécution (après)                                                     | Constat                                                                                    |
| ------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `actuel-suivi-acceptee-{390,1366}.png` (VIS01-02) | `exec-suivi-acceptee-{390,1366}.png`                                  | L'étape en titre avec la toque, l'aide ; pas de barre sur le suivi                         |
| `actuel-suivi-en-route-{390,1366}.png` (VIS03-04) | `exec-suivi-en-route-{320,360,390,768,1024,1366,1920}.png`            | Code dans l'écran à 320 px, repères dessinés, boutons de l'aide de 48 px                   |
| `actuel-commandes-390.png` (VIS05)                | `exec-commandes-390.png`, `exec-restaurant-barre-{390,1366}.png`      | La barre au-dessus des onglets, « Voir le panier » au-dessus d'elle ; bande sur ordinateur |
| —                                                 | `exec-hors-connexion-{390,1366}.png`, `exec-de-retour-{390,1366}.png` | Le bandeau sous la barre du haut, la page dessous ; le retour en vert                      |
| `actuel-introuvable-390.png` (VIS06)              | `exec-introuvable-390.png`                                            | Les couverts dessinés                                                                      |
| `actuel-adresses-390.png` (VIS07)                 | `exec-adresses-390.png`                                               | Conforme                                                                                   |

Le banc a été construit avec le numéro des commandes de `docs/39` pour montrer l'aide (sans numéro, il n'y a pas
d'aide : SPEC-042-01-SC06, vu aussi). `measure.mjs` (Lighthouse, 3G lente) : accessibilité 100 sur les 10 pages, CLS
0,076 au plus (comme FEAT-041).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide (`tasks` et `commands`).

## Risques, exceptions, migrations, limites

- **Migrations** : aucune. **Rollback** : annuler le commit (aucune donnée, aucun réglage ; FEAT-042-Q20).
- **Numéros de l'aide** : la section n'existe que si `DJAFAT_ORDER_NUMBER` (et, s'il y a lieu, `DJAFAT_CALL_NUMBER`) est
  donné à la construction (`infra/deploy/docker-compose.prod.yml`, comme pour la page Contact) ; sans numéro, pas d'aide.
- **Une coupure, pas une file** : le bandeau dit la coupure et le retour ; rien n'est rejoué. La file des nouveaux
  essais et ses garanties restent F-82, au propriétaire (partage proposé dans `docs/PLAN-DE-SUIVI.md`, à confirmer).
- **Données mobiles** : la barre relit `GET /orders/mine` au départ, à un signal du direct, au retour sur l'onglet et
  à un changement de page au plus toutes les 15 s (toujours en quittant un suivi), jamais sur une page de suivi ni à
  intervalles (FEAT-042-Q10, SPEC-042-02 v3).
- **Sécurité, corrigé au passage** : le nom d'un restaurant (saisi par le restaurateur) était écrit en HTML dans la bulle
  de la carte du suivi (Leaflet) ; il est maintenant écrit comme du texte (`review.md` n° 2, test avec `<img onerror>`).
- **Ordre au clavier sur téléphone** : la barre vient juste après la barre du haut (elle est dans `<header>`), décision
  FEAT-042-Q22, à revoir avec un vrai lecteur d'écran.
- **Sur ordinateur**, la bande « Commande en cours » pousse la page une fois quand elle apparaît (voulu, SPEC-042-02).
- **Attend le serveur** : « Appeler le livreur » et son prénom (B-85 → F-83) ; l'heure d'arrivée (B-42 → F-13).
- **Reste à faire** : l'essai sur un vrai téléphone.
