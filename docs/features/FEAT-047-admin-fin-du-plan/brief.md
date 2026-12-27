---
feature: FEAT-047
# prettier-ignore
specs: [SPEC-047-01@2, SPEC-047-02@1, SPEC-047-03@2, SPEC-047-04@1, SPEC-047-05@2, SPEC-047-06@1, SPEC-047-07@2, SPEC-047-08@1]
---

# FEAT-047 — Brief d'exécution

## Sources

- Feature : `feature.md` (une série de quatre questions le 2026-12-27, « Questions, then build directly » : les
  réponses valent confirmation)
- Specs : `specs/SPEC-047-01.md` à `SPEC-047-08.md`, clarifiées, en version 1 (2 pour SPEC-047-01, 03, 05 et 07 depuis la construction, 2026-12-27)
- Décisions : `clarifications.md` — Q01 à Q04 tranchées par l'utilisateur ; Q05 à Q29 hypothèses de l'agent, à
  confirmer par l'utilisateur ; aucune ouverte
- Références visuelles : FEAT-047-VIS01 à VIS07 (état d'avant, `main` 7b0484a, 0.53.1), pas de maquette
- Specs d'autres features changées (Q28) : SPEC-021-03 v2, SPEC-026-03 v3, SPEC-034-01 v3, SPEC-046-07 v3
- Règles : `CLAUDE.md`, `README.md` § « Règles non négociables » (rien ici ne touche l'argent : le panier moyen se
  calcule en `BigInt` sur des montants déjà lus), `docs/pipeline/architecture-policy.md` (`lib/` ne dépend jamais de
  `app/` ni de `components/` ; `packages/sdk` sans React ; les fronts parlent au serveur par `@djafat/sdk` seulement ;
  `packages/ui` ne fait aucun appel réseau)
- Frontend seulement : ni `apps/api`, ni `apps/worker`, ni Prisma, ni `packages/core`, ni `packages/types`, ni
  `infra/`. Toutes les routes existent : `POST /auth/register`, `/auth/register/verify`, `/auth/register/resend`,
  `/auth/logout`, `/auth/logout-all`, `/auth/mfa/disable`, `GET /admin/users?search=`, `/admin/restaurants?search=`,
  `/admin/couriers?status=`, `/health`. Le tri des listes (R-22) va au propriétaire (B-98)

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                   | Rôle actuel                                                        | Changement prévu                                                                                                                                                                                                 | Couche       |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `packages/sdk/src/auth.ts`                                                                                | `createAuthClient` : `signOut`, `revoke`, `mfaStatus/Setup/Verify` | `closeSession(accessToken)` (ne lève jamais, `SignOutResult`), `logoutAll()`, `mfaDisable()` ; `http.post(path, { accessToken })` existe déjà                                                                    | sdk          |
| `packages/ui/src/navigation/AppShell.tsx` (+ `.module.css`)                                               | le cadre des deux consoles                                         | options `search` (`onOpen`, `shortcut` : l'icône de la barre du haut, la ligne sous le logo) et `banner` (premier élément de `main`, collant sous la barre) ; sans elles, rien ne change (la console restaurant) | ui           |
| `apps/admin/src/lib/signup.ts` (nouveau)                                                                  | —                                                                  | les refus de SPEC-047-01 R5, la fin de l'inscription (R7 : fermer la session, garder le jeton d'appareil), le texte de « Compte créé »                                                                           | client-logic |
| `apps/admin/src/lib/search.ts` (nouveau)                                                                  | —                                                                  | `searchTerm` (SPEC-047-02 R3), `isSearchShortcut`, `shortcutLabel`, `nextIndex`, `resultsNote`, les adresses de SPEC-047-05 R7                                                                                   | client-logic |
| `apps/admin/src/lib/security.ts` (nouveau)                                                                | —                                                                  | les parties de « Sécurité » par rôle, `signOutEverywhere`, `disableMfa`, la phrase de la connexion (`?raison=`)                                                                                                  | client-logic |
| `apps/admin/src/lib/home.ts`                                                                              | `todayFigures`, `todayTiles` (quatre), `readToday`                 | `averageBasket`, `basketTile`, `couriersTile` ; `TodayTile` gagne `note?` ; `todayTiles` ne change pas                                                                                                           | client-logic |
| `apps/admin/src/lib/admin-nav.ts`                                                                         | les pages par rôle                                                 | Sécurité : `access: ['finance', 'support']`                                                                                                                                                                      | client-logic |
| `apps/admin/src/lib/auth-storage.ts`                                                                      | `adminSessionKeeper.deniedMessage`                                 | la nouvelle phrase du refus (SPEC-047-02 R1)                                                                                                                                                                     | client-logic |
| `apps/admin/src/lib/api.ts`                                                                               | `createApiClient` sans `fetchImpl`                                 | `fetchImpl: watchedFetch(…)` dans le navigateur, comme `apps/web/src/lib/api.ts`                                                                                                                                 | client-logic |
| `apps/admin/src/app/signup/page.tsx` (+ `.module.css`, nouveau)                                           | —                                                                  | l'inscription : `AuthScreen`, les champs et contrôles du SDK (`account-form`, `form-checks`), le code, « Compte créé » (`SuccessCheck`)                                                                          | présentation |
| `apps/admin/src/app/login/page.tsx`                                                                       | la connexion (669 lignes) ; `finish('denied')` garde l'écran       | le lien « Créer un compte » ; un refus revient au formulaire ; la phrase de `?raison=tous-les-appareils`                                                                                                         | présentation |
| `apps/admin/src/app/admin/security/page.tsx`                                                              | l'état de la double authentification, l'activer                    | « Vos sessions » et sa confirmation ; « Désactiver… » et sa fenêtre (`Modal`, `CodeInput`) ; le support n'a que « Vos sessions »                                                                                 | présentation |
| `apps/admin/src/app/admin/page.tsx` (+ `.module.css`)                                                     | l'accueil, quatre chiffres                                         | six chiffres (la lecture des livreurs), trois par ligne dès 600 px                                                                                                                                               | présentation |
| `apps/admin/src/components/SearchDialog.tsx` (+ `.module.css`, nouveau)                                   | —                                                                  | la fenêtre de la recherche : `combobox`, `listbox`, deux groupes                                                                                                                                                 | présentation |
| `apps/admin/src/components/OfflineBanner.tsx` (+ `.module.css`, nouveau)                                  | — (le modèle : `apps/web/src/components/site/OfflineBanner.tsx`)   | la bannière, ses mots et ses couleurs                                                                                                                                                                            | présentation |
| `apps/admin/src/app/admin/layout.tsx`                                                                     | `AppShell`, `StepUpProvider`, les nombres                          | Ctrl K et la fenêtre (administrateurs), `search` et `banner` donnés à `AppShell`                                                                                                                                 | présentation |
| `apps/admin/src/app/admin/users/page.tsx`, `restaurants/page.tsx`                                         | les recherches de chaque page                                      | `searchTerm` pour les utilisateurs ; `?recherche=` lu par les restaurants (`Suspense`, `useSearchParams`)                                                                                                        | présentation |
| `scripts/e2e/browser/support.mjs`                                                                         | `overflowing(page)`, `SEVEN_WIDTHS`, `signIn`, `emailCode`, `totp` | `overflowing(page, { scrollingFrames })` ; sans l'option, rien ne change                                                                                                                                         | tests        |
| `scripts/e2e/browser/admin-pages.spec.mjs`, `admin-security.spec.mjs`, `admin-signup.spec.mjs` (nouveaux) | —                                                                  | les essais du banc de la console                                                                                                                                                                                 | tests        |
| `scripts/e2e/browser/order-journey.spec.mjs`                                                              | SPEC-037-01-SC02 ouvre le panneau d'une commande                   | la liste et le panneau mesurés aux 7 tailles (SPEC-047-07-SC05), puis retour à 1366 px                                                                                                                           | tests        |
| `docs/PLAN-DE-SUIVI.md`, `docs/REFONTE-CE-QUI-RESTE.md`, `docs/ROADMAP.md`, `package.json`                | le plan, la refonte, le journal, la version (0.53.1)               | SPEC-047-08 ; 0.54.0                                                                                                                                                                                             | docs         |

À réutiliser, sans recopier : `@djafat/sdk` `account-form` (`validateRegisterForm`, `registrationRequest`,
`signupFieldErrors`, `fieldErrorsFromApi`, `accountErrorMessage`, `codeCheckError`, `maskEmail`, `phoneForField`,
`groupPhoneInput`, `emailTypoCheck`, `passwordChecklist`, `RESEND_COOLDOWN_SECONDS`), `form-checks` (`checkOnBlur`,
`checkOnSubmit`, `withServerErrors`, `problemsTitle`), `connectivity` (`watchedFetch`, `startConnectivity`,
`subscribeConnectivity`, `connectivityState`) ; le kit (`AuthScreen`, `Input`, `PasswordInput`, `CodeInput`,
`ErrorSummary`, `FieldSuggestion`, `Modal`, `Alert`, `Button`, `SuccessCheck`, `Icon`) ; la console (`useStepUp`,
`runWithStepUp`, `setDeviceToken`, `clearSession`, `formatMoney`, `RESTAURANT_STATUS`, `wordsOf`). Le parcours de
l'inscription du livreur (`apps/courier`, FEAT-046) sert de modèle : le garde du double clic (`sending`), le renvoi.

Garde-fous de la console : aucun émoji (`admin-emoji.spec.ts`, SPEC-034-05) ; aucune classe de page ne redonne une
propriété d'un composant du kit (`kit-overrides.spec.ts`, SPEC-025-06 R8) ; les liens en orange foncé, aucun texte
orange (`brand-invariants.spec.ts`) ; pas de ligne d'aide sur la connexion (`signin-invariants.spec.ts`).

## Stratégie de test dérivée des specs

| Scénario                           | Niveau       | Fichier de test                                                                       | Oracle (ce que la spec exige)                                                                                               |
| ---------------------------------- | ------------ | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| SPEC-047-01-SC01, SC03, SC05, SC06 | banc         | `scripts/e2e/browser/admin-signup.spec.mjs`                                           | le lien et le retour ; les champs vérifiés avant l'envoi ; le code faux, le renvoi après 60 s ; un double clic, une demande |
| SPEC-047-01-SC02                   | logique+banc | `apps/admin/src/lib/signup.spec.ts`, `admin-signup.spec.mjs`                          | « Compte créé » et le numéro ; aucune session gardée, le jeton d'appareil gardé                                             |
| SPEC-047-01-SC04                   | logique+banc | `apps/admin/src/lib/signup.spec.ts`, `admin-signup.spec.mjs`                          | les phrases de R5 pour un numéro ou une adresse qui a déjà un compte, à leur champ                                          |
| SPEC-047-01-SC07                   | sdk+logique  | `packages/sdk/src/auth.spec.ts`, `apps/admin/src/lib/signup.spec.ts`                  | `POST /auth/logout` avec le jeton de la nouvelle session seulement ; une panne ne garde rien                                |
| SPEC-047-02-SC01                   | logique      | `apps/admin/src/lib/team-login.spec.ts`                                               | la nouvelle phrase du refus (SPEC-021-03-SC04 v2)                                                                           |
| SPEC-047-02-SC02                   | banc         | `admin-signup.spec.mjs`                                                               | refusé après le code : le formulaire de l'e-mail et du mot de passe, la phrase                                              |
| SPEC-047-02-SC03                   | logique+banc | `apps/admin/src/lib/search.spec.ts`, `admin-pages.spec.mjs`                           | « 66 00 00 01 » cherché comme « 66000001 » ; le client trouvé                                                               |
| SPEC-047-02-SC04                   | banc         | `admin-pages.spec.mjs`                                                                | le rôle donné par la console, le compte ouvre la première page du support                                                   |
| SPEC-047-03-SC01                   | logique+banc | `apps/admin/src/lib/admin-nav.spec.ts`, `security.spec.ts`, `admin-security.spec.mjs` | le support : « Sécurité » au menu, « Vos sessions » seulement                                                               |
| SPEC-047-03-SC02, SC03             | logique+banc | `apps/admin/src/lib/security.spec.ts`, `admin-security.spec.mjs`                      | `logout-all`, la connexion et sa phrase, l'ancien jeton refusé au renouvellement ; annulé ou sans réseau, rien ne change    |
| SPEC-047-03-SC04, SC05, SC06       | logique+banc | `apps/admin/src/lib/security.spec.ts`, `admin-security.spec.mjs`                      | le code puis `mfa/disable`, « pas activée » ; les erreurs ; le code demandé même actions ouvertes                           |
| SPEC-047-04-SC01, SC02, SC03       | logique      | `apps/admin/src/lib/home.spec.ts`                                                     | 4 400 FCFA, l'arrondi, « — », « environ » ; « 5 », « dont 2 en course », « — »                                              |
| SPEC-047-04-SC04                   | banc         | `admin-pages.spec.mjs`                                                                | six chiffres dans l'ordre, trois puis deux par ligne                                                                        |
| SPEC-047-05-SC01 à SC05            | banc         | `admin-pages.spec.mjs` (SC05 : `admin-security.spec.mjs`)                             | Ctrl K et le bouton ; le client par son numéro, la fiche ; le restaurant filtré ; les états ; rien pour support et finance  |
| SPEC-047-05-SC06                   | logique+ui   | `apps/admin/src/lib/search.spec.ts`, `packages/ui/src/navigation/AppShell.spec.tsx`   | le raccourci, la phrase des 12, le passage du dernier au premier ; le bouton seulement avec `search`                        |
| SPEC-047-06-SC01, SC02             | banc         | `admin-pages.spec.mjs`                                                                | la bannière en haut, en vue en bas de page ; « De nouveau en ligne » puis rien                                              |
| SPEC-047-06-SC03                   | banc         | `admin-signup.spec.mjs`                                                               | la phrase de la page, aucune bannière                                                                                       |
| SPEC-047-06-SC04                   | ui           | `packages/ui/src/navigation/AppShell.spec.tsx`                                        | la bannière premier élément de `main` ; sans elle, le cadre d'aujourd'hui                                                   |
| SPEC-047-06-SC05                   | logique      | `apps/admin/src/lib/api.spec.ts` (nouveau)                                            | une demande sans réponse : « hors connexion » ; une réponse : « de nouveau en ligne »                                       |
| SPEC-047-07-SC01 à SC04            | banc         | `admin-pages.spec.mjs` (R4 aussi : `admin-signup.spec.mjs`)                           | la mesure vide aux 7 tailles ; la mesure signale ce qu'elle doit, avec et sans l'option                                     |
| SPEC-047-07-SC05                   | banc         | `order-journey.spec.mjs` (dans SPEC-037-01-SC02)                                      | la liste et le panneau aux 7 tailles, puis l'annulation comme avant                                                         |
| SPEC-047-08-SC01 à SC03            | revue        | `review.md`                                                                           | les coches, B-98, la version et son journal                                                                                 |

Les essais d'autres features que les nouvelles versions changent (Q28) : `team-login.spec.ts` (SPEC-021-03-SC04 v2),
`admin-nav.spec.ts` (SPEC-026-03-SC02 v3). `home.spec.ts` (SPEC-034-01-SC03) ne change pas : `todayTiles` garde ses
quatre chiffres.

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/sdk test:unit -- auth
pnpm --filter @djafat/ui test:unit -- AppShell
pnpm --filter @djafat/admin test:unit
bash /private/tmp/claude-501/s/130435744557/scratchpad/env045/bench.sh <arbre> <base> --serve   # le banc
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-047-admin-fin-du-plan/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (SPEC-047-08 : la revue)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Captures d'exécution ouvertes une à une (320, 390, 1366 px), comparées aux références
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
