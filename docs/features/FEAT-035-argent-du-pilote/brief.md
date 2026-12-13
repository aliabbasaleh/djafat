---
feature: FEAT-035
# prettier-ignore
specs: [SPEC-035-01@1, SPEC-035-02@1, SPEC-035-03@1, SPEC-035-04@2]
---

# FEAT-035 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-035-01.md` à `SPEC-035-04.md` — Décisions : `clarifications.md`
  (Q01 à Q09 tranchées par l'utilisateur le 2026-12-13, Q10 à Q16 hypothèses techniques).
- Plan : `docs/PLAN-DE-SUIVI.md`, tâches F-30, F-31, F-51 (frontend seulement : aucune route ni table nouvelle).
- Routes existantes : `apps/api/src/modules/payments/mobile-money/mobile-money.controller.ts` (reçus, versement),
  `apps/api/src/modules/deliveries/courier-cash.controller.ts` (espèces).

## Fichiers concernés et abstractions à réutiliser

| Couche               | Fichiers                                                                                                                                                                                                    | Réutilise                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| SDK (contrat client) | `packages/sdk/src/courier-cash.ts` (nouveau : `CourierCashStatus`, `courierCashLevel`, `cashFillPercent`), `admin.ts` (`receipts.list/record/remit`, `couriers.cash`), `courier.ts` (`getCash`), `index.ts` | `ApiHttp`, `MoneyJson`                                                                                                         |
| Kit                  | `packages/ui/src/form/Select.tsx` (`error`, `helpText`, comme `Input`)                                                                                                                                      | `Form.module.css`, `Icon`                                                                                                      |
| Admin, logique       | `apps/admin/src/lib/receipts.ts`, `lib/cash.ts`                                                                                                                                                             | `orderTime`, `formatMoney`, `PAYMENT_PROVIDER`, `courierName`, `phoneText`, `phoneFieldError`/`phoneForSending`, `form-checks` |
| Admin, écrans        | `app/admin/finance/page.tsx` (deux onglets), `components/ReceiptsTab.tsx`, `ReceiptForm.tsx`, `RemitDialog.tsx`, `app/admin/couriers/page.tsx`                                                              | `Tabs`, `AdaptiveDialog`, `DataTable`, `ErrorSummary`, `Radio`, `readPerson`, `isFullAdmin`                                    |
| Livreur              | `apps/courier/lib/cash.ts`, `components/CashBanner.tsx`, `CashCard.tsx`, `app/(app)/(tabs)/home.tsx`, `earnings.tsx`                                                                                        | `formatMoney`, `BigButton`, `Icon`, `useFocusEffect`                                                                           |

## Stratégie de test dérivée des specs

- Unitaires (vitest), un titre par scénario : `packages/sdk/src/courier-cash.spec.ts` (seuils, `bigint`, chemins),
  `apps/admin/src/lib/receipts.spec.ts` et `cash.spec.ts`, `apps/courier/lib/cash.spec.ts`,
  `packages/ui/src/form/Select.spec.tsx`.
- Chrome sur les constructions de production, environnement privé, données faites par l'API (livraisons en espèces de
  bout en bout) : les scénarios `[evidence: manual]` et tous les autres revus à l'écran — `progress.md`.

## Commandes de vérification

- `pnpm --filter @djafat/sdk test`, `pnpm --filter @djafat/ui test`, `pnpm --filter @djafat/admin test`,
  `pnpm --filter @djafat/courier test`
- `pnpm --filter @djafat/admin typecheck lint build`, `pnpm --filter @djafat/courier typecheck lint build:web`
- `pnpm check:specs`, `pnpm verify:fast`

## Critères de fin

- Les quatre specs `implemented`, chaque scénario couvert par un test ou une preuve à l'écran notée dans `progress.md`.
- Aucun appel direct à l'API depuis un écran ; aucun montant additionné par un écran ; aucun émoji nouveau.
- `docs/PLAN-DE-SUIVI.md` : F-30, F-31, F-51 cochées ; les besoins du serveur relevés ajoutés (B-15, B-29, B-22).
