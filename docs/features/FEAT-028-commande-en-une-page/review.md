# FEAT-028 — Revue qualité

<!--
Produit par /feature-review (sous-agent spec-reviewer, contexte neuf).
Deux parties séparées : ce que les OUTILS ont mesuré (déterministe) et ce que
la REVUE juge (avis argumenté). Ne jamais présenter un avis comme une mesure.
-->

Revue du 2026-12-06 sur `1917a63` + les modifications non commitées de la branche `feat/commande-en-une-page`. Comme pour
FEAT-027, le sous-agent `spec-reviewer` n'a pas été lancé (à FEAT-026, l'utilisateur l'avait arrêté) : **la partie
jugement est la mienne**, specs relues avant le diff, chaque constat vérifié dans le code, chaque correction suivie d'un
nouveau passage des tests. Une seconde lecture indépendante reste à faire à la revue de la pull request. Constats V :
vérification visuelle ; R : revue.

## 1. Résultats déterministes

Rapport `verify` collé tel quel (`verification.md`), base de données neuve et isolée (`djafat_s067`), Redis 11,
fournisseurs simulés, `NODE_ENV` retiré :

**verify:full** sur `1917a63` + modifications non commitées — 2026-12-06T15:34:36.927Z

| Vérification       | Résultat        | Détail                                                                            |
| ------------------ | --------------- | --------------------------------------------------------------------------------- |
| `format`           | ✅ pass         | 8s                                                                                |
| `specs`            | ✅ pass         | 0s                                                                                |
| `hygiene`          | ✅ pass         | 0s                                                                                |
| `arch`             | ✅ pass         | 1s                                                                                |
| `pipeline-tooling` | ✅ pass         | 2s                                                                                |
| `prisma`           | ✅ pass         | 1s                                                                                |
| `typecheck`        | ✅ pass         | 24/24 tasks ok                                                                    |
| `lint`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `test`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `build`            | ✅ pass         | 16/16 tasks ok                                                                    |
| `audit`            | ✅ pass         | no advisory beyond the baseline                                                   |
| `test:int`         | ✅ pass         | 75s                                                                               |
| `e2e`              | ⚪ indisponible | no versioned E2E suite yet — the 19-step pilot is a manual runbook (docs/36 §6.4) |

**Verdict** : no new failure — NOT all green (0 pre-existing failure(s), 1 unavailable, 0 skipped)

Matrice `node scripts/pipeline/check-specs.mjs --matrix FEAT-028` : `check-specs: 0 error(s)` ; chacun des 16 scénarios
des trois specs est relié à un test, ou porte `[evidence: manual]` / `[evidence: review]` (mesures dans `progress.md`,
« Vérification visuelle », et ce document).

