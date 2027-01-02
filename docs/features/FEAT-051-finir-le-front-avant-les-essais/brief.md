---
feature: FEAT-051
# prettier-ignore
specs: [SPEC-051-01@1, SPEC-051-02@3, SPEC-051-03@1, SPEC-051-04@1, SPEC-051-05@1, SPEC-051-06@1, SPEC-051-07@1, SPEC-051-08@1, SPEC-051-09@1, SPEC-051-10@1, SPEC-051-11@2]
---

# FEAT-051 — Brief d'exécution

## Sources

- `feature.md`, `clarifications.md` ; `docs/PLAN-DE-SUIVI.md` (F-11, F-21, F-35, F-45, F-53) ; l'audit (`docs_2/FINDINGS.md`, FE-20 à
  FE-23).
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables », `docs/pipeline/architecture-policy.md`.
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`, ni `infra/`.

## Ce qui est partagé

| Fichier                                    | Rôle                                                              | Utilisé par               |
| ------------------------------------------ | ----------------------------------------------------------------- | ------------------------- |
| `packages/sdk/src/support.ts`              | les liens WhatsApp et appel                                       | site, restaurant, livreur |
| `packages/sdk/src/refusals.ts`             | un refus du serveur, en français                                  | toutes les applications   |
| `packages/ui/src/navigation/ShellBell.tsx` | la cloche et son panneau, dans le cadre des consoles (`AppShell`) | restaurant, admin         |

## Tests dérivés des specs

| Scénarios               | Fichiers                                                                                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-051-01-SC01 à SC04 | `apps/courier/lib/collect.spec.ts`                                                                                                                                      |
| SPEC-051-02-SC01 à SC03 | `packages/sdk/src/support.spec.ts`                                                                                                                                      |
| SPEC-051-03-SC01 à SC10 | `apps/web/src/lib/cart-refusal.spec.ts` (SC01 à SC04), `apps/web/src/app/panier/CartRefusals.spec.tsx` (SC05 à SC10).                                                   |
| SPEC-051-04-SC01 à SC07 | `apps/restaurant/src/lib/order-news.spec.ts` (SC01 à SC04), `packages/ui/src/navigation/AppShell.spec.tsx` (SC05, SC06), `apps/restaurant/src/lib/ring.spec.ts` (SC07). |
| SPEC-051-05-SC01 à SC04 | `apps/web/src/components/site/CourierLeftMessage.spec.tsx`                                                                                                              |
| SPEC-051-06-SC01 à SC06 | `packages/sdk/src/refusals.spec.ts` (SC01 à SC04), `apps/admin/src/lib/refusals.spec.ts` (SC05, SC06).                                                                  |
| SPEC-051-07-SC01 à SC02 | `apps/courier/lib/note-playback.spec.ts`                                                                                                                                |
| SPEC-051-08-SC01 à SC05 | `apps/admin/src/lib/settlements.spec.ts`                                                                                                                                |
| SPEC-051-09-SC01 à SC06 | `apps/admin/src/lib/team-news.spec.ts`                                                                                                                                  |
| SPEC-051-10-SC01 à SC02 | Dans le navigateur, sur le site construit                                                                                                                               |
| SPEC-051-11-SC01 à SC04 | `apps/web/src/components/account/Steps.spec.tsx` (SC01), `apps/web/src/app/panier/Checkout.spec.tsx` (SC02), `scripts/e2e/browser/site-pages.spec.mjs` (SC03, SC04).    |
| SPEC-051-11-SC05, SC06  | `apps/mobile/lib/terms.spec.ts`                                                                                                                                         |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm test:e2e
```

## Critères de fin

- [x] Chaque scénario lié à un test qui cite son ID, ou relu dans le navigateur (SPEC-051-10)
- [x] `pnpm verify:fast` : aucun nouvel échec
- [x] Les écrans nouveaux regardés dans le navigateur
- [x] `progress.md`, `review.md`, `pr.md`
