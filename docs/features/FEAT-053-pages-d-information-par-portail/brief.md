---
feature: FEAT-053
specs: [SPEC-053-01@2, SPEC-053-02@1]
---

# FEAT-053 — Brief d'exécution

## Sources

- `feature.md`, `clarifications.md` (Q01 à Q11) ; les textes de FEAT-051 (`/conditions`, `/confidentialite`, `/a-propos`, `/contact`).
- Ce que le service fait vraiment, lu dans le code avant de l'écrire : `RestaurantOrderSummary`, `DeliveryContext`, la position du
  livreur (`couriers.last_*`), les offres, les espèces, les versements du lundi, les rôles de la console.
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables », `docs/pipeline/architecture-policy.md`.
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`, ni `infra/`.

## Fichiers concernés et abstractions à réutiliser

| Fichier                                               | Rôle                                                                                      | Utilisé par      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------- |
| `packages/ui/src/reading/Reading.tsx`                 | une page à lire : haut de page, colonne de cartes, articles, lignes à comparer, cartes    | site, restaurant |
| `apps/web/src/app/*/page.tsx` (cinq pages)            | les textes des clients ; `InfoPage.tsx` et `ContactDetails.tsx` de FEAT-051 disparaissent | site             |
| `apps/restaurant/src/app/{terms,privacy}/page.tsx`    | les textes des restaurants, dans `LegalFrame`                                             | restaurant       |
| `apps/restaurant/src/app/restaurant/support/page.tsx` | « Support » selon le cas                                                                  | restaurant       |
| `apps/courier/lib/legal.ts`, `LegalScreen.tsx`        | les textes des livreurs, dessinés avec les vues de l'application (`Screen`, `Columns`)    | livreur          |

## Stratégie de test dérivée des specs

| Scénario                | Niveau            | Fichier de test                                                                                       |
| ----------------------- | ----------------- | ----------------------------------------------------------------------------------------------------- |
| SPEC-053-01-SC01 à SC03 | composant         | `apps/web/src/components/site/InfoPage.spec.tsx`                                                      |
| SPEC-053-01-SC04        | navigateur        | `scripts/e2e/browser/site-pages.spec.mjs`                                                             |
| SPEC-053-01-SC05        | composant         | `apps/web/src/components/site/InfoPage.spec.tsx`                                                      |
| SPEC-053-01-SC06        | navigateur        | `scripts/e2e/browser/site-pages.spec.mjs`                                                             |
| SPEC-053-01-SC07        | navigateur        | `scripts/e2e/browser/site-pages.spec.mjs`                                                             |
| SPEC-053-01-SC08        | composant         | `apps/web/src/components/site/InfoPage.spec.tsx`                                                      |
| SPEC-053-02-SC01        | navigateur        | `scripts/e2e/browser/courier-signup.spec.mjs`                                                         |
| SPEC-053-02-SC02        | unité, navigateur | `apps/courier/lib/legal.spec.ts`, `scripts/e2e/browser/courier-app.spec.mjs`                          |
| SPEC-053-02-SC03        | unité, navigateur | `apps/restaurant/src/lib/signin-invariants.spec.ts`, `scripts/e2e/browser/restaurant-signup.spec.mjs` |
| SPEC-053-02-SC04        | unité, navigateur | `apps/restaurant/src/lib/legal.spec.ts`, `scripts/e2e/browser/restaurant-pages.spec.mjs`              |
| SPEC-053-02-SC05        | unité             | `apps/courier/lib/legal.spec.ts`, `apps/restaurant/src/lib/legal.spec.ts`                             |
| SPEC-053-02-SC06        | navigateur        | les quatre fichiers ci-dessus                                                                         |
| Le kit (`Reading`)      | composant         | `packages/ui/src/reading/Reading.spec.tsx`                                                            |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm test:e2e
```

## Critères de fin

- [x] Chaque scénario lié à un test qui cite son ID, et vert
- [x] `pnpm verify:fast` : aucun nouvel échec
- [x] Les pages regardées dans le navigateur, aux trois tailles
- [x] `progress.md`, `review.md`, `pr.md`
