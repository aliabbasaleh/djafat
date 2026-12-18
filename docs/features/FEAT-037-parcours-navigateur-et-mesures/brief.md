---
feature: FEAT-037
# prettier-ignore
specs: [SPEC-037-01@2, SPEC-037-02@1, SPEC-037-03@1]
---

# FEAT-037 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-037-01.md` à `SPEC-037-03.md` — Décisions : `clarifications.md` (Q01 à
  Q04 tranchées le 2026-12-13, Q05 à Q10 hypothèses). Plan : `docs/PLAN-DE-SUIVI.md`, F-71 et F-72. Audit : `TEST-02`
  (aucun test de bout en bout), `QA-01` (accessibilité et vitesse jamais mesurées).
- Existant réutilisé : le jeu d'essai (`apps/api/prisma/seed.ts`), les fournisseurs simulés de l'API (codes lus dans
  Redis), le travail `integration` de la CI (services, installation, migration), l'étape `e2e` de
  `scripts/pipeline/verify.mjs`.

## Fichiers concernés et abstractions à réutiliser

| Couche          | Fichiers                                                                                                       | Réutilise                                                         |
| --------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Outillage, test | `scripts/e2e/browser/{run,support,measure}.mjs`, `order-journey.spec.mjs`, `playwright.config.mjs`             | `next start`, `expo export`, `turbo`, routes existantes de l'API  |
| Racine          | `package.json` (`test:e2e`, `@playwright/test` 1.57.0), `pnpm-lock.yaml`                                       | —                                                                 |
| CI, verify      | `.github/workflows/ci.yml` (travail `e2e`), `scripts/pipeline/verify.mjs` (étape `e2e`)                        | sortie `heavy` de `ci-scope.mjs`, étapes du travail `integration` |
| Kit             | `packages/ui/src/catalog/Catalog.module.css` (`.cardClosed`), `ProductCard.tsx` (`h3`), `ProductCard.spec.tsx` | —                                                                 |
| Site            | `apps/web/src/app/globals.css` (`#contenu`), `apps/web/next.config.mjs` (`images.imageSizes`)                  | `next/image`                                                      |

Aucun fichier de l'API, du worker ni des modules métier ; aucune migration.

## Stratégie de test dérivée des specs

- SPEC-037-01-SC01 et SC02 : Playwright, `order-journey.spec.mjs`, sur une base neuve, trois fois de suite pour la
  stabilité ; SC03 à la main (sortie, ports libres après).
- SPEC-037-02 : relecture de `ci.yml` et premier passage de la CI sur la pull request.
- SPEC-037-03-SC03 : `ProductCard.spec.tsx` (vitest) ; SC01, SC02, SC04, SC05 : seconde mesure Lighthouse sur la pile
  reconstruite, chiffres avant et après dans l'audit ; le parcours repasse sur cette pile.

## Commandes de vérification

`pnpm test:e2e` (base de test neuve, Redis 13), `node scripts/e2e/browser/measure.mjs`,
`pnpm --filter @djafat/ui test`, `pnpm --filter @djafat/web build`, `pnpm check:specs`, `pnpm check:audit`,
`pnpm verify:fast`.

## Critères de fin

Trois specs `implemented` ; le parcours vert trois fois de suite ; les problèmes graves de la première mesure corrigés et
vérifiés par la seconde ; le reste au plan ; F-71 et F-72 cochées ; `TEST-02` et `QA-01` mis à jour dans l'audit.
