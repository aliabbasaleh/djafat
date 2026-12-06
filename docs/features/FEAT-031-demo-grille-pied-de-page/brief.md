---
feature: FEAT-031
specs: [SPEC-031-01@1, SPEC-031-02@1, SPEC-031-03@1]
---

# FEAT-031 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-031-01.md` à `SPEC-031-03.md` (v1) — Clarifications : Q01 à Q05.
- Références visuelles : FEAT-031-VIS01, VIS02 (actuel), VIS03 (inspiration).

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                 | Rôle actuel                     | Changement prévu                                                                                                        | Couche          |
| --------------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------- |
| `apps/api/prisma/seed.ts`                                                               | Données de démonstration        | Photos `pd.w.org`, trois plats et une catégorie de plus, remplacement des images `placehold.co` d'une base déjà remplie | données d'essai |
| `apps/web/next.config.mjs`                                                              | Hôtes d'images permis           | + `pd.w.org`                                                                                                            | configuration   |
| `packages/ui/src/catalog/Catalog.module.css`                                            | Grille et carte des restaurants | 2 / 3 / 4 colonnes dès 360 / 600 / 905 px ; carte resserrée sous 600 px                                                 | présentation    |
| `apps/web/src/app/page.tsx`                                                             | Accueil, deux grilles           | Une grille, les ouverts d'abord                                                                                         | présentation    |
| `apps/web/src/app/restaurants/loading.module.css`, `loading.tsx`                        | Squelette de `/restaurants`     | Mêmes colonnes, 8 cartes                                                                                                | présentation    |
| `apps/web/src/components/site/SiteFooter.tsx` (nouveau), `apps/web/src/app/layout.tsx`  | `Footer` du kit à colonnes      | Cinq liens                                                                                                              | présentation    |
| `apps/web/src/app/{confidentialite,accessibilite,a-propos,contact}/page.tsx` (nouveaux) | —                               | Les pages des liens                                                                                                     | présentation    |

## Stratégie de test dérivée des specs

| Scénario               | Niveau           | Fichier de test                                       | Oracle (ce que la spec exige)                                                                |
| ---------------------- | ---------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| SPEC-031-01-SC01       | base privée      | `progress.md`                                         | photos `pd.w.org`, trois plats nouveaux, Le Palace Fermé inchangé                            |
| SPEC-031-01-SC02       | Chrome           | `progress.md`                                         | chaque carte et chaque plat a sa photo                                                       |
| SPEC-031-01-SC03       | revue            | `review.md`                                           | seule une image `placehold.co` ou absente est remplacée                                      |
| SPEC-031-02-SC01       | composant (kit)  | `packages/ui/src/catalog/RestaurantCardGrid.spec.tsx` | 1 / 2 (360) / 3 (600) / 4 (905) colonnes                                                     |
| SPEC-031-02-SC02       | Chrome           | `progress.md`                                         | une grille, 1-2-2-3-4-4-4 colonnes aux 7 tailles                                             |
| SPEC-031-03-SC01, SC02 | composant (site) | `apps/web/src/components/site/SiteFooter.spec.tsx`    | cinq liens dans l'ordre, aucune image ; titres des pages, liens d'inscription, lien WhatsApp |
| SPEC-031-03-SC03       | Chrome           | `progress.md`                                         | pages aux 7 tailles                                                                          |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/ui test
pnpm --filter @djafat/web test
node scripts/pipeline/check-specs.mjs --matrix FEAT-031
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (ou preuve Chrome / revue)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
