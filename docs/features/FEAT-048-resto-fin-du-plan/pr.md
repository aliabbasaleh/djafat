# feat(mobile): version 0.55.0, la console restaurant finie avec le plan de suivi (FEAT-048)

<!-- Contenu de PR préparé ; rien n'est envoyé sans l'accord de l'utilisateur. La synchronisation de `docs_2/` (S-130, S-131)
est sur la branche, dans son propre commit, avant celui-ci. -->

## Objectif

Finir la console restaurant (`apps/restaurant`), le dernier des quatre portails : un restaurateur s'inscrit dans la
console et non plus sur le site (F-87) ; un seul tableau pour les deux consoles (R-24) ; chaque page mesurée aux 7 tailles
(R-25, finie) ; une bannière quand les commandes n'arrivent plus (F-82, la part de l'écran). L'application client Expo ne
crée plus que des comptes de client (FEAT-046-Q30).

## Avant / après

|                                       | Avant (`main`)                                                         | Après                                                                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Inscrire un restaurant                | Un formulaire sur le site, puis se connecter de nouveau                | Dans la console : « Vous », « Votre restaurant », le code par e-mail, « Compte restaurant créé », le dossier en 5 étapes          |
| Un compte sans restaurant se connecte | « Ce compte n’est rattaché à aucun restaurant DJAFAT. »                | « Inscrire mon restaurant avec ce compte » ; rien n'est gardé dans le navigateur avant la fin                                     |
| Le site                               | `?inscription=restaurant` et la carte « Restaurant » de « Mon profil » | L'inscription du client et « Mon profil » habituel                                                                                |
| Sans réseau                           | Rien : les dernières commandes restaient, « En direct » parfois        | « Hors connexion : les nouvelles commandes n’arrivent pas. Vérifiez votre réseau. », « Hors ligne », puis « De nouveau en ligne » |
| L'historique sur un téléphone         | Des cartes à lui, sans mots devant les valeurs                         | Les cartes du tableau partagé : « Statut », « Total », « Créée le »                                                               |
| Les largeurs de la console            | Mesurées à la main                                                     | `pnpm test:e2e` les mesure aux 7 tailles ; trois débordements avec une police plus large corrigés                                 |
| L'application client Expo             | « Quel compte voulez-vous créer ? »                                    | Le formulaire du client tout de suite                                                                                             |

## Specs et critères couverts

SPEC-048-01 à 07 (v1, SPEC-048-06 en v2, `implemented`) ; les huit critères AC01 à AC08 ; 36 scénarios, 35 prouvés par des tests, un à la main
(SPEC-048-07-SC03). 23 specs d'autres features ont une note datée et leur brief repointé.

## Changements d'architecture

- `packages/sdk` : `held-session.ts` et `become-role.ts`, partagés par le livreur et la console restaurant (avant : dans
  l'application livreur) ; `client.ts` (`createApiClient`, sorti d'`index.ts`, exporté comme avant) ; les aides du choix du
  type retirées.
- `packages/ui` : `data/DataTable` (le tableau et ses pages) ; le menu étroit de quelques pixels plus large pour l'état.
- `apps/restaurant` : `app/signup`, `lib/signup.ts`, `lib/live.ts`, `OfflineBanner`, `BecomeRestaurant`.
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `infra/`. Aucune baseline
  changée. Aucune migration.

## Vérifications exécutées

`verify --full` sur le code final, 2026-12-27 13:04 UTC : 13 sur 13 (format, specs, hygiene, arch, pipeline-tooling,
prisma, typecheck, lint, test, build, audit, test:int, e2e). Aucun nouvel échec, aucun préexistant, rien de sauté ni
d'indisponible. La console mesurée aussi avec Verdana forcée : rien ne sort.

Version 0.55.1, avant la fusion : le premier passage de la CI a fait échouer deux essais du navigateur (une demande
relayée par l'essai coupée, puis un code de trop) ; les essais sont corrigés, aucune application ne change (`review.md`,
constat 8). `verify --full` portait sur la 0.55.0 ; après, `verify:fast` et les deux fichiers corrigés en local, le
parcours entier par la CI.

Version 0.55.2 : le deuxième passage de la CI a trouvé un vrai défaut, « Retirer » hors de l'écran sur « Horaires » à 320 et
360 px quand un jour est ouvert toute la journée ; corrigé (`review.md`, constat 9), et l'essai montre toujours les jours
les plus longs.

## Captures

Quinze captures d'exécution dans `assets/exec-*.png` (390 et 1366 px), ouvertes une à une, et six « actuel ».

## Risques et limites

- Les anciens liens du site vers l'inscription d'un restaurant ouvrent celle du client, sans renvoi vers la console.
- L'écran de l'application client Expo n'a pas été vu (pas d'aperçu dans un navigateur) ; aucun essai sur un vrai
  téléphone.
- La revue est celle de l'auteur. F-82 reste ouverte : la reprise des actions n'est pas faite.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
