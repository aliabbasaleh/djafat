---
feature: FEAT-029
specs: [SPEC-029-01@2, SPEC-029-02@2, SPEC-029-03@2, SPEC-029-04@2]
---

# FEAT-029 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-029-01.md` à `SPEC-029-04.md` (v1) — Clarifications : Q01 à Q08.
- Références visuelles : FEAT-029-VIS05 à VIS08 (attendu, faisant foi) ; VIS01 à VIS04 (actuel).
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md` (`ui-kit-no-io` : le kit n'importe ni `sdk`, ni
  `config`, ni `core`), interfaces seulement (aucun fichier de `apps/api`, `apps/worker`, `packages/core`).

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                                                                                     | Rôle actuel                                     | Changement prévu                                                                                                                                                                                 | Couche                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `djafat/connexion.jpg`, `djafat/LISEZMOI.md`                                                                                                                                | — (le dossier a le logo et l'icône)             | La photo choisie (2 000 px), sa source et sa licence                                                                                                                                             | ressource                    |
| `packages/tokens/src/icons.ts`                                                                                                                                              | Les icônes Lucide copiées                       | + `eye`, `eye-off`, `circle`, `arrow-big-up`, `mail`, `message-circle`, `settings`, `upload`, `pencil`, `key-round`, `building`                                                                  | présentation (jetons)        |
| `packages/sdk/src/form-checks.ts` (nouveau)                                                                                                                                 | —                                               | La règle du moment des erreurs (frappe, sortie, envoi, serveur), `problemsTitle`                                                                                                                 | logique cliente              |
| `packages/sdk/src/account-form.ts`                                                                                                                                          | Validateurs, messages, `ACCOUNT_TYPES` (émojis) | + `passwordChecklist`, `groupPhoneInput`, `codeFromInput`, `whatsappHelpHref`, `SIGNUP_STEP_FIELDS`, `loginEmailError` ; `ACCOUNT_TYPES` inchangé (émojis gardés pour l'application client Expo) | logique cliente              |
| `packages/ui/src/form/Input.tsx`                                                                                                                                            | Champ du kit, message rouge                     | Icône `circle-alert` devant le message ; place à droite du champ (`trailing`)                                                                                                                    | présentation                 |
| `packages/ui/src/form/CodeInput.tsx`, `PasswordInput.tsx`, `ErrorSummary.tsx` (nouveaux)                                                                                    | —                                               | Six cases sur un champ ; mot de passe avec œil, majuscules, règles ; encadré des problèmes                                                                                                       | présentation                 |
| `packages/ui/src/auth/AuthScreen.tsx`, `HelpLine.tsx`, `StepIn.tsx`, `SuccessCheck.tsx` (nouveaux)                                                                          | —                                               | Deux panneaux dès 905 px ; ligne d'aide ; transition 0,2 s (réduite si demandé) ; coche « Compte créé »                                                                                          | présentation                 |
| `apps/web/src/app/compte/page.tsx`, `components/brand.ts`, `components/ui-client.ts`                                                                                        | « Mon compte » en colonne                       | `AuthScreen` (variante intégrée) avec la photo ; exports du kit                                                                                                                                  | présentation                 |
| `apps/web/src/components/account/LoginPanel.tsx`, `RegisterPanel.tsx`, `CodeStep.tsx`, `PasswordField.tsx`, `AccountTypeChoice.tsx`, `SignupDone.tsx`, `account.module.css` | Connexion, inscription, code                    | Règle des erreurs (`form-checks`), encadré, six cases, règles du mot de passe, numéro groupé, étapes 2 et 3, transitions, coche, ligne d'aide, icônes                                            | présentation                 |
| `apps/admin/src/app/login/page.tsx`, `apps/restaurant/src/app/login/page.tsx` (+ `brand.ts`, `ui-client`, CSS)                                                              | Carte centrée                                   | `AuthScreen` pleine page, six cases, `PasswordInput`, règle des erreurs, numéro groupé ; ligne d'aide sur le restaurant                                                                          | présentation                 |
| `apps/admin/src/components/StepUp.tsx`                                                                                                                                      | Un champ de 6 chiffres                          | `CodeInput`, confirmation au sixième chiffre                                                                                                                                                     | présentation                 |
| `apps/courier/app/(auth)/login.tsx`, `components/CodeBoxes.tsx`, `components/HelpLine.tsx`, `components/StepIn.tsx` (nouveaux)                                              | Écran React Native                              | Photo sur fenêtre large, six cases, œil dessiné, règles du mot de passe, règle des erreurs, numéro groupé, ligne d'aide, transition                                                              | présentation                 |
| `infra/deploy/docker-compose.prod.yml`, `infra/deploy/caddy.Dockerfile`, `.env.example`                                                                                     | Le numéro des commandes ne va qu'au site        | Aussi à la console restaurant et à l'application livreur                                                                                                                                         | configuration de déploiement |
| `apps/*/src/lib/brand-invariants.spec.ts`, `apps/courier/lib/brand-invariants.spec.ts`                                                                                      | Invariants de marque                            | + aucun émoji dans les écrans de connexion ; la photo importée depuis `djafat/`                                                                                                                  | test                         |

Abstractions réutilisées : validateurs et messages de `@djafat/sdk` (`validateRegisterForm`, `validateNewPassword`,
`phoneFieldError`, `smsPhoneError`, `signupFieldErrors`, `accountErrorMessage`, `emailTypoCheck`), `evaluatePassword` et
`readPhoneInput` de `@djafat/core` (lus), kit `Input`, `Button` (`loading`), `Alert`, `Icon`, `useStepUp`.

## Stratégie de test dérivée des specs

| Scénario                      | Niveau           | Fichier de test                                                                        | Oracle (ce que la spec exige)                                                                                                                                                  |
| ----------------------------- | ---------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SPEC-029-01-SC01              | composant (site) | `apps/web/src/app/compte/Compte.spec.tsx`                                              | photo décorative, « Vos plats préférés de N'Djamena, livrés chez vous. », « Mon compte », pas de second logo                                                                   |
| SPEC-029-01-SC02              | Chrome           | `progress.md`                                                                          | deux panneaux dès 1024 px, pas de photo à 768 px et moins, largeur = fenêtre                                                                                                   |
| SPEC-029-01-SC03              | composant (site) | `Compte.spec.tsx`                                                                      | « Écrivez-nous sur WhatsApp » → `https://wa.me/23566868973`, nouvel onglet                                                                                                     |
| SPEC-029-01-SC04              | pur + invariant  | `packages/sdk/src/account-form.spec.ts`, `apps/admin/src/lib/brand-invariants.spec.ts` | pas d'adresse sans numéro valide ; pas de `HelpLine` dans la page admin                                                                                                        |
| SPEC-029-01-SC05              | invariant        | `apps/web/src/lib/brand-invariants.spec.ts` (+ admin, restaurant, livreur)             | aucun émoji dans les écrans de connexion                                                                                                                                       |
| SPEC-029-01-SC06              | Chrome           | `progress.md`                                                                          | photo, logo, formulaire ; ligne d'aide restaurant et livreur, pas admin                                                                                                        |
| SPEC-029-01-SC07              | revue            | `review.md`                                                                            | aucun fichier backend                                                                                                                                                          |
| SPEC-029-02-SC01 à SC07       | composant (site) | `apps/web/src/components/account/Errors.spec.tsx`                                      | messages de R1 à R7 (« Ce numéro est un fixe… », « 4 points à corriger », focus, « Les mots de passe ne correspondent pas. », `EMAIL_ALREADY_USED`)                            |
| SPEC-029-02-SC08              | pur              | `packages/sdk/src/form-checks.spec.ts`                                                 | frappe/sortie/envoi/serveur selon R1 à R4, R7                                                                                                                                  |
| SPEC-029-02-SC09              | Chrome           | `progress.md`                                                                          | même règle sur les consoles et l'application livreur                                                                                                                           |
| SPEC-029-03-SC01 à SC04, SC08 | composant (site) | `apps/web/src/components/account/Helpers.spec.tsx`                                     | un champ `one-time-code`, six cases, envoi au sixième chiffre, collage, « Modifier l'adresse e-mail », règles cochées, « 66 12 34 56 »                                         |
| SPEC-029-03-SC05, SC07        | pur              | `packages/sdk/src/account-form.spec.ts`                                                | états des trois règles ; numéros groupés                                                                                                                                       |
| SPEC-029-03-SC06              | composant (kit)  | `packages/ui/src/form/PasswordInput.spec.tsx`                                          | « Majuscules activées », « Masquer : Mot de passe »                                                                                                                            |
| SPEC-029-03-SC09              | Chrome           | `progress.md`                                                                          | six cases dans « Confirmez avec votre code »                                                                                                                                   |
| SPEC-029-04-SC01 à SC06       | composant (site) | `apps/web/src/components/account/Steps.spec.tsx`                                       | trois cartes, « Étape 2 sur 3 · Livreur », « Étape 3 sur 3 », valeurs gardées, retour à l'étape 2 sur `PHONE_ALREADY_USED`, client sans compteur, « Compte créé » puis la page |
| SPEC-029-04-SC07              | revue + kit      | `packages/ui/src/auth/StepIn.spec.tsx`                                                 | 0,2 s, 12 px, règle `prefers-reduced-motion`                                                                                                                                   |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/sdk test
pnpm --filter @djafat/ui test
pnpm --filter @djafat/web test
node scripts/pipeline/check-specs.mjs --matrix FEAT-029
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-029-connexion-inscription/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (ou preuve Chrome / revue)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
