---
feature: FEAT-032
# prettier-ignore
specs: [SPEC-032-01@2, SPEC-032-02@2, SPEC-032-03@1, SPEC-032-04@1, SPEC-032-05@1, SPEC-032-06@2, SPEC-032-07@1, SPEC-032-08@1]
---

# FEAT-032 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-032-01.md` à `SPEC-032-08.md` (v1) — Décisions : `clarifications.md`
- Références visuelles : FEAT-032-VIS06 à VIS12 (attendu, faisant foi) ; VIS01 à VIS05 (actuel)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md` ; interfaces
  seulement (aucun fichier de `apps/api`, `apps/worker`, `packages/core`)

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                           | Rôle actuel                                       | Changement prévu                                                                                              | Couche         |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------- |
| `packages/tokens/src/icons.ts`                                                                                    | icônes Lucide 1.73.0 copiées                      | + `volume-2`, `volume-x`, `pause`, `copy`, `camera`, `timer`, `hourglass` (copiées du paquet `lucide` 1.73.0) | présentation   |
| `packages/ui/src/navigation/Tabs.tsx`                                                                             | `tablist` APG, libellés                           | `count` et `countLabel` par onglet, variante `segmented`                                                      | présentation   |
| `packages/ui/src/navigation/AppShell.tsx`                                                                         | l'état du lieu : lien ou texte (`AppShellStatus`) | `toggle` : un bouton `role="switch"` (`on`, `onToggle`, `disabled`)                                           | présentation   |
| `packages/ui/src/overlay/AdaptiveDialog.tsx` (nouveau)                                                            | —                                                 | par le bas sous 905 px (`Drawer`), centrée au-dessus (`Modal`) ; pied de boutons                              | présentation   |
| `packages/sdk/src/applications.ts:248`                                                                            | `restaurantStatusLine` avec pictogramme           | le texte sans pictogramme (SPEC-022-05 v7)                                                                    | logique client |
| `apps/restaurant/src/lib/board.ts` (nouveau)                                                                      | —                                                 | étapes, onglet d'ouverture, action, retard, temps, raisons et contrôle du refus                               | logique client |
| `apps/restaurant/src/lib/ring.ts` (nouveau)                                                                       | —                                                 | quand sonner : nouvelle commande, toutes les 4 s, arrêt                                                       | logique client |
| `apps/restaurant/src/lib/pause.ts` (nouveau)                                                                      | —                                                 | l'état montré (interrupteur ou texte), la demande, le rappel (début, report)                                  | logique client |
| `apps/restaurant/src/lib/menu.ts` (nouveau)                                                                       | —                                                 | écart de prix, contrôles du panneau et des groupes, changements à envoyer                                     | logique client |
| `apps/restaurant/src/lib/hours.ts` (nouveau)                                                                      | —                                                 | jours ↔ plages du serveur, contrôles, ajout, copie                                                           | logique client |
| `apps/restaurant/src/lib/wallet.ts` (nouveau)                                                                     | —                                                 | début de semaine à l'heure de la ville, comptage des commandes livrées par pages                              | logique client |
| `apps/restaurant/src/lib/sound.ts`                                                                                | le tintement, `primeSound`                        | + l'état du navigateur (son possible ou non)                                                                  | adaptateur     |
| `apps/restaurant/src/lib/console-orders.ts` (nouveau)                                                             | —                                                 | contexte : la file, le son, la sonnerie, partagés par le cadre et le tableau                                  | composition    |
| `apps/restaurant/src/lib/restaurant-nav.ts:45`                                                                    | l'état du lieu                                    | l'interrupteur de pause (SPEC-032-04 R1)                                                                      | logique client |
| `apps/restaurant/src/app/restaurant/layout.tsx`                                                                   | cadre, nombre de commandes                        | la file lue (événements, 20 s), la sonnerie, l'interrupteur, la question, le rappel                           | composition    |
| `apps/restaurant/src/app/restaurant/page.tsx`, `components/OrderBoard.tsx`, `OrderCard.tsx`                       | le tableau                                        | onglets ou colonnes, cartes, son ; « Bonjour » retiré                                                         | présentation   |
| `apps/restaurant/src/components/RefuseDialog.tsx`, `SoundControl.tsx`, `PauseControls.tsx` (nouveaux)             | —                                                 | la fenêtre de refus, l'état du son et sa ligne, la question et le rappel                                      | présentation   |
| `apps/restaurant/src/app/restaurant/menu/page.tsx`, `components/DishPanel.tsx`, `OptionGroups.tsx` (nouveaux)     | liste, fenêtres centrées                          | liste avec photos, panneau du plat, groupes ; `ProductFormModal.tsx` retiré                                   | présentation   |
| `apps/restaurant/src/app/restaurant/hours/page.tsx`                                                               | une plage par jour                                | plusieurs plages, copie, messages                                                                             | présentation   |
| `apps/restaurant/src/app/restaurant/wallet/page.tsx`                                                              | une carte par devise                              | deux tuiles, commandes livrées                                                                                | présentation   |
| `history/page.tsx`, `profile/page.tsx`, `papers/page.tsx`, `support/page.tsx`, `location/page.tsx`                | les autres pages                                  | même présentation ; cartes sous 600 px ; bouton de pause retiré du Profil ; aucun émoji                       | présentation   |
| `components/ApplicationSteps.tsx`, `PhotoPicker.tsx`, `LocationMap.tsx`, `DataTable.tsx`, `CategoryFormModal.tsx` | composants de la console                          | icônes dessinées ; cartes sous 600 px                                                                         | présentation   |

Réutilisés : `api.restaurant.*` (`packages/sdk/src/restaurant.ts`, dont `products.uploadPhoto`), `useRoomRealtime`,
`formatCurrency` (`formatMoney`), `form-checks` (`@djafat/sdk`, FEAT-029), kit `Drawer`, `Modal`, `Switch`, `Alert`,
`EmptyState`, `Icon`.

## Stratégie de test dérivée des specs

| Scénario                      | Niveau         | Fichier de test                                   | Oracle (ce que la spec exige)                                                                              |
| ----------------------------- | -------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| SPEC-032-01-SC01              | logique client | `apps/restaurant/src/lib/board.spec.ts`           | « Nouvelles » 2 (alerte), « En préparation » 3, « Prêtes » 2, « En livraison » 0 ; « Nouvelles » choisi    |
| SPEC-032-01-SC02              | logique client | `board.spec.ts`                                   | « En préparation », puis « Nouvelles »                                                                     |
| SPEC-032-01-SC03, SC04        | Chrome         | —                                                 | quatre colonnes à 1366 px ; de nouvelle à prête à 820 px sans parcourir les autres étapes                  |
| SPEC-032-01-SC05              | logique client | `board.spec.ts`                                   | l'action de chaque statut ; aucun badge                                                                    |
| SPEC-032-01-SC06              | logique client | `board.spec.ts`                                   | 9 normal, 20 et 25 orange, 26 rouge « En retard de 1 min » ; T = 0 : « 7 min »                             |
| SPEC-032-01-SC07              | logique client | `board.spec.ts`                                   | « À l'instant », « Il y a 3 min »                                                                          |
| SPEC-032-02-SC01 à SC05       | logique client | `apps/restaurant/src/lib/ring.spec.ts`            | tout de suite puis toutes les 4 s ; arrêt ; une seule sonnerie ; rien son coupé                            |
| SPEC-032-02-SC06, SC07        | Chrome         | —                                                 | sur Menu aussi ; « Son coupé » puis « Son activé » après un toucher                                        |
| SPEC-032-03-SC01 à SC04       | logique client | `board.spec.ts`                                   | la raison envoyée ; « Choisissez une raison. » ; « Précisez la raison. » ; le texte sans espaces           |
| SPEC-032-03-SC05              | kit, Chrome    | `packages/ui/src/overlay/AdaptiveDialog.spec.tsx` | Échap ferme, rien n'est envoyé                                                                             |
| SPEC-032-04-SC01 à SC05       | logique client | `apps/restaurant/src/lib/pause.spec.ts`           | la demande `paused` / `active` ; l'équipe ; le rappel à 30 min et son report ; « Fermé » sans interrupteur |
| SPEC-032-04-SC06              | Chrome         | —                                                 | le message d'échec, l'état relu                                                                            |
| SPEC-032-05-SC04 à SC08, SC10 | logique client | `apps/restaurant/src/lib/menu.spec.ts`            | seulement le nom et le prix ; les messages ; le groupe envoyé ; les règles ; « − 500 FCFA », « même prix » |
| SPEC-032-05-SC01 à SC03, SC09 | Chrome         | —                                                 | la liste ; « Épuisé » ; le panneau à droite ou par le bas ; la photo tout de suite                         |
| SPEC-032-06-SC01 à SC07       | logique client | `apps/restaurant/src/lib/hours.spec.ts`           | les plages lues, ajoutées, copiées, contrôlées ; trois plages envoyées                                     |
| SPEC-032-06-SC08              | Chrome         | —                                                 | l'équipe lit                                                                                               |
| SPEC-032-07-SC01 à SC03       | logique client | `apps/restaurant/src/lib/wallet.spec.ts`          | « Aujourd'hui » 1, « Cette semaine » 3 ; deux pages lues, pas trois                                        |
| SPEC-032-07-SC04              | Chrome         | —                                                 | « Aucun solde pour le moment »                                                                             |
| SPEC-032-08-SC02              | logique client | `apps/restaurant/src/lib/console-emoji.spec.ts`   | aucun pictogramme émoji dans la console                                                                    |
| SPEC-032-08-SC03              | logique client | `packages/sdk/src/applications.spec.ts`           | les trois états, sans pictogramme                                                                          |
| SPEC-032-08-SC01, SC04, SC05  | Chrome         | —                                                 | cartes à 390 px ; jamais plus large que la fenêtre ; clavier et noms                                       |
| SPEC-032-08-SC06              | revue          | —                                                 | aucun fichier de `apps/api`, `apps/worker`, `packages/core`                                                |

Kit : `Tabs.spec.tsx` (nombres, clavier), `AppShell.spec.tsx` (l'interrupteur), `AdaptiveDialog.spec.tsx`.

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/restaurant test
pnpm --filter @djafat/ui test
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-032-console-restaurant/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (ou une preuve Chrome / revue notée)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
