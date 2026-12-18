---
feature: FEAT-039
# prettier-ignore
specs: [SPEC-039-01@1, SPEC-039-02@1, SPEC-039-03@1, SPEC-039-04@1]
---

# FEAT-039 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-039-01.md` à `SPEC-039-04.md` — Décisions : `clarifications.md` (Q01 à
  Q04 et Q06 tranchées, Q05 et Q07 hypothèses). Plan : `docs/PLAN-DE-SUIVI.md`, F-77, F-79, F-76. Audit : `FE-18`.
- Mesure de départ : construction de `main` (`e9c1321`), deux passages `measure.mjs --real`.

## Fichiers concernés et abstractions à réutiliser

| Couche              | Fichiers                                                                                                     | Réutilise                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Site                | `apps/web/src/lib/shared-reads.ts` (nouveau), `apps/web/src/lib/api.ts`                                      | client du SDK (`createApiClient`)             |
| Console             | `apps/restaurant/src/components/ConsoleLoading.tsx` et `.module.css` (nouveaux), `app/restaurant/layout.tsx` | kit `BrandLogo`, `Skeleton`, `VisuallyHidden` |
| Application livreur | aucun (découpage essayé puis retiré)                                                                         | —                                             |
| Tests               | `apps/web/src/lib/shared-reads.spec.ts`, `scripts/e2e/browser/console-loading.spec.mjs`                      | Vitest, Playwright (FEAT-037)                 |

Aucun fichier de l'API ni du worker ; aucune migration ; aucune dépendance ajoutée.

## Stratégie de test dérivée des specs

- SPEC-039-01-SC01 à SC04 : Vitest ; SC05 : mesure réelle (demandes comptées).
- SPEC-039-02-SC01 : Playwright, JavaScript coupé ; SC02, SC03 : mesure et captures.
- SPEC-039-03 : mesures de chaque essai ; relecture du diff.
- SPEC-039-04 : parcours sur reconstruction complète, mesures.

## Commandes de vérification

`pnpm --filter @djafat/web test`, `pnpm --filter @djafat/restaurant test`, `pnpm test:e2e`,
`node scripts/e2e/browser/measure.mjs --real --pages=site-panier,site-commande,site-compte,restaurant,livreur`,
`pnpm check:specs`, `pnpm verify:fast`.

## Critères de fin

Quatre specs `implemented` ; panier et console plus rapides mesurés ; application livreur inchangée ; parcours vert ;
F-77 et F-79 cochées, F-76 mise à jour au plan.
