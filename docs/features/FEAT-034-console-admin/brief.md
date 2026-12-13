---
feature: FEAT-034
# prettier-ignore
specs: [SPEC-034-01@2, SPEC-034-02@2, SPEC-034-03@2, SPEC-034-04@2, SPEC-034-05@1, SPEC-034-06@2, SPEC-034-07@1]
---

# FEAT-034 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-034-01.md` à `SPEC-034-07.md` (v1) — Décisions : `clarifications.md`
  (Q01 à Q13 tranchées par l'utilisateur le 2026-12-12, Q14 à Q20 hypothèses techniques)
- Spec plus ancienne touchée : SPEC-026-02 v3 (DOC-05)
- Références visuelles : FEAT-034-VIS01 à VIS08 (actuel) ; pas de maquette (« Build directly », FEAT-034-Q08)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md` ; interfaces
  seulement ; l'argent en unités mineures (`BigInt`)

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                        | Rôle actuel                                    | Changement prévu                                                                                                      | Couche       |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------ |
| `packages/sdk/src/http.ts:253`                                                                                 | erreur `NETWORK` avec le message du navigateur | la phrase française, le message du navigateur dans `details` (FE-15)                                                  | client-logic |
| `packages/sdk/src/admin.ts`                                                                                    | routes de la console                           | + `outbox.stuck(params)` et son type (route existante)                                                                | client-logic |
| `apps/admin/src/lib/home.ts` (nouveau)                                                                         | —                                              | lignes « À traiter » selon les pages du compte, chiffres du jour (minuit de N'Djamena, `BigInt`), arrêt de la lecture | client-logic |
| `apps/admin/src/lib/orders.ts` (nouveau)                                                                       | —                                              | onglets et états, mots des états, fusion ordonnée des pages, nombres, heure, annulation permise, raison               | client-logic |
| `apps/admin/src/lib/events.ts` (nouveau)                                                                       | —                                              | mots des types, objet, « depuis 3 h »                                                                                 | client-logic |
| `apps/admin/src/lib/labels.ts` (nouveau)                                                                       | —                                              | mots des codes (comptes, livreurs, restaurants, versements, moyens de paiement, comptes du grand livre)               | client-logic |
| `apps/admin/src/lib/admin-nav.ts`                                                                              | menu, nombres du menu                          | + « Événements bloqués » (admins) ; nombres partagés avec l'Accueil                                                   | client-logic |
| `apps/admin/src/app/admin/layout.tsx`                                                                          | porte, menu, nombres                           | les nombres partagés par un contexte                                                                                  | composition  |
| `apps/admin/src/app/admin/page.tsx`                                                                            | salut et cinq liens                            | « À traiter », « Aujourd'hui », ligne des événements bloqués                                                          | presentation |
| `apps/admin/src/app/admin/orders/page.tsx`, `components/OrderPanel.tsx` (nouveau)                              | tableau, `window.prompt`                       | onglets avec nombres, liste, panneau, annulation avec raison                                                          | presentation |
| `apps/admin/src/app/admin/events/page.tsx` (nouveau)                                                           | —                                              | la liste en lecture seule                                                                                             | presentation |
| `apps/admin/src/components/DataTable.tsx`                                                                      | tableau                                        | cartes sous 600 px                                                                                                    | presentation |
| les autres pages de `apps/admin/src/app/admin/`                                                                | contenu actuel                                 | mots des codes, noms des livreurs, cartes ; mêmes actions                                                             | presentation |
| `docs/features/FEAT-026-navigation-consoles/specs/SPEC-026-02.md`, `apps/restaurant/src/lib/restaurant-nav.ts` | spec v2, code mort                             | v3 ; `readNewOrders`, `AVAILABILITY` retirés avec leurs tests (DOC-05)                                                | presentation |
| `apps/web/src/components/account/Helpers.spec.tsx`, `Steps.spec.tsx`                                           | `userEvent.setup()`                            | `userEvent.setup({ delay: null })`, mêmes vérifications (TEST-10)                                                     | test         |

Réutilisés : `@djafat/ui` (`Tabs` avec nombres, `AdaptiveDialog`, `useMediaQuery`, `Alert`, `Badge`, `Button`),
`lib/step-up-flow.ts` (`withStepUp`), `lib/format.ts`, `readAdminCounts`, `api.admin.*`, `api.orders.get`. Aucune route
nouvelle, aucune arête nouvelle entre modules.

## Stratégie de test dérivée des specs

| Scénario                | Niveau                  | Fichier de test                          | Oracle (ce que la spec exige)                                                                                                                                            |
| ----------------------- | ----------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SPEC-034-01-SC01 à SC05 | logique client          | `apps/admin/src/lib/home.spec.ts`        | les cinq lignes et leurs nombres, « — » ; pas de lignes du support ; 5, 2, 2, 8 800 FCFA ; « 500 et plus » sans 11e page ; la ligne des événements seulement s'il y en a |
| SPEC-034-02-SC01 à SC04 | logique client          | `apps/admin/src/lib/orders.spec.ts`      | nombres par onglet ; mots des états ; fusion ordonnée ; la ligne d'une commande                                                                                          |
| SPEC-034-02-SC05        | Chrome                  | —                                        | des cartes à 390 px ; un choix « Étape » avec les nombres à la place des onglets (v2)                                                                                    |
| SPEC-034-02-SC06        | logique client + Chrome | `apps/admin/src/lib/paging.spec.ts`      | « les noms des restaurants publiés, lus page par page (deux pages de 50) ; un restaurant non publié : « Restaurant inconnu » »                                           |
| SPEC-034-02-SC07        | logique client          | `apps/admin/src/lib/orders.spec.ts`      | « 60 commandes, aucune deux fois ; la page courte termine l'état : plus d'« Afficher plus » »                                                                            |
| SPEC-034-03-SC01 à SC03 | logique client          | `apps/admin/src/lib/orders.spec.ts`      | plats, montants, personnes, heures ; annulation permise ou non ; les messages de la raison                                                                               |
| SPEC-034-03-SC04        | Chrome                  | —                                        | annuler avec le second facteur                                                                                                                                           |
| SPEC-034-04-SC01, SC02  | logique client          | `apps/admin/src/lib/events.spec.ts`      | « Commande passée », « commande 8f90fe57 », « 5 essais », « depuis 3 h » ; « Aucun événement bloqué. »                                                                   |
| SPEC-034-04-SC03        | logique client          | `apps/admin/src/lib/admin-nav.spec.ts`   | « pas d'« Événements bloqués » » pour le support                                                                                                                         |
| SPEC-034-05-SC01, SC02  | logique client          | `apps/admin/src/lib/labels.spec.ts`      | les mots de chaque code ; le livreur par son nom                                                                                                                         |
| SPEC-034-05-SC03        | logique client          | `apps/admin/src/lib/admin-emoji.spec.ts` | aucun pictogramme émoji hors le salut                                                                                                                                    |
| SPEC-034-05-SC04, SC05  | Chrome                  | —                                        | cartes sur téléphone ; mêmes actions                                                                                                                                     |
| SPEC-034-06-SC01        | logique client          | `packages/sdk/src/sdk.spec.ts`           | la phrase française, « Failed to fetch » dans `details`                                                                                                                  |
| SPEC-034-06-SC02        | revue                   | —                                        | SPEC-026-02 v3 ; code mort retiré                                                                                                                                        |
| SPEC-034-06-SC03        | mesure                  | —                                        | mêmes vérifications, bien sous 5 s                                                                                                                                       |
| SPEC-034-07-SC01, SC02  | Chrome                  | —                                        | sept tailles ; clavier et noms                                                                                                                                           |
| SPEC-034-07-SC03        | revue                   | —                                        | aucun fichier serveur                                                                                                                                                    |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/admin test:unit
pnpm --filter @djafat/sdk test:unit
pnpm check:specs
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-034-console-admin/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
