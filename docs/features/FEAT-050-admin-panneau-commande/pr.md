# feat(admin): version 0.57.0, le panneau d'une commande prêt pour l'adresse, le paiement et l'historique (FEAT-050)

<!-- Contenu de PR préparé ; rien n'est envoyé sans l'accord de l'utilisateur. La synchronisation de `docs_2/` (S-136) est sur
la branche, dans son propre commit, avant celui-ci. -->

## Objectif

L'écran de F-40, écrit sur le contrat de la PR #89 (`docs/40` §1). **Rien ne change encore à l'écran** : `main` n'a pas les
deux routes (B-22). Le jour où il les a, les trois parties paraissent sans nouvelle version de la console.

## Avant / après

|                       | Avant (`main`)                    | Après, avec les routes de B-22                                                           |
| --------------------- | --------------------------------- | ---------------------------------------------------------------------------------------- |
| L'adresse             | Absente                           | « Livraison » : les lignes, le numéro à toucher pour appeler, « Copier l'adresse »       |
| Le paiement           | Absent                            | « Paiement » : comment, combien, l'état, les remboursements ; aucun bouton               |
| L'historique          | « Créée », « Passée », « Livrée » | La dernière étape ; « Voir l'historique » montre tout, avec qui et pourquoi              |
| Sans les routes (404) | —                                 | Le panneau d'avant, sans erreur ; chaque route n'est demandée qu'une fois par chargement |

## Pour le propriétaire du backend

Le SDK attend exactement les réponses de `docs/40` §1.1 et §1.2 (`AdminOrderDetail`, `AdminPayment` dans
`packages/sdk/src/admin.ts`). La console compte sur trois points :

- un 404 sur `GET /admin/payments` veut dire « pas de route » : une commande inconnue doit répondre une liste vide ;
- `history` du plus ancien au plus récent, les paiements du plus récent au plus ancien ;
- `providerRef` absent pour le support.

## Specs et critères couverts

SPEC-050-01 à 05 (v1, `implemented`) ; les six critères AC01 à AC06 ; 20 scénarios, 19 prouvés par des tests, un par la revue
(le plan). SPEC-034-03 passe en v3 : elle disait que ces trois parties ne s'affichent pas.

## Changements d'architecture

- `apps/admin` : `lib/order-reading.ts` (quelles routes lire), `lib/order-panel.ts` (les mots), `OrderSections`.
- `packages/sdk` : `admin.orders.get(id)` et `admin.payments.ofOrder(orderId)`.
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `infra/`. Aucune baseline
  changée, aucune dépendance, aucune migration.

## Vérifications exécutées

`verify --full` sur `288f2fa` + modifications non commitées, 2026-12-27 17:42 UTC (`verification.md`) : 13 vérifications sur 13 passent (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck 24/24, lint 24/24, test 24/24, build 16/16, audit, test:int 76s, e2e 651s). Aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Après ce passage, seuls des documents ont changé ; `pnpm verify:fast` les a vus.

## Captures

Six captures d'exécution dans `assets/exec-*.png` (320, 390 et 1366 px), avec les réponses du contrat, et deux « actuel ».

## Risques et limites

- Les trois parties n'ont pas encore lu un vrai serveur : F-40 reste ouverte jusqu'à cet essai.
- Si `docs/40` change avant sa fusion, les types du SDK sont à relire.
- La revue est celle de l'auteur ; aucun essai sur un vrai téléphone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
