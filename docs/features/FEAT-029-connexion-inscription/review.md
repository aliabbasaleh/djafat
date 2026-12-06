# FEAT-029 — Revue qualité

<!--
Produit par /feature-review. Deux parties séparées : ce que les OUTILS ont
mesuré (déterministe) et ce que la REVUE juge (avis argumenté).
-->

Revue du 2026-12-06 sur `0a2dff4` + les modifications de la branche `feat/connexion-et-parametres` (FEAT-029, FEAT-030 et
FEAT-031, livrés ensemble). Comme pour FEAT-027 et FEAT-028, le sous-agent `spec-reviewer` n'a pas été lancé : **la
partie jugement est la mienne**, specs relues avant le diff, chaque constat vérifié dans le code, chaque correction
suivie d'un nouveau passage des tests. Constats V : vérification visuelle ; R : revue.

## 1. Résultats déterministes

Voir `verification.md` (rapport `verify --full` collé tel quel ci-dessous après le passage).

**verify:full** sur `0a2dff4` + modifications non commitées — 2026-12-06T21:09:53.793Z

| Vérification       | Résultat        | Détail                                                                            |
| ------------------ | --------------- | --------------------------------------------------------------------------------- |
| `format`           | ✅ pass         | 8s                                                                                |
| `specs`            | ✅ pass         | 0s                                                                                |
| `hygiene`          | ✅ pass         | 0s                                                                                |
| `arch`             | ✅ pass         | 2s                                                                                |
| `pipeline-tooling` | ✅ pass         | 2s                                                                                |
| `prisma`           | ✅ pass         | 1s                                                                                |
| `typecheck`        | ✅ pass         | 24/24 tasks ok                                                                    |
| `lint`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `test`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `build`            | ✅ pass         | 16/16 tasks ok                                                                    |
| `audit`            | ✅ pass         | no advisory beyond the baseline                                                   |
| `test:int`         | ✅ pass         | 76s                                                                               |
| `e2e`              | ⚪ indisponible | no versioned E2E suite yet — the 19-step pilot is a manual runbook (docs/36 §6.4) |

**Verdict** : no new failure — NOT all green (0 pre-existing failure(s), 1 unavailable, 0 skipped)

Matrice `node scripts/pipeline/check-specs.mjs --matrix FEAT-029` : `check-specs: 0 error(s)` ; les 33 scénarios sont
reliés à un test (27), à Chrome (4, `progress.md`) ou à cette revue (2).

## 2. Constats de revue

Statut : **corrigé** (vérifié après correction), **laissé** (raison donnée), **conforme** (point contrôlé, rien à
changer).

| #   | Sévérité | Emplacement                                          | Constat                                                                                                                                                                                                                                           | Justification                                           | Correction attendue                                                                               | Statut   |
| --- | -------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------- |
| R1  | mineur   | `apps/web/src/components/account/CodeStep.tsx`       | Le code part au sixième chiffre ; « Entrée » pendant la vérification le renvoyait une seconde fois.                                                                                                                                               | SPEC-029-03 R2 (une fois par code tapé)                 | Rien n'est envoyé tant que la vérification est en cours                                           | corrigé  |
| R2  | mineur   | `apps/admin/src/app/login/page.tsx`, page restaurant | La photo était préchargée (`priority`) même sur téléphone, où elle est cachée : des données perdues.                                                                                                                                              | SPEC-029-01 R2 ; docs/20 §40 (réseau lent)              | Plus de préchargement ; taille demandée nulle sous 905 px                                         | corrigé  |
| V1  | note     | consoles                                             | La carte blanche reste autour du formulaire sur le panneau blanc (la maquette n'en avait pas).                                                                                                                                                    | SPEC-025-02-SC03 (le logo sur une carte blanche, testé) | Gardé : l'invariant de FEAT-025                                                                   | laissé   |
| V2  | note     | « Confirmez avec votre code »                        | À l'ouverture, le focus va d'abord à « × » (la fenêtre du kit), puis au code.                                                                                                                                                                     | Kit `Modal`                                             | Gardé : comportement d'aujourd'hui ; le code se tape ensuite sans clic                            | laissé   |
| R3  | note     | kit `Input`                                          | Le message d'erreur de tous les champs du kit prend l'icône et une taille de plus.                                                                                                                                                                | FEAT-029-Q08                                            | Voulu : « icône et texte » partout ; les mots et le moment des autres formulaires ne changent pas | conforme |
| R4  | —        | logique                                              | Le moment des messages est une logique pure du SDK (`form-checks`, testée seule) ; le kit reste sans SDK (`ui-kit-no-io`) ; les règles et leurs mots restent ceux de FEAT-020, FEAT-022, FEAT-024.                                                | `docs/pipeline/architecture-policy.md`                  | —                                                                                                 | conforme |
| R5  | —        | sécurité                                             | Aucun secret ; le mot de passe n'est gardé que dans la page entre les étapes ; la double authentification de l'admin inchangée côté serveur ; « Mot de passe oublié » ne dit jamais si un compte existe (réponse 202 du serveur, message neutre). | README, « Règles non négociables »                      | —                                                                                                 | conforme |
| R6  | —        | périmètre                                            | Aucun fichier de `apps/api/src`, `apps/worker`, `packages/core`, aucune migration ; le seul fichier de `apps/api` du diff est `prisma/seed.ts`, des données d'essai de FEAT-031.                                                                  | FEAT-029-AC13                                           | —                                                                                                 | conforme |
| R7  | —        | tests                                                | Les attendus viennent des scénarios ; les 138 tests du site d'avant passent sans changement ; aucun test affaibli.                                                                                                                                | `/feature-tests`                                        | —                                                                                                 | conforme |
| R8  | —        | accessibilité                                        | Messages liés à leur champ et annoncés ; six cases décoratives sur un vrai champ ; règles du mot de passe avec leur état lu ; titre de chaque étape focalisé ; animations coupées si demandé.                                                     | SPEC-029-02 à 04 « UI »                                 | —                                                                                                 | conforme |

Axes couverts : exactitude fonctionnelle vs specs · régressions · sens des dépendances · placement des
responsabilités · sécurité · adéquation des tests · abstractions superflues · critères visuels et accessibilité.

## 3. Verdict

**Prêt pour la PR** : aucun constat bloquant ni majeur ; les deux mineurs sont corrigés et vérifiés. Limites connues :
pas essayé sur un vrai téléphone (le remplissage du code par le téléphone, le clavier numérique) ni avec un lecteur
d'écran ; pas de suite E2E versionnée.
