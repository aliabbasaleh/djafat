---
feature: FEAT-028
specs: [SPEC-028-01@1, SPEC-028-02@1, SPEC-028-03@1]
---

# FEAT-028 — Brief d'exécution

<!--
"Métaprompt" de la feature, produit par le skill feature-brief. C'est un
ARTEFACT lu par Claude Code au moment d'implémenter — pas un mécanisme
d'appel de modèle. `specs` épingle la version exacte de chaque spec :
`pnpm check:specs` refuse un brief périmé.
-->

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-028-01.md` (v1), `SPEC-028-02.md` (v1), `SPEC-028-03.md` (v1)
- Clarifications : `clarifications.md` (FEAT-028-Q01 à Q06)
- Références visuelles : FEAT-028-VIS03 à VIS05 (faisant foi), VIS01 et VIS02 (état actuel)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md` ; README, « Règles
  non négociables » (montants du serveur en unités mineures, idempotence, règles du paiement inchangées)

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                          | Rôle actuel                                         | Changement prévu                                                                                        | Couche       |
| ---------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------ |
| `apps/web/src/lib/checkout.ts` (nouveau)                         | —                                                   | choix mémorisé, moyens d'une commande (espèces, opérateurs), suite après « Commander », temps qui reste | client-logic |
| `apps/web/src/app/panier/page.tsx`                               | panier du serveur, adresses à cocher, « Commander » | la page de commande : chargement, étapes (panier, mobile money, délai passé), passage à la commande     | presentation |
| `apps/web/src/app/panier/Checkout.tsx` et ses parties (nouveaux) | —                                                   | « Livrer à », « Paiement », « Récapitulatif », barre fixe, deux colonnes                                | presentation |
| `apps/web/src/app/panier/MobileMoneyStep.tsx` (nouveau)          | —                                                   | « Payez votre commande » : temps qui reste, opérateurs, instructions, « J'ai payé », autre moyen        | presentation |
| `apps/web/src/app/panier/PaymentTimeUp.tsx` (nouveau)            | —                                                   | « Le délai de paiement est passé », « Recommander »                                                     | presentation |
| `apps/web/src/components/site/AddressChip.tsx`                   | panneau « Livrer à » de la barre                    | s'ouvre sur `djafat:open-address-panel`, annonce `djafat:addresses-changed`                             | presentation |
| `apps/web/src/components/PaymentPicker.tsx`                      | paiement d'une commande « à payer »                 | icônes dessinées à la place des émojis                                                                  | presentation |
| `apps/web/src/app/globals.css`                                   | règles de base du site                              | l'espace gardé en bas quand la barre de commande existe (moins de 905 px)                               | presentation |
| `packages/tokens/src/icons.ts`                                   | jeu d'icônes Lucide du kit                          | `banknote`, `smartphone`                                                                                | presentation |

Abstractions réutilisées : `@djafat/sdk` (`orders.create`, `orders.get`, `payments.methodsForOrder`, `payments.create`,
`payments.claimTransfer`, `cart.quote`, `addresses.list`), `lib/offline-order.ts` (clé de la tentative, nouveaux essais,
panneau hors ligne), `lib/reorder.ts` (« Recommander »), `lib/cart-handover.ts` (message de `/panier`),
`lib/realtime.ts` (`useRoomRealtime`), le kit (`Alert`, `Button`, `Input`, `Icon`, `Container`, `Stack`). Aucun
appel d'API nouveau, aucune nouvelle dépendance entre modules.

Aucun fichier de `apps/api`, `apps/worker`, `packages/core` ni de migration (FEAT-028-AC10).

## Stratégie de test dérivée des specs

| Scénario                      | Niveau                   | Fichier de test                                          | Oracle (ce que la spec exige)                                                                |
| ----------------------------- | ------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| SPEC-028-01-SC01, SC02        | composant (jsdom)        | `apps/web/src/app/panier/Checkout.spec.tsx`              | restaurant, plats, « Livrer à », « Paiement » à deux choix, récapitulatif, « Commander »     |
| SPEC-028-01-SC03              | logique pure ; composant | `apps/web/src/lib/checkout.spec.ts`, `Checkout.spec.tsx` | le dernier moyen coché ; « Espèces à la livraison » la première fois                         |
| SPEC-028-01-SC04              | composant                | `Checkout.spec.tsx`                                      | « Changer » ouvre le panneau ; la section suit l'adresse choisie                             |
| SPEC-028-01-SC05              | composant                | `Checkout.spec.tsx`                                      | « Ajoutez une adresse de livraison », « Commander » désactivé                                |
| SPEC-028-01-SC06              | Chrome, prod             | `progress.md`                                            | largeur = fenêtre aux 7 tailles ; fin de page au-dessus de la barre ; clavier                |
| SPEC-028-02-SC01              | composant (faux API)     | `Checkout.spec.tsx`                                      | commande créée, payée en espèces, page de la commande ouverte                                |
| SPEC-028-02-SC02 à SC04, SC08 | composant (faux API)     | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`       | temps qui reste, opérateur coché, instructions du serveur, « J'ai payé » et ses trois issues |
| SPEC-028-02-SC05, SC06        | logique pure ; composant | `checkout.spec.ts`, `Checkout.spec.tsx`                  | espèces refusées → mobile money ; pas de mobile money → espèces                              |
| SPEC-028-02-SC07              | composant                | `MobileMoneyStep.spec.tsx`                               | « Le délai de paiement est passé », « Recommander » remet les plats                          |
| SPEC-028-03-SC01              | composant                | `apps/web/src/components/PaymentPicker.spec.tsx`         | icônes dessinées, aucun émoji                                                                |
| SPEC-028-03-SC02              | revue                    | `review.md`                                              | aucun fichier backend                                                                        |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/web exec vitest run src/lib/checkout.spec.ts src/app/panier
pnpm verify
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
