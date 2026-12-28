---
feature: FEAT-050
specs: [SPEC-050-01@1, SPEC-050-02@1, SPEC-050-03@1, SPEC-050-04@1, SPEC-050-05@1]
---

# FEAT-050 — Brief d'exécution

## Sources

- Feature : `feature.md` ; décisions : `clarifications.md` (Q01 à Q03 tranchées par l'utilisateur, Q04 à Q10 hypothèses).
- Contrat : `docs/40-contrats-console-equipe.md` §1 (PR #89, branche `docs/admin-contracts-b21-b22-b98`).
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables » (l'argent en unités mineures, mis en forme par
  `formatMoney`), `docs/pipeline/architecture-policy.md`.
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`.

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                  | Rôle actuel                   | Changement prévu                                             | Couche       |
| ------------------------------------------------------------------------ | ----------------------------- | ------------------------------------------------------------ | ------------ |
| `packages/sdk/src/admin.ts`                                              | les appels de l'équipe        | `orders.get(id)`, `payments.ofOrder(orderId)` et leurs types | sdk          |
| `apps/admin/src/lib/order-reading.ts` (nouveau)                          | —                             | quelles routes lire, le secours                              | client-logic |
| `apps/admin/src/lib/order-panel.ts` (nouveau)                            | —                             | les mots de l'adresse, du paiement, de l'historique          | client-logic |
| `apps/admin/src/lib/labels.ts`                                           | les mots des codes du serveur | deux états de remboursement                                  | client-logic |
| `apps/admin/src/components/OrderSections.tsx` (+ `.module.css`, nouveau) | —                             | les trois parties                                            | présentation |
| `apps/admin/src/components/OrderPanel.tsx`                               | le panneau (FEAT-034)         | lit par `order-reading`, place les trois parties             | présentation |
| `scripts/e2e/browser/admin-order-panel.spec.mjs` (nouveau)               | —                             | les essais du banc                                           | tests        |

## Stratégie de test dérivée des specs

| Scénario                | Niveau  | Fichier de test                                  | Oracle (ce que la spec exige)                                 |
| ----------------------- | ------- | ------------------------------------------------ | ------------------------------------------------------------- |
| SPEC-050-01-SC01 à SC04 | logique | `apps/admin/src/lib/order-reading.spec.ts`       | quelle route est demandée, combien de fois, ce qui est retenu |
| SPEC-050-01-SC05        | banc    | `scripts/e2e/browser/admin-order-panel.spec.mjs` | le panneau d'avant, une demande par route                     |
| SPEC-050-02-SC01 à SC03 | logique | `apps/admin/src/lib/order-panel.spec.ts`         | les lignes, leur ordre, le texte copié                        |
| SPEC-050-02-SC04        | banc    | `admin-order-panel.spec.mjs`                     | le lien `tel:`, le vrai presse-papiers, le refus              |
| SPEC-050-03-SC01 à SC03 | logique | `order-panel.spec.ts`                            | les mots de chaque état                                       |
| SPEC-050-03-SC04, SC05  | banc    | `admin-order-panel.spec.mjs`                     | aucun bouton, le support, la panne                            |
| SPEC-050-04-SC01 à SC03 | logique | `order-panel.spec.ts`                            | les étapes, les événements, aucun code                        |
| SPEC-050-04-SC04        | banc    | `admin-order-panel.spec.mjs`                     | ouvrir, refermer, le focus                                    |
| SPEC-050-05-SC01        | banc    | `admin-order-panel.spec.mjs`                     | les sept tailles                                              |
| SPEC-050-05-SC02        | revue   | `review.md`                                      | le plan, le journal, la version                               |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/admin test:unit
pnpm --filter @djafat/sdk test:unit
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-050-admin-panneau-commande/verification.md
```

## Critères de fin

- [x] Chaque scénario lié à au moins un test qui cite son ID, et vert (SPEC-050-05-SC02 : la revue)
- [x] `pnpm verify` : aucun nouvel échec
- [x] Captures d'exécution ouvertes une à une (320, 390, 1366 px)
- [x] Revue sans constat bloquant
- [x] `progress.md` à jour, `pr.md` préparé
