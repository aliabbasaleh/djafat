---
feature: FEAT-026
specs: [SPEC-026-01@1, SPEC-026-02@3, SPEC-026-03@2, SPEC-026-04@3]
---

# FEAT-026 — Brief d'exécution

## Sources

- Feature : `feature.md` (confirmée le 2026-12-05) — Specs : `specs/SPEC-026-01.md` à `SPEC-026-04.md` (01 en v1, 02 en v3 — DOC-05, FEAT-034 —, 03 en v2 — les pages ajoutées —, 04 en v3 — FEAT-033 : l'offre en plein écran, le total du jour)
- Références visuelles : FEAT-026-VIS03 à VIS06 (`assets/navigation-attendu-*.png`), faisant foi
- Décisions et hypothèses : `clarifications.md` (FEAT-026-Q01 à Q16)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md` ; FEAT-025 (logo et
  icône de `djafat/` tels quels, couleurs, contraste vérifié, `findKitOverrides`) ; consigne : interfaces seulement

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                     | Rôle actuel                                         | Changement prévu                                                                                    | Couche          |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------- |
| `packages/tokens/src/icons.ts` (nouveau), `package.json`                                    | —                                                   | les dessins Lucide (ceux de FEAT-025 et les nouveaux), entrée `@djafat/tokens/icons`                | domain (jetons) |
| `packages/ui/src/icons/icon-nodes.ts`                                                       | dessins Lucide de FEAT-025                          | réexporte `@djafat/tokens/icons` ; son test compare toujours chaque dessin à `lucide`               | presentation    |
| `packages/ui/src/overlay/Drawer.tsx`, `Overlay.module.css`                                  | panneau gauche ou droit, focus piégé (`useOverlay`) | côté `bottom` (panneau qui monte du bas)                                                            | presentation    |
| `packages/ui/src/navigation/AppShell.tsx` (nouveau), `.module.css`                          | —                                                   | structure des consoles : barre du haut, onglets, colonne étroite, menu latéral, panneaux            | presentation    |
| `packages/ui/src/navigation/shell-nav.ts` (nouveau)                                         | —                                                   | logique pure : entrée active, texte du compteur, partage onglets / « Plus »                         | client-logic    |
| `packages/ui/src/index.ts`                                                                  | exports du kit                                      | `AppShell` et ses types                                                                             | presentation    |
| `apps/restaurant/src/app/restaurant/layout.tsx`                                             | porte d'accès et `Header`                           | `AppShell` (onglets, forme `rail`), contexte, compteur                                              | composition     |
| `apps/restaurant/src/lib/restaurant-nav.ts` (nouveau)                                       | —                                                   | entrées, libellés d'état, lecture du nombre de commandes nouvelles                                  | client-logic    |
| `apps/restaurant/src/lib/restaurant-shell.ts` (nouveau), `restaurant/profile/page.tsx`      | page Profil : nom, état, « Fermer maintenant »      | signal « relire le nom et l'état » ; Profil l'appelle après un changement (FEAT-026-Q13)            | client-logic    |
| `apps/admin/src/app/admin/layout.tsx`                                                       | porte d'accès, filtre par rôle, `Header`            | `AppShell` (sans onglets, forme `sidebar`), groupes, compteurs                                      | composition     |
| `apps/admin/src/lib/admin-nav.ts`                                                           | `isAllowedPath`                                     | groupes par métier filtrés par rôle, lecture des compteurs                                          | client-logic    |
| `apps/*/src/components/ui-client.tsx`                                                       | frontière `'use client'` du kit                     | ajoute `AppShell`                                                                                   | presentation    |
| `apps/courier/app/(app)/(tabs)/_layout.tsx` (nouveau)                                       | —                                                   | onglets (`Tabs` d'expo-router, barre dessinée par nous) et barre d'une course                       | presentation    |
| `apps/courier/app/(app)/home.tsx`, `earnings.tsx`                                           | accueil, gains                                      | déplacés dans `(tabs)` ; accueil sans déconnexion ni liens du bas ; gains sans la liste des courses | presentation    |
| `apps/courier/components/CourierTabBar.tsx` (nouveau), `Screen.tsx`                         | (enveloppe des écrans)                              | barre d'onglets et barre d'une course ; option `tabbed` de `Screen`                                 | presentation    |
| `apps/courier/app/(app)/(tabs)/trips.tsx`, `profile.tsx` (nouveaux)                         | —                                                   | Courses, Profil                                                                                     | presentation    |
| `apps/courier/lib/courier-live.tsx` (nouveau)                                               | (chargement dans `home.tsx`)                        | données partagées : profil, offre, livraison en cours, temps réel                                   | client-logic    |
| `apps/courier/lib/tabs.ts` (nouveau)                                                        | (regroupement par jour dans `earnings.tsx`)         | logique pure : barre à montrer, courses par jour                                                    | client-logic    |
| `apps/courier/components/Icon.tsx` (nouveau), `package.json`                                | —                                                   | icônes `@djafat/tokens/icons` avec `react-native-svg` 15.11.2                                       | presentation    |
| `apps/courier/app/_layout.tsx`, `index.tsx`, `delivery.tsx`, `papers.tsx`, `onboarding.tsx` | adresses `/(app)/…`                                 | colonne centrée sur le web ; nouvelles adresses des onglets                                         | presentation    |

Les tests FEAT-025 `apps/{admin,restaurant}/src/lib/brand-invariants.spec.ts` lisent le lien du logo de l'en-tête :
il s'appelle `homeHref` dans `AppShell` (même lien, même exigence SPEC-025-02-SC02).

Aucun fichier de `apps/api`, `apps/worker`, `packages/core`, `packages/sdk` ni de migration (FEAT-026-AC12).

## Stratégie de test dérivée des specs

| Scénario                                  | Niveau                        | Fichier de test                                  | Oracle (ce que la spec exige)                                                                       |
| ----------------------------------------- | ----------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| SPEC-026-01-SC01 à SC03                   | composant (jsdom)             | `packages/ui/src/navigation/AppShell.spec.tsx`   | onglets + « Plus » ; panneau « Plus » avec les autres entrées et « Déconnexion » ; bouton Menu      |
| SPEC-026-01-SC04                          | composant                     | `AppShell.spec.tsx`                              | Échap / bouton / choix ferment ; le focus revient au bouton                                         |
| SPEC-026-01-SC05, SC06                    | composant                     | `AppShell.spec.tsx`                              | forme `rail` : noms courts et « Quitter » ; menu latéral : groupes, personne, déconnexion           |
| SPEC-026-01-SC07, SC08                    | logique pure + composant      | `shell-nav.spec.ts`, `AppShell.spec.tsx`         | détail allume sa liste, accueil exact ; 0 caché, « 3 » lu avec sa phrase, « 99+ »                   |
| SPEC-026-01-SC09                          | composant                     | `AppShell.spec.tsx`                              | premier lien « Aller au contenu » vers `#contenu`                                                   |
| SPEC-026-01-SC10                          | Chrome, constructions de prod | `progress.md`                                    | largeur du document = fenêtre aux 7 tailles ; 2 gestes ; fin de page visible                        |
| SPEC-026-02-SC01                          | logique pure                  | `apps/restaurant/src/lib/restaurant-nav.spec.ts` | ordre des entrées et des onglets                                                                    |
| SPEC-026-02-SC02                          | revue                         | —                                                | (v3) remplacé par l'interrupteur de pause, SPEC-032-04 R1 (`pause.spec.ts`)                         |
| SPEC-026-02-SC03, SC05                    | logique (faux client)         | `restaurant-nav.spec.ts`                         | (v3) le compteur et sa phrase ; pas de compteur avant la première lecture                           |
| SPEC-026-02-SC04                          | Chrome, environnement privé   | `progress.md`                                    | une commande passée pendant la page Menu fait monter le compteur                                    |
| SPEC-026-02-SC06                          | revue                         | `review.md`                                      | aucun fichier backend dans le diff                                                                  |
| SPEC-026-03-SC01 à SC04                   | logique pure                  | `apps/admin/src/lib/admin-nav.spec.ts`           | groupes et ordre ; support, finance ; première page ; `isAllowedPath`                               |
| SPEC-026-03-SC05 à SC07                   | logique (faux client)         | `admin-nav.spec.ts`                              | 3 / 1 / 1 et phrases ; seules les lectures permises ; une erreur n'efface que son nombre            |
| SPEC-026-03-SC08                          | Chrome                        | `progress.md`                                    | largeur = fenêtre à 1024 et 1366 px                                                                 |
| SPEC-026-04-SC02                          | logique pure                  | `apps/courier/lib/tabs.spec.ts`                  | « Aujourd'hui », « 4 courses · 6 000 FCFA », « Hier », « 2 courses · 3 000 FCFA », lignes complètes |
| SPEC-026-04-SC06, SC07                    | logique pure                  | `tabs.spec.ts`                                   | pas de barre pour une offre ; livraison → « Reprendre » ; jamais sur Accueil                        |
| SPEC-026-04-SC05                          | Chrome, `build:web`           | `progress.md` de FEAT-033                        | l'offre couvre Gains, ni barre ni repère                                                            |
| SPEC-026-04-SC01, SC03, SC04, SC08 à SC10 | Chrome, `build:web`           | `progress.md`                                    | onglets, Gains sans courses, Profil, écrans sans onglets, colonne de 480 px, 2 gestes               |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/ui test
pnpm --filter @djafat/admin test && pnpm --filter @djafat/restaurant test && pnpm --filter @djafat/courier test
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-026-navigation-consoles/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (ou preuve manuelle consignée)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
