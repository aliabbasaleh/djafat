---
feature: FEAT-027
specs: [SPEC-027-01@2, SPEC-027-02@2, SPEC-027-03@1, SPEC-027-04@4, SPEC-027-05@1]
---

# FEAT-027 — Brief d'exécution

## Sources

- Feature : `feature.md` (confirmée le 2026-12-05) — Specs : `specs/SPEC-027-01.md` à `SPEC-027-05.md` (v1 ; SPEC-027-02 et 04 en v2 ; SPEC-027-01 en v2 le 2026-12-20, « Livrer chez vous » sans adresse)
- Références visuelles : FEAT-027-VIS03 à VIS05 (`assets/navigation-site-attendu-*.png`), faisant foi
- Décisions et hypothèses : `clarifications.md` (FEAT-027-Q01 à Q14)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md` ; FEAT-025 (logo de
  `djafat/` tel quel, couleurs, contrastes, `findKitOverrides`) ; FEAT-026 (même façon de faire) ; consigne :
  interfaces seulement

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                        | Rôle actuel                                  | Changement prévu                                                                              | Couche       |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------ |
| `packages/sdk/src/notifications.ts` (nouveau), `index.ts`                                      | —                                            | `list`, `unreadCount`, `markRead` pour les routes existantes ; branché dans `createApiClient` | client (SDK) |
| `packages/ui/src/navigation/MobileNav.tsx`                                                     | barre du bas du site                         | option `activePaths` : d'autres adresses allument un onglet                                   | presentation |
| `packages/ui/src/overlay/useOverlay.ts`, `index.ts`                                            | focus piégé des panneaux du kit              | exporté, pour la fenêtre de recherche du site                                                 | presentation |
| `apps/web/src/app/layout.tsx`                                                                  | `Header` et `MobileNav` à cinq entrées       | la barre du site, les quatre onglets, « Voir le panier » (Q17)                                | composition  |
| `apps/web/src/components/site/SiteHeader.tsx` (nouveau) et ses parties                         | —                                            | barre du site : « Livrer à », recherche, cloche, panier, menu du compte, selon la largeur     | presentation |
| `apps/web/src/components/CartIndicator.tsx`                                                    | « Compte » ou « Panier (n) » et le prénom    | le panier compté, visiteur compris                                                            | presentation |
| `apps/web/src/components/SearchForm.tsx`                                                       | formulaire `GET` de recherche                | les mêmes suggestions                                                                         | presentation |
| `apps/web/src/lib/site-search.ts`, `catalog-index.ts` (nouveaux)                               | —                                            | comparaison sans accents, suggestions, union des résultats ; lecture du catalogue             | client-logic |
| `apps/web/src/lib/site-notifications.ts` (nouveau)                                             | —                                            | textes français des notifications, heures                                                     | client-logic |
| `apps/web/src/lib/guest-cart.ts`, `cart-handover.ts` (nouveaux)                                | —                                            | panier du navigateur ; passage au compte                                                      | client-logic |
| `apps/web/src/lib/my-orders.ts`, `reorder.ts` (nouveaux)                                       | —                                            | commandes en cours ou passées, libellés ; « Recommander »                                     | client-logic |
| `apps/web/src/components/ProductOptionsForm.tsx`                                               | ajout au panier du serveur, sinon `/compte`  | l'ajout d'un visiteur au panier du navigateur                                                 | presentation |
| `apps/web/src/app/panier/page.tsx`, `GuestCartView.tsx` (nouveau, à côté)                      | panier du serveur, sinon `/compte`           | le panier d'un visiteur ; le passage au compte avant la lecture                               | presentation |
| `apps/web/src/app/commandes/page.tsx` (nouveau)                                                | —                                            | « Mes commandes »                                                                             | presentation |
| `apps/web/src/app/compte/page.tsx`                                                             | connexion, inscription ; renvoie un connecté | la page Compte d'un client connecté                                                           | presentation |
| `apps/web/src/app/restaurants/page.tsx`                                                        | résultats de l'API                           | union avec les restaurants dont le nom contient le texte                                      | composition  |
| `apps/web/src/app/restaurants/[slug]/page.tsx`, `.module.css`, `products/[productId]/page.tsx` | page d'un restaurant, d'un plat              | le restaurant passé au formulaire ; le logo carré (`FE-13`)                                   | presentation |

Aucun fichier de `apps/api`, `apps/worker`, `packages/core` ni de migration (FEAT-027-AC12).

## Stratégie de test dérivée des specs

| Scénario                            | Niveau                        | Fichier de test                                          | Oracle (ce que la spec exige)                                                        |
| ----------------------------------- | ----------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| SPEC-027-01-SC01 à SC05, SC08       | composant (jsdom)             | `apps/web/src/components/site/SiteHeader.spec.tsx`       | éléments de la barre ; visiteur sans cloche ; onglet actif ; « Livrer à » ; panneaux |
| SPEC-027-01-SC06, SC07              | composant                     | `apps/web/src/app/compte/CompteHub.spec.tsx`             | nom, numéro, liens, Déconnexion ; `redirect` gardé                                   |
| SPEC-027-01-SC09                    | Chrome, constructions de prod | `progress.md`                                            | largeur = fenêtre aux 7 tailles ; fin de page visible                                |
| SPEC-027-02-SC01, SC02, SC04 à SC06 | logique pure                  | `apps/web/src/lib/site-search.spec.ts`                   | « piz », « fat », « FATIME » ; 2 caractères ; union ; rien trouvé                    |
| SPEC-027-02-SC03                    | composant                     | `apps/web/src/components/site/SiteSearch.spec.tsx`       | une suggestion ouvre sa page                                                         |
| SPEC-027-03-SC01 à SC04             | composant (faux client)       | `apps/web/src/components/site/NotificationBell.spec.tsx` | nombre ; textes ; « lue » et ouverture ; pas de cloche ni d'appel pour un visiteur   |
| SPEC-027-03-SC05                    | logique pure                  | `apps/web/src/lib/site-notifications.spec.ts`            | les cinq textes, l'inconnu, les heures                                               |
| SPEC-027-03 R5                      | SDK                           | `packages/sdk/src/notifications.spec.ts`                 | routes et paramètres                                                                 |
| SPEC-027-04-SC01 à SC03             | logique pure                  | `apps/web/src/lib/guest-cart.spec.ts`                    | ajout, autre restaurant, même plat                                                   |
| SPEC-027-04-SC04, SC05              | logique (faux client)         | `apps/web/src/lib/cart-handover.spec.ts`                 | remplacement, message, plats plus proposés, un seul passage                          |
| SPEC-027-04-SC06                    | composant                     | `apps/web/src/components/site/CartBar.spec.tsx`          | nombre, total, lien ; absente si vide                                                |
| SPEC-027-05-SC01                    | logique pure                  | `apps/web/src/lib/my-orders.spec.ts`                     | en cours / passées, libellés                                                         |
| SPEC-027-05-SC02 à SC04             | logique (faux client)         | `apps/web/src/lib/reorder.spec.ts`                       | plats et options ajoutés ; plats plus proposés ; question si panier rempli           |
| SPEC-027-05-SC05                    | composant                     | `apps/web/src/app/commandes/MyOrders.spec.tsx`           | visiteur : message et lien                                                           |
| SPEC-027-05-SC06, SC07              | Chrome ; revue                | `progress.md`, `review.md`                               | logo carré ; aucun fichier backend                                                   |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/web test && pnpm --filter @djafat/sdk test && pnpm --filter @djafat/ui test
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-027-navigation-site/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (ou preuve manuelle consignée)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
