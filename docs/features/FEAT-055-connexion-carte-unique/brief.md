---
feature: FEAT-055
specs: [SPEC-055-01@1, SPEC-055-02@1]
---

# FEAT-055 — Brief d'exécution

## Sources

- `feature.md`, `clarifications.md` (Q01 à Q08) ; FEAT-029 (la connexion), FEAT-046 à FEAT-048 (l'inscription de chaque portail).
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables », `docs/pipeline/architecture-policy.md`.
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`, ni `infra/`.

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                            | Rôle                                                                   | Utilisé par    |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------- |
| `packages/ui/src/auth/AuthScreen.tsx`, `Auth.module.css`                                           | la page, la route, la carte, le choix                                  | site, consoles |
| `packages/ui/src/auth/{AuthPair,ChannelRow,StepIn}.tsx`                                            | deux champs côte à côte, les façons de recevoir un code, une étape     | site, consoles |
| `packages/ui/src/form/PasswordInput.tsx`                                                           | « Mot de passe oublié ? » sur la ligne du nom ; les deux mots de passe | site, consoles |
| `apps/web/src/lib/{auth-page,pre-paint}.ts`, `globals.css`                                         | la carte seule, dès le premier affichage                               | site           |
| `apps/courier/components/{AuthFrame,PasswordBox,ChannelIcon,AuthNotice}.tsx`, `lib/auth-layout.ts` | la même carte, en React Native                                         | livreur        |

## Stratégie de test dérivée des specs

| Scénario                     | Niveau                       | Fichier de test                                                                                                       |
| ---------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| SPEC-055-01-SC01             | composant, unité, navigateur | `AuthScreen.spec.tsx`, `brand-invariants.spec.ts` (trois applications), `auth-layout.spec.ts`, `courier-app.spec.mjs` |
| SPEC-055-01-SC02             | composant, navigateur        | `AuthScreen.spec.tsx`, `admin-signup.spec.mjs`, `restaurant-signup.spec.mjs`, `courier-signup.spec.mjs`               |
| SPEC-055-01-SC03, SC04, SC06 | composant                    | `AuthScreen.spec.tsx`                                                                                                 |
| SPEC-055-01-SC05             | composant                    | `PasswordInput.spec.tsx`                                                                                              |
| SPEC-055-01-SC07             | navigateur                   | `auth-card.spec.mjs`                                                                                                  |
| SPEC-055-02-SC01 à SC03      | composant, navigateur        | `Compte.spec.tsx`, `pre-paint.spec.ts`, `site-pages.spec.mjs`                                                         |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm test:e2e
```

## Critères de fin

- [x] Chaque scénario lié à un test qui cite son ID, et vert
- [x] `pnpm verify:fast` : aucun nouvel échec
- [x] Les huit pages regardées dans le navigateur, aux trois tailles
- [x] `progress.md`, `review.md`, `pr.md`
