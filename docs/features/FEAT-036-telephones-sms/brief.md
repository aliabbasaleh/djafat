---
feature: FEAT-036
# prettier-ignore
specs: [SPEC-036-01@1, SPEC-036-02@1, SPEC-036-03@2]
---

# FEAT-036 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-036-01.md` à `SPEC-036-03.md` — Décisions : `clarifications.md` (Q01 à
  Q04 tranchées le 2026-12-13, Q05 à Q08 hypothèses). Plan : `docs/PLAN-DE-SUIVI.md`, F-32.
- Routes existantes : `apps/api/src/modules/payments/mobile-money/sms-ingest.controller.ts` et `sms-ingest.service.ts`.

## Fichiers concernés et abstractions à réutiliser

| Couche         | Fichiers                                                                                                                            | Réutilise                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| SDK            | `packages/sdk/src/admin.ts` (`smsGateways.list/register/review`, types)                                                             | `ApiHttp`                                                        |
| Admin, logique | `apps/admin/src/lib/sms-gateways.ts`                                                                                                | `orderTime`, `wordsOf`, `ndjamenaNowInput`                       |
| Admin, écrans  | `app/admin/finance/page.tsx`, `components/PhonesTab.tsx`, `AddPhoneDialog.tsx`, `ReceiptForm.tsx` (`initial`), `app/admin/page.tsx` | `Tabs`, `AdaptiveDialog`, `DataTable`, `Checkbox`, `form-checks` |

## Stratégie de test dérivée des specs

Unitaires : `packages/sdk/src/sms-gateways.spec.ts`, `apps/admin/src/lib/sms-gateways.spec.ts`. Chrome sur la
construction de production contre une API privée, téléphone simulé par des SMS signés (HMAC) envoyés à la route du
téléphone.

## Commandes de vérification

`pnpm --filter @djafat/sdk test`, `pnpm --filter @djafat/admin test typecheck lint build`, `pnpm check:specs`,
`pnpm verify:fast`.

## Critères de fin

Trois specs `implemented` ; le secret jamais stocké ; F-32 cochée au plan ; besoins du serveur ajoutés (désactiver un
téléphone ou changer son secret ; marquer un SMS comme traité).
