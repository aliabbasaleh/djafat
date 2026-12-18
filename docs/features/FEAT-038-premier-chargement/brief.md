---
feature: FEAT-038
# prettier-ignore
specs: [SPEC-038-01@1, SPEC-038-02@1, SPEC-038-03@1, SPEC-038-04@1]
---

# FEAT-038 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-038-01.md` à `SPEC-038-04.md` — Décisions : `clarifications.md` (Q01 à
  Q04 tranchées le 2026-12-13, Q05 à Q10 hypothèses). Plan : `docs/PLAN-DE-SUIVI.md`, F-75. Audit : `FE-18`.
- Mesure de départ : FEAT-037 (`progress.md`, cache vidé, 3G lente : 11,6 à 14,6 s pour le contenu principal du site).

## Fichiers concernés et abstractions à réutiliser

| Couche        | Fichiers                                                                                                                        | Réutilise                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Configuration | `apps/web/next.config.mjs`, `apps/restaurant/next.config.mjs` (alias, `extensionAlias`, AVIF pour le site)                      | fonction `webpack` existante, `transpilePackages` |
| Paquets       | `packages/{ui,sdk,core}/package.json` (`sideEffects`), `packages/ui/src/overlay/useOverlay.ts` (`'use client'`)                 | —                                                 |
| Police        | `packages/ui/assets/fonts/plus-jakarta-sans/` (sous-ensemble, `SUBSET.md`), `apps/{web,restaurant}/src/app/fonts.ts`            | `next/font/local`                                 |
| Liens         | `packages/ui/src/navigation/PageLink.tsx` (nouveau), imports dans `packages/ui/src` et `apps/web/src`, ESLint du site et du kit | `next/link`                                       |
| Mesure        | `scripts/e2e/browser/measure.mjs` (`--pages`, `--real`, page « menu » de la console)                                            | Lighthouse 12.8.2 par `npx`                       |

Aucun fichier de l'API, du worker ni des modules métier ; aucune migration ; aucune dépendance ajoutée.

## Stratégie de test dérivée des specs

- SPEC-038-02-SC01/SC02 : `brand-invariants.spec.ts` ; SC03 : comparaison fontTools.
- SPEC-038-03-SC01 à SC04 : `PageLink.spec.tsx` ; SC05 : `measure.mjs --real`.
- SPEC-038-01 : sortie de `next build` avant et après ; SPEC-038-04 : mesures à chaque étape, parcours dans un
  navigateur sur une reconstruction complète.

## Commandes de vérification

`pnpm --filter @djafat/ui test`, `pnpm --filter @djafat/web test`, `pnpm --filter @djafat/restaurant test`,
`next build` des deux applications, `pnpm test:e2e`, `node scripts/e2e/browser/measure.mjs [--real|--4g]
--pages=site,restaurant`, `pnpm check:specs`, `pnpm verify:fast`.

## Critères de fin

Quatre specs `implemented` ; chaque levier mesuré, gardé ou retiré avec ses chiffres ; le parcours vert ; accessibilité
100 et décalage sous 0,1 ; F-75 cochée avec ce qui reste ; besoins hors périmètre au plan (F-77, F-78, B-83).
