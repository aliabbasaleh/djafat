---
feature: FEAT-048
# prettier-ignore
specs: [SPEC-048-01@1, SPEC-048-02@1, SPEC-048-03@1, SPEC-048-04@1, SPEC-048-05@1, SPEC-048-06@1, SPEC-048-07@1]
---

# FEAT-048 — Brief d'exécution

## Sources

- Feature : `feature.md` (une série de quatre questions le 2026-12-27 ; les réponses valent confirmation)
- Specs : `specs/SPEC-048-01.md` à `SPEC-048-07.md`
- Décisions : `clarifications.md` — Q01 à Q04 tranchées par l'utilisateur ; Q05 à Q14 hypothèses de l'agent, à confirmer
  par l'utilisateur ; aucune ouverte
- Références visuelles : `assets/actuel-*.png` (`main` 8359f7b, 0.54.1), pas de maquette
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables », `docs/pipeline/architecture-policy.md` (`lib/` ne
  dépend jamais de `app/` ni de `components/` ; `packages/sdk` sans React ; `packages/ui` sans appel réseau)
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`, ni `infra/`.
  Routes existantes : `POST /auth/register`, `/auth/register/verify`, `/auth/register/resend`, `POST /me/roles/restaurant`,
  `/auth/logout`, `GET /health`

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                            | Existant à réutiliser                                     | Changement                                                                  | Couche       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------- | ------------ |
| `packages/sdk/src/held-session.ts`, `become-role.ts`                               | la session en mémoire et « Devenir livreur » du livreur   | déplacés du livreur vers le SDK, pour les deux portails                     | client HTTP  |
| `packages/sdk/src/account-form.ts`, `app-links.ts`, `team-login.ts`                | champs et contrôles des formulaires                       | les aides du choix du type retirées (Q13)                                   | client HTTP  |
| `packages/ui/src/data/DataTable.tsx`                                               | le tableau de la console admin                            | déplacé dans le kit ; les deux copies supprimées                            | présentation |
| `apps/restaurant/src/lib/signup.ts`, `live.ts`                                     | `account-form`, `connectivity` du SDK                     | la logique de l'inscription ; « Hors ligne » sous la bannière               | logique      |
| `apps/restaurant/src/app/signup/`, `components/{BecomeRestaurant,OfflineBanner,…}` | `AuthScreen`, `SuccessCheck`, l'écran du livreur, l'admin | les écrans                                                                  | présentation |
| `apps/web/src/components/account/*`, `app/{compte,profil}`                         | —                                                         | le formulaire du restaurant et la carte « Restaurant » retirés              | présentation |
| `apps/mobile/components/account/RegisterForm.tsx`, `lib/account.ts`                | —                                                         | le choix du type retiré                                                     | présentation |
| `scripts/e2e/browser/restaurant-{signup,pages}.spec.mjs`, `support.mjs`            | `overflowing`, `measureInPlace`                           | deux fichiers nouveaux ; la session du responsable partagée (`ownerSignIn`) | banc         |

## Plan de tests (dérivé des specs)

- Unité : `become-role.spec.ts`, `held-session.spec.ts`, `account-form.spec.ts` (SDK) ; `DataTable.spec.tsx` (kit) ;
  `signup.spec.ts`, `api.spec.ts`, `live.spec.ts`, `signin-invariants.spec.ts` (console) ; les tests du compte du site ;
  `account.spec.ts` (Expo) ; `become.spec.ts` du livreur inchangé.
- Banc : `restaurant-signup.spec.mjs`, `restaurant-pages.spec.mjs` ; `admin-pages`, `courier-signup`, `site-pages`.

## Vérification

`pnpm verify:fast` après chaque étape ; `node scripts/pipeline/verify.mjs --full --report …/verification.md` à la fin
(base et Redis jetables, fournisseurs simulés, jamais le `.env`) ; les captures ouvertes une à une ; les pages mesurées
aussi avec une police plus large (Linux).

## Critères de fin

Les huit critères FEAT-048-AC01 à AC08 prouvés ; aucune baseline changée ; F-87, R-24, R-25 cochées ; version 0.55.0.