Mesures dans un vrai navigateur (Chrome sans interface, construction de production de la branche, environnement privé ;
détail dans `progress.md`) : `/panier` et l'étape du paiement aux 7 tailles, sans page plus large que la fenêtre ni fin
de page cachée ; espèces, mobile money (deux opérateurs, « J'ai payé »), espèces refusées, délai passé puis
« Recommander », « Changer ». 10 captures `assets/exec-*`.

## 2. Constats de revue

Statut : **corrigé** (vérifié après correction), **laissé** (raison donnée), **conforme** (point contrôlé, rien à changer).

| #   | Sévérité | Emplacement                                        | Constat                                                                                                                                                                                                                                          | Justification                                                          | Correction attendue                                                                                                                                        | Statut   |
| --- | -------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| V1  | mineur   | `apps/web/src/app/panier/MobileMoneyStep.tsx`      | Revenir à un opérateur dont le paiement existait déjà ne le mémorisait pas : après Tigo Cash puis Airtel Money, la mémoire gardait Tigo Cash (vu dans Chrome).                                                                                   | SPEC-028-02 R10 (le moyen du dernier paiement lancé, et son opérateur) | L'opérateur coché est mémorisé dès le choix ; un test le vérifie (en échec avant la correction)                                                            | corrigé  |
| R1  | note     | `MobileMoneyStep.tsx`                              | Le paiement de l'opérateur coché en premier est créé dès l'étape ouverte, même si la cliente paie ensuite autrement : un paiement reste « en attente ».                                                                                          | Règles du paiement (FEAT-009)                                          | Gardé : le serveur permet plusieurs paiements en attente pour une commande à payer ; rien ne bouge sans transfert, et les instructions viennent du serveur | laissé   |
| R2  | note     | `apps/web/src/app/panier/page.tsx`                 | Recharger `/panier` pendant l'étape du paiement montre le panier vide (il est devenu la commande).                                                                                                                                               | SPEC-028-02 « Erreurs » (la commande se paie depuis sa page)           | Gardé : la commande « à payer » est dans « Mes commandes » (« Suivre ») et se paie sur sa page ; reprendre l'étape pourra venir plus tard                  | laissé   |
| R3  | note     | `apps/web/src/app/panier/PaymentTimeUp.tsx`        | Après le délai, « Recommander » remplace un panier qu'un autre onglet aurait rempli entre-temps (règle de `reorder`, FEAT-027).                                                                                                                  | SPEC-028-02 R9                                                         | Gardé : le panier est vide juste après une commande ; le cas demande deux onglets                                                                          | laissé   |
| R4  | note     | `page.tsx` (étape « Payez votre commande », échec) | L'écran d'un paiement qui n'a pas pu être lancé n'a pas de temps qui reste ; passé le délai, « Réessayer » reçoit le refus du serveur.                                                                                                           | SPEC-028-02 « Erreurs »                                                | Gardé : rare ; « Voir la commande » mène à sa page                                                                                                         | laissé   |
| V2  | note     | `MobileMoneyStep.tsx`                              | « Numéro qui a payé » s'affiche comme le compte le garde (`+23566555407`) ; la maquette l'espace.                                                                                                                                                | FEAT-028-VIS03                                                         | Gardé : c'est le comportement d'aujourd'hui, et l'API attend ce format                                                                                     | laissé   |
| V3  | note     | `apps/web/src/components/OrderTracker.tsx`         | Sur la page d'une commande « à payer », la carte du suivi « Choisissez comment payer » garde son émoji.                                                                                                                                          | FEAT-025 (« un écran peut garder un émoji jusqu'à sa phase »)          | Hors périmètre : le suivi de commande, une phase plus tard                                                                                                 | laissé   |
| R5  | —        | sécurité, paiement                                 | Aucun montant n'est envoyé par le navigateur (identifiants seulement) ; chaque paiement a sa clé d'idempotence ; les espèces suivent la confiance du client (moyens de la commande, `COD_LIMIT`) ; le serveur garde la propriété de la commande. | README, « Règles non négociables » ; FEAT-015 ; FEAT-009               | —                                                                                                                                                          | conforme |
| R6  | —        | architecture, périmètre                            | Logique pure dans `lib/checkout.ts` (testée sans React), présentation dans `app/panier/` ; seulement des routes existantes ; aucun fichier de `apps/api`, `apps/worker`, `packages/core`, aucune migration (`git status`).                       | SPEC-028-03 R3, FEAT-028-AC10 ; `docs/pipeline/architecture-policy.md` | —                                                                                                                                                          | conforme |
| R7  | —        | kit                                                | Seulement deux icônes (`banknote`, `smartphone`), comparées à `lucide` par le test du kit ; aucun composant du kit ne change.                                                                                                                    | SPEC-028-03 R2                                                         | —                                                                                                                                                          | conforme |
| R8  | —        | accessibilité                                      | Les choix (paiement, opérateur) sont des boutons radio de groupes nommés ; le titre de chaque étape reçoit le focus ; le temps qui reste n'est pas annoncé chaque seconde ; les messages sont des `Alert`.                                       | SPEC-028-01 R8, SPEC-028-02 R12                                        | —                                                                                                                                                          | conforme |
| R9  | —        | tests                                              | Les attendus viennent des scénarios (textes, routes, clés) ; chaque scénario est relié à un test, à Chrome ou à la revue (`--matrix`) ; aucun test affaibli ni retiré.                                                                           | `/feature-tests`                                                       | —                                                                                                                                                          | conforme |

Axes couverts : exactitude fonctionnelle vs specs · régressions · sens des dépendances · placement des responsabilités ·
sécurité et autorisations · adéquation des tests (testent la SPEC, pas l'implémentation) · abstractions superflues ·
critères visuels et accessibilité.

Changements voulus, décidés par l'utilisateur : les adresses à cocher de `/panier` laissent la place à « Livrer à » et
« Changer » ; le paiement se choisit avant « Commander » et se fait sur la même page ; la page d'une commande n'est plus
le lieu habituel du paiement. Au passage : l'état vide du panier d'un client connecté prend l'icône dessinée de celui
d'un visiteur ; SPEC-027-04 v4 corrige `GET` en `POST /v1/carts/quote`.

## 3. Verdict

**Prêt pour la PR** : aucun constat bloquant ni majeur ; le mineur est corrigé et vérifié, les notes sont laissées avec
leur raison. Limites connues : pas essayé sur un vrai téléphone ni avec un lecteur d'écran ; un transfert réellement
reçu par DJAFAT n'a pas pu être simulé (la vérification reste « en cours » dans l'environnement privé) ; pas de suite
E2E versionnée.
