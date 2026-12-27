# FEAT-048 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

**verify:full** sur `8359f7b` + modifications non commitées — 2026-12-27T13:04:17Z (`verification.md`) : 13 vérifications
sur 13 passent (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck 24/24, lint 24/24, test 24/24, build
16/16, audit, test:int 73 s, e2e 635 s). Aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Après ce
passage, seuls des documents et des captures ont changé ; `pnpm verify:fast` les a vus.

`check-specs --matrix FEAT-048` : 0 erreur ; 36 scénarios, 35 prouvés par des tests, SPEC-048-07-SC03 à la main (constat 6).

Hors `verify` : la connexion, l'inscription, les écrans du parcours et les pages de la console mesurés avec Verdana forcée
(la largeur des polices Linux), sur le code final : rien ne sort.

## 2. Constats de revue

| #   | Sévérité                 | Emplacement                                                                                   | Constat                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------------ | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | mineur (corrigé)         | `ApplicationSteps.module.css`, `OrderCard.module.css`, `AppShell.module.css` (le menu étroit) | Avec une police plus large, « Compléter » sortait à 320 px, « Indisponible » et « Accepter » de leur boîte à 1024 px. Défauts d'avant cette feature. Corrigés ; le menu étroit de la console admin change aussi de quelques pixels.                                                                                                                                                                                                                                         |
| 2   | mineur (corrigé)         | `apps/restaurant/src/lib/live.ts`, `SoundControl.tsx`                                         | « En direct », en vert, restait sous la bannière « Hors connexion » : le canal en direct met jusqu'à 45 s à voir une coupure. « Hors ligne » tant que la bannière est là (SPEC-048-04 R5, SC05).                                                                                                                                                                                                                                                                            |
| 3   | mineur (corrigé)         | `packages/sdk/src/client.ts` (nouveau)                                                        | `held-session.ts`, déplacé dans le SDK, faisait un cycle avec `index.ts` (`no-circular`). `createApiClient` a son fichier ; `index.ts` l'exporte comme avant.                                                                                                                                                                                                                                                                                                               |
| 4   | note                     | `scripts/e2e/browser/support.mjs` (`ownerSignIn`)                                             | Le responsable de démonstration aurait demandé quatre codes dans un passage entier, un de plus que la limite. Sa session est partagée par deux fichiers ; la limite reste celle de la production.                                                                                                                                                                                                                                                                           |
| 5   | note                     | `restaurant-pages.spec.mjs`                                                                   | Les commandes du tableau et de l'historique sont dans une réponse construite par l'essai : la base n'en a pas 21 de livrées. Le parcours d'une vraie commande reste `order-journey.spec.mjs`.                                                                                                                                                                                                                                                                               |
| 6   | note                     | SPEC-048-07-SC03                                                                              | L'écran de l'application client Expo n'a pas été vu : le dépôt n'a pas de quoi l'ouvrir dans un navigateur (`react-native-web`). Prouvé par les tests de sa logique, la lecture du code et la vérification des types.                                                                                                                                                                                                                                                       |
| 7   | note                     | `BecomeRestaurant.tsx`                                                                        | Recharger la page pendant « Inscrire mon restaurant avec ce compte » revient à la connexion : la session n'est jamais gardée avant la fin (Q07, voulu).                                                                                                                                                                                                                                                                                                                     |
| 8   | mineur (corrigé, 0.55.1) | `restaurant-pages.spec.mjs`, `support.mjs` (`ownerSignIn`)                                    | La CI de la PR #87 (passage 52113941425) : « socket hang up » sur la réponse que l'essai redemandait à l'API (TEST-16), puis un quatrième code refusé (429) dans un nouveau processus d'essai. La réponse est construite par l'essai, comme dans `home-and-list.spec.mjs` ; la session du responsable est gardée dans le Redis du banc. Vérifié : cinq échecs forcés, un seul code demandé ; les huit essais des deux fichiers passent.                                     |
| 9   | majeur (corrigé, 0.55.2) | `hours/page.module.css`, `restaurant-pages.spec.mjs`                                          | Le deuxième passage de la CI (52116115791) : à 320 et 360 px, avec un jour ouvert toute la journée, « Retirer » sortait de l'écran (371 px pour 360). Défaut d'avant cette feature (FEAT-032). La mesure avec Verdana ne l'avait pas vu : ses horaires étaient ordinaires. La mention passe sous les heures sur un téléphone ; l'essai montre toujours les jours les plus longs. Vérifié : l'ancienne mise en page dépasse avec Verdana, la nouvelle jamais, aux 7 tailles. |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; F-87, R-24, R-25 et la bannière, rien de plus.
- **Régressions** : le parcours entier passe (site, livreur, admin, commandes) ; `become.spec.ts` du livreur inchangé et
  vert ; les tests retirés sont ceux des écrans retirés du site, leurs règles essayées dans la console.
- **Dépendances** : la logique dans `lib/` et le SDK, sans React ; rien dans `apps/api`, le worker, Prisma,
  `packages/core`, `packages/types` ; aucune baseline changée.
- **Sécurité** : rien dans le navigateur avant que le compte ait son restaurant ; « Annuler » ferme la session sur le
  serveur ; un seul renouvellement par jeton ; aucun lien vers un autre portail, sauf les conditions.
- **Visuel et accessibilité** : quinze captures d'exécution ouvertes une à une (320, 390 et 1366 px) ; focus, `role="status"`,
  `progressbar` et erreurs vérifiés au banc.

## 3. Verdict

**Prêt pour la PR.** Aucun constat bloquant ou majeur ouvert. Limites : la revue est celle de l'auteur ; aucun essai sur un vrai téléphone.
