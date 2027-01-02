---
feature: FEAT-052
# prettier-ignore
specs: [SPEC-052-01@1, SPEC-052-02@1, SPEC-052-03@1, SPEC-052-04@1, SPEC-052-05@1]
---

# FEAT-052 — Brief d'exécution

## Sources

- `feature.md`, `clarifications.md` (les réponses de l'utilisateur font foi).
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables », `docs/pipeline/architecture-policy.md`.
- Specs déjà livrées qui changent : SPEC-022-05 v8, SPEC-022-06 v6, SPEC-026-04 v5, SPEC-032-05 v2, SPEC-043-04 v5, SPEC-046-01 v4.

## Où va chaque chose

| Couche                                   | Ce qui s'y trouve                                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `packages/core/src/catalog/`             | les groupes, la clé d'un nom, la recherche par début de mot, les 102 icônes et leurs mots ; pur                             |
| `packages/tokens/src/category-icons.ts`  | les dessins, copiés de Lucide 1.73.0, sans dépendance                                                                       |
| `packages/ui/src/icons/CategoryIcon.tsx` | l'icône d'une catégorie, dans une entrée à part du kit                                                                      |
| `packages/sdk/src/`                      | `category-types.ts` (les routes), `application-track.ts` (les mots de la bienvenue et de l'attente, pour les deux portails) |
| `apps/api/src/modules/catalog/`          | la liste, la section d'un plat, le filtre ; `catalog` ne dépend ni de `orders` ni de `payments`                             |
| `apps/api/src/modules/auth/`             | l'avis « dossier reçu », envoyé par les deux modules qui reçoivent un dossier                                               |
| `apps/courier/lib/layout.ts`             | les largeurs, pures et testées sans écran ; `components/Page.tsx` les donne aux écrans                                      |

## Tests dérivés des specs

| Scénarios               | Fichiers                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-052-01-SC01 à SC08 | `packages/core`, `packages/ui`, `apps/api` (unité et `catalog.int.spec.ts`), `apps/restaurant`, `apps/admin`, `apps/web` ; `applications.spec.mjs`, `home-and-list.spec.mjs` |
| SPEC-052-02-SC01 à SC03 | `packages/sdk/src/application-track.spec.ts` ; `courier-signup.spec.mjs`, `restaurant-signup.spec.mjs`, `applications.spec.mjs`                                              |
| SPEC-052-03-SC01 à SC04 | les services des deux dossiers, `account-notice.provider.spec.ts` ; `applications.spec.mjs`                                                                                  |
| SPEC-052-04-SC01 à SC06 | `packages/sdk/src/application-track.spec.ts` ; `applications.spec.mjs`                                                                                                       |
| SPEC-052-05-SC01 à SC07 | `apps/courier/lib/layout.spec.ts`, `application.spec.ts` ; `courier-app.spec.mjs`, `applications.spec.mjs`, `order-journey.spec.mjs`                                         |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/api test:int
pnpm test:e2e
```

## Critères de fin

- [x] Chaque scénario lié à un test qui cite son ID
- [x] `pnpm verify:fast` : aucun nouvel échec
- [x] Les écrans regardés à 390, 768, 1024 et 1366 px
- [x] `progress.md`, `review.md`, `pr.md`
