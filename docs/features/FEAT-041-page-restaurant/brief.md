---
feature: FEAT-041
specs: [SPEC-041-01@1, SPEC-041-02@1, SPEC-041-03@1, SPEC-041-04@1]
---

# FEAT-041 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-041-01.md` à `SPEC-041-04.md` (v1, clarifiées)
- Décisions : `clarifications.md` (Q01 à Q22 tranchées par l'utilisateur, Q12 à Q20 et Q23 à Q30 hypothèses)
- Références visuelles : FEAT-041-VIS01 à VIS07 (état d'avant), pas de maquette (« Build directly »)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md` (`lib/` ne dépend jamais de `app/` ni de
  `components/` ; le kit sans appel réseau), `docs/pipeline/quality-rules.md`

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                                                                   | Rôle actuel                                          | Changement prévu                                                                                                                                        | Couche       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `apps/web/src/lib/site-cart-store.ts` (nouveau)                                                                                                           | —                                                    | l'état du panier de la page : lecture (partagée), lignes normalisées (visiteur ou serveur), ajout, quantité, retrait, vider, annuler, `storage`, retour | client-logic |
| `apps/web/src/lib/menu-view.ts` (nouveau)                                                                                                                 | —                                                    | catégories non vides, filtre de la recherche (accents, majuscules, 80 caractères), mots du bandeau « fermé »                                            | client-logic |
| `apps/web/src/lib/minimum.ts` (nouveau)                                                                                                                   | —                                                    | ce qui manque pour le minimum, part atteinte, `minOrder` 0                                                                                              | client-logic |
| `apps/web/src/lib/catalog-index.ts`                                                                                                                       | noms et slugs des restaurants publics                | + `minOrderById`                                                                                                                                        | client-logic |
| `apps/web/src/lib/guest-cart.ts`                                                                                                                          | panier du visiteur                                   | réutilisé tel quel (`addToGuestCart`, `setGuestQuantity`, `removeGuestItem`, `writeGuestCart`, `lineKey`)                                               | client-logic |
| `apps/web/src/components/site/useSiteCart.ts` (nouveau), `useCartSummary.ts`                                                                              | `useCartSummary` relit sur les événements de la page | `useSiteCart` (`useSyncExternalStore`) ; `useCartSummary` en devient un lecteur                                                                         | presentation |
| `apps/web/src/components/menu/*` (nouveaux : `MenuNav`, `MenuSearch`, `RestaurantMenu`, `DishAddButton`, …)                                               | —                                                    | onglets collés, recherche, menu en une ou deux colonnes, « + » et compteur, bandeau fermé                                                               | presentation |
| `apps/web/src/components/cart/*` (nouveaux : `CartLines`, `CartColumn`, `MiniCart`, `ConfirmRemove`, `MinimumBar`, `AddedToast`, `OtherRestaurantDialog`) | —                                                    | lignes avec « − N + », confirmations, minimum, colonne, mini-panier, message, fenêtre d'un autre restaurant                                             | presentation |
| `apps/web/src/app/restaurants/[slug]/page.tsx`, `page.module.css`, `layout.tsx` (nouveau), `@panel/…` (nouveau)                                           | page serveur du restaurant                           | en-tête (16:9 / bandeau, icônes), menu client, colonne ≥ 1240 px ; route interceptée `@panel/(.)products/[productId]` et `@panel/default.tsx`           | presentation |
| `apps/web/src/app/restaurants/[slug]/products/[productId]/page.tsx`                                                                                       | page du plat                                         | icône au lieu de 🍲 ; « Ajouter » reste sur place                                                                                                       | presentation |
| `apps/web/src/components/ProductOptionsForm.tsx`                                                                                                          | options, quantité, ajout, `router.push('/panier')`   | ajoute par le magasin, reste sur place, signale l'ajout (message), fenêtre d'un autre restaurant ; `onAdded` pour fermer le panneau                     | presentation |
| `apps/web/src/app/panier/page.tsx`, `GuestCartView.tsx`                                                                                                   | panier client et visiteur                            | « Retirer », « − » à 1 et « Vider » avec confirmation ; barre du minimum et « Commander » grisé « Il manque … »                                         | presentation |
| `apps/web/src/components/CartIndicator.tsx`, `components/site/CartBar.tsx`                                                                                | lien du panier, barre « Voir le panier »             | ≥ 905 px : bouton qui ouvre `MiniCart` (`Popover`) ; lecteurs de `useSiteCart`                                                                          | presentation |
| `apps/web/src/app/layout.tsx`                                                                                                                             | mise en page du site                                 | `ToastProvider` du kit autour du site                                                                                                                   | presentation |
| `packages/ui/src/feedback/Toast.tsx`, `Feedback.module.css`                                                                                               | message passager sans action                         | action facultative (`{ label, onAction }`), maintien au survol/focus                                                                                    | presentation |
| `packages/ui/src/catalog/ProductCard.tsx`, `Catalog.module.css`                                                                                           | carte de plat (lien)                                 | `action?: ReactNode` rendu à côté du lien, sur le coin de la vignette                                                                                   | presentation |
| `scripts/e2e/browser/order-journey.spec.mjs` (+ nouveau `restaurant-page.spec.mjs`)                                                                       | parcours de commande                                 | ajout depuis le menu ; tailles d'essai, onglets collés, panneau, colonne, mini-panier                                                                   | tests        |

## Stratégie de test dérivée des specs

| Scénario                                             | Niveau                        | Fichier de test                                                                      | Oracle (ce que la spec exige)                                                                |
| ---------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| SPEC-041-01-SC03, SC04, SC05, SC07, SC08             | unitaire (vitest)             | `apps/web/src/lib/menu-view.spec.ts`                                                 | catégories non vides ; filtre sans accents/majuscules ; « Aucun plat » ; mots du bandeau     |
| SPEC-041-01-SC01, SC02, SC06                         | composant (Testing Library)   | `apps/web/src/components/menu/RestaurantMenu.spec.tsx`                               | `aria-current` de l'onglet de la section lue (faux `IntersectionObserver`), focus, fermeture |
| SPEC-041-01-SC01, SPEC-041-01-SC09                   | navigateur (Playwright, banc) | `scripts/e2e/browser/restaurant-page.spec.mjs` ; captures `exec-*` (manuel)          | rangée collée et onglet qui suit ; mise en page aux 7 tailles                                |
| SPEC-041-02-SC01, SC02, SC08, SC09, SC10, SC11, SC12 | unitaire                      | `apps/web/src/lib/site-cart-store.spec.ts`                                           | quantités, annulation exacte, conflit, remplacement sans « Annuler », échec sans changement  |
| SPEC-041-02-SC01, SC03, SC04, SC07                   | composant                     | `apps/web/src/components/menu/DishAddButton.spec.tsx`, `ProductOptionsForm.spec.tsx` | « + » → compteur, avec options → ouvre, indisponible → aucun bouton, reste sur place         |
| SPEC-041-02-SC05, SC06, SC07                         | navigateur                    | `restaurant-page.spec.mjs`                                                           | panneau à l'adresse du plat, retour ferme à la même position, adresse directe = page         |
| SPEC-041-03-SC05, SC06, SC07                         | unitaire                      | `apps/web/src/lib/minimum.spec.ts`                                                   | « Plus que 500 FCFA », « Il manque 500 FCFA », rien au minimum, rien à 0                     |
| SPEC-041-03-SC08, SC09                               | unitaire                      | `site-cart-store.spec.ts`                                                            | `storage` relit le panier du visiteur ; `visibilitychange` relit celui du client             |
| SPEC-041-03-SC01 à SC04                              | composant                     | `apps/web/src/app/panier/Checkout.spec.tsx`, `GuestCartView.spec.tsx`                | fenêtres « Retirer ce plat ? » / « Vider le panier ? », « Garder » ne change rien            |
| SPEC-041-03-SC10, SC12                               | composant                     | `apps/web/src/components/cart/MiniCart.spec.tsx`, `CartColumn.spec.tsx`              | ouverture au clic, Échap, lien sous 905 px ; colonne qui nomme le restaurant du panier       |
| SPEC-041-03-SC10, SC11                               | navigateur                    | `restaurant-page.spec.mjs`                                                           | colonne collée à 1366 px, absente à 1024 px ; mini-panier au clic                            |
| SPEC-041-04-SC01                                     | unitaire                      | `apps/web/src/lib/site-emoji.spec.ts`                                                | aucun émoji hors commentaires dans les fichiers de ces pages                                 |
| SPEC-041-04-SC02, SC04                               | navigateur                    | `restaurant-page.spec.mjs`, `order-journey.spec.mjs`                                 | largeur du document ≤ fenêtre aux 7 tailles ; parcours jusqu'à « Livrée »                    |
| SPEC-041-04-SC03                                     | manuel                        | `measure.mjs`, chiffres dans `progress.md`                                           | accessibilité 100, décalage < 0,1                                                            |

## Commandes de vérification

```bash
export PATH="$PWD/.cache/node/node-v22.23.4-darwin-arm64/bin:$PATH"   # Node 22 (la machine a Node 26)
pnpm --filter @djafat/web test:unit
pnpm --filter @djafat/ui test:unit
pnpm verify:fast
/private/tmp/claude-501/s/382691846738/scratchpad/env041/e2e.sh          # pnpm test:e2e, environnement de la CI
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-041-page-restaurant/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (SC09 et SPEC-041-04-SC03 : preuve manuelle)
- [ ] `pnpm verify` : aucun nouvel échec ; `pnpm test:e2e` vert
- [ ] Captures de la réalisation aux 7 tailles (`assets/exec-*.png`), comparées à VIS01 à VIS07
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé ; version 0.48.0 et ligne du journal de `docs/ROADMAP.md` au moment de
      l'envoi ; R-01 à R-09 et R-12 cochés dans `docs/REFONTE-CE-QUI-RESTE.md` une fois fusionné et vérifié
