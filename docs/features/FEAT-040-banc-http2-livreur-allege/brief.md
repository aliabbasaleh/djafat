---
feature: FEAT-040
# prettier-ignore
specs: [SPEC-040-01@1, SPEC-040-02@1, SPEC-040-03@1]
---

# FEAT-040 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-040-01.md` à `SPEC-040-03.md` — Décisions : `clarifications.md` (Q01,
  Q02, Q04, Q08 tranchées ; Q03, Q05 à Q07 hypothèses). Plan : `docs/PLAN-DE-SUIVI.md`, F-78, F-76. Audit : `FE-18`.
- Configuration copiée : `infra/deploy/Caddyfile`, `infra/deploy/caddy.Dockerfile` (`caddy:2.8.4-alpine`),
  `infra/deploy/docker-compose.prod.yml` (`API_INTERNAL_BASE_URL`).
- Essai de départ du tree-shaking (FEAT-039) : fichier principal 386 → 357 Kio compressés.

## Fichiers concernés et abstractions à réutiliser

| Couche              | Fichiers                                                                                                                                    | Réutilise                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Banc                | `scripts/e2e/browser/run.mjs`, `support.mjs`, `playwright.config.mjs`, `measure.mjs`, nouveau `served-like-production.spec.mjs`             | lanceur de FEAT-037/038 (`start`, `waitFor`, `portFree`, `stopAll`) |
| Vérification        | `scripts/pipeline/verify.mjs` (étape e2e « indisponible » sans Docker)                                                                      | `record(…, 'unavailable', …)` existant                              |
| Application livreur | `apps/courier/package.json`, nouveau `apps/courier/scripts/build-web.mjs`, `apps/courier/metro.config.js`, `apps/courier/eslint.config.mjs` | `expo export`, configuration Metro d'Expo                           |
| Plan                | `docs/PLAN-DE-SUIVI.md` (F-78, F-76, nouvelle tâche Expo 53 → 58)                                                                           | —                                                                   |

Aucun fichier de l'API, du worker ni des applications Next ; aucune migration ; aucune dépendance ajoutée (l'image Caddy
est celle de la production).

## Stratégie de test dérivée des specs

- SPEC-040-01-SC01 : Playwright (`served-like-production.spec.mjs`) ; SC02 : parcours sur base neuve, en local puis dans
  la CI ; SC03 : essai Docker arrêté.
- SPEC-040-02-SC01 : `measure.mjs` simulé et réel ×2 sur l'ancien et le nouveau banc.
- SPEC-040-03-SC01 : `measure.mjs --real --pages=livreur` ×2 avant et après, taille du fichier principal ; SC02 :
  parcours ; SC03, SC04 : relecture.

## Commandes de vérification

`pnpm test:e2e`, `pnpm test:e2e --serve` puis `node scripts/e2e/browser/measure.mjs [--real]`,
`pnpm --filter @djafat/courier build:web`, `pnpm --filter @djafat/courier lint`, `pnpm check:specs`,
`pnpm verify:fast`.

## Critères de fin

Trois specs `implemented` ; parcours vert par Caddy en local et dans la CI ; référence du nouveau banc dans
`progress.md` et `FE-18` ; tree-shaking gardé ou retiré selon la mesure ; F-78 cochée, F-76 à jour, tâche Expo au plan.
