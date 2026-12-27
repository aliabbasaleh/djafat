---
feature: FEAT-049
specs: [SPEC-049-01@1, SPEC-049-02@1, SPEC-049-03@1, SPEC-049-04@1]
---

# FEAT-049 — Brief d'exécution

## Sources

- Feature : `feature.md` ; décisions : `clarifications.md` (Q01 à Q04 tranchées par l'utilisateur, Q05 à Q15 hypothèses).
- Specs : `specs/SPEC-049-01.md` à `SPEC-049-04.md`, clarifiées, version 1.
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables », `docs/pipeline/architecture-policy.md`. Rien ici ne
  touche l'argent.
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`.

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                   | Rôle actuel                                           | Changement prévu                                                            | Couche       |
| ------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------- | ------------ |
| `packages/sdk/src/admin.ts`                                               | les appels de l'équipe                                | `deliveries.get(id)` sur `GET /deliveries/:id`                              | sdk          |
| `packages/sdk/src/orders.ts`                                              | `Order`                                               | `customerId`, déjà envoyé par le serveur                                    | sdk          |
| `apps/admin/src/lib/delivery-alerts.ts` (nouveau)                         | —                                                     | les règles, sans React : 5 minutes, « Vu », l'ordre, les mots, ce qui sonne | client-logic |
| `apps/admin/src/lib/alert-sound.ts` (nouveau)                             | — (le modèle : `apps/restaurant/src/lib/sound.ts`)    | le son, le choix gardé                                                      | client-logic |
| `apps/admin/src/lib/realtime.ts` (nouveau)                                | — (le modèle : `apps/restaurant/src/lib/realtime.ts`) | la room et ses événements                                                   | client-logic |
| `apps/admin/src/components/useDeliveryAlerts.ts` (nouveau)                | —                                                     | les lectures, le temps réel, le son                                         | présentation |
| `apps/admin/src/components/DeliveryAlerts.tsx` (+ `.module.css`, nouveau) | —                                                     | la barre et la liste                                                        | présentation |
| `apps/admin/src/app/admin/layout.tsx`                                     | le cadre                                              | la barre dans `banner`, la liste dans `StepUpProvider`                      | présentation |
| `scripts/e2e/browser/admin-alerts.spec.mjs` (nouveau)                     | —                                                     | les essais du banc                                                          | tests        |

## Stratégie de test dérivée des specs

| Scénario                | Niveau       | Fichier de test                                    | Oracle (ce que la spec exige)                                |
| ----------------------- | ------------ | -------------------------------------------------- | ------------------------------------------------------------ |
| SPEC-049-01-SC01, SC02  | logique      | `apps/admin/src/lib/delivery-alerts.spec.ts`       | rien à 4 min 59 s, l'alerte à 5 min ; une date lue une fois  |
| SPEC-049-01-SC03, SC04  | banc         | `scripts/e2e/browser/admin-alerts.spec.mjs`        | l'alerte paraît, reste quand la lecture échoue, part seule   |
| SPEC-049-01-SC05        | logique+banc | `delivery-alerts.spec.ts`, `admin-alerts.spec.mjs` | la finance : aucune demande, aucune connexion                |
| SPEC-049-02-SC01 à SC03 | logique      | `delivery-alerts.spec.ts`                          | une par livraison, « Vu », rien de personnel gardé           |
| SPEC-049-02-SC04        | banc         | `admin-alerts.spec.mjs`                            | un vrai échec, du serveur à l'écran, le rechargement, « Vu » |
| SPEC-049-03-SC01, SC03  | logique      | `delivery-alerts.spec.ts`                          | les mots, l'ordre, un son par lecture                        |
| SPEC-049-03-SC02, SC05  | banc         | `admin-alerts.spec.mjs`                            | la liste, le panneau, le retour ; les sept tailles           |
| SPEC-049-03-SC04        | logique+banc | `alert-sound.spec.ts`, `admin-alerts.spec.mjs`     | le choix gardé                                               |
| SPEC-049-04-SC01        | revue        | `review.md`                                        | le plan, B-99, la version                                    |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/admin test:unit
pnpm --filter @djafat/sdk test:unit
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-049-admin-alertes-livraison/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (SPEC-049-04 : la revue)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Captures d'exécution ouvertes une à une (320, 390, 1366 px)
- [ ] Revue sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
