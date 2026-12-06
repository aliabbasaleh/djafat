# FEAT-029 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                           |
| ----------------------- | ------ | ---------- | --------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-06 | Trois séries de questions à choix ; captures de l'état actuel (VIS01 à VIS04) sur la construction de production |
| Specs                   | fait   | 2026-12-06 | SPEC-029-01 à 04 ; 01, 02, 03 et 04 en v2 (voir « Décisions »)                                                  |
| Grill-me                | fait   | 2026-12-06 | Q01 tranchée (photo n° 4) ; Q02 à Q10 hypothèses                                                                |
| Brief                   | fait   | 2026-12-06 | Épingle SPEC-029-01@2, 02@2, 03@2, 04@2                                                                         |
| Tests dérivés des specs | fait   | 2026-12-06 | 33 scénarios : 27 reliés à un test, 4 dans Chrome, 2 à la revue                                                 |
| Implémentation          | fait   | 2026-12-06 | Kit, SDK, site, deux consoles, application livreur                                                              |
| Vérification visuelle   | fait   | 2026-12-06 | Chrome sur les constructions de production, 7 tailles (ci-dessous)                                              |
| Revue qualité           | fait   | 2026-12-06 | `review.md`                                                                                                     |
| PR                      | fait   | 2026-12-06 | `pr.md` ; une pull request avec FEAT-030 et FEAT-031                                                            |

## Intake (2026-12-06)

- Questions (trois séries, `feature.md`) : les quatre écrans, deux panneaux avec une photo, les erreurs pendant la
  saisie, des transitions douces ; une photo libre de droits ; les quatre aides ; la ligne d'aide sauf sur l'admin.
- Code d'aujourd'hui : connexion et inscription du site (`apps/web/src/components/account/*`, `app/compte/page.tsx`),
  deux pages `/login` des consoles presque identiques, écran de connexion de l'application livreur
  (`apps/courier/app/(auth)/login.tsx`) ; règles et messages partagés dans `@djafat/sdk` (`account-form.ts`) ;
  vérification seulement à l'envoi ; un champ pour le code ; « 👁 Afficher ».
- Photo : quatre candidates libres de droits montrées à l'utilisateur (WordPress Photo Directory, CC0 ; Unsplash) ;
  la n° 4 choisie.

## Tests (2026-12-06)

- `packages/sdk/src/form-checks.spec.ts` (7), `account-form-helpers.spec.ts` (7).
- `packages/ui/src/form/CodeInput.spec.tsx` (4), `PasswordInput.spec.tsx` (2), `ErrorSummary.spec.tsx` (2),
  `auth/AuthScreen.spec.tsx` (5).
- Site : `app/compte/Compte.spec.tsx` (2), `components/account/Errors.spec.tsx` (7), `Helpers.spec.tsx` (5),
  `Steps.spec.tsx` (6), `lib/signin-invariants.spec.ts` (1).
- Invariants des sources : `apps/admin/src/lib/signin-invariants.spec.ts` (2), restaurant (2), livreur (2).
- Les 138 tests du site d'avant passent sans changement.

## Implémentation (2026-12-06)

- Kit : `CodeInput`, `PasswordInput`, `ErrorSummary`, `AuthScreen`, `HelpLine`, `StepIn`, `SuccessCheck` ; l'icône
  du message dans `Input` (et une place à droite du champ) ; onze icônes Lucide.
- SDK : `form-checks` (le moment des messages), `passwordChecklist`, `groupPhoneInput`, `codeFromInput`,
  `loginEmailError`, `loginPasswordError`, `whatsappHelpHref`, `SIGNUP_STEP_FIELDS`.
- Site : `/compte` en deux panneaux, connexion et inscription réécrites (règle des erreurs, encadré, étapes 2 et 3,
  six cases, règles du mot de passe, numéro groupé, transitions, « Compte créé »).
- Consoles : `/login` en deux panneaux (la carte blanche garde le logo, SPEC-025-02-SC03), six cases, `PasswordInput`,
  règle des erreurs ; la ligne d'aide sur le restaurant ; « Confirmez avec votre code » en six cases.
- Application livreur : `CodeBoxes`, `FormBits` (message, règles, ligne d'aide, transition), photo sur fenêtre
  large.
- Déploiement : le numéro des commandes va à la construction de la console restaurant et de l'application livreur
  (`infra/deploy/docker-compose.prod.yml`, `caddy.Dockerfile`, `app.config.ts`, `.env.example`).

## Vérification visuelle (2026-12-06)

Constructions de production, environnement privé (API 3101, base `djafat_nav`, fournisseurs simulés), numéro des
commandes `+23566868973`, Chrome sans interface (`exec029.mjs`). Toutes les mesures passent :

- **Quatre écrans × 7 tailles** (320, 360, 390, 768, 1024, 1366, 1920) : largeur du document = fenêtre ; photo
  montrée dès 1024, cachée à 768 et moins ; ligne d'aide sur le site et la console restaurant à toutes les tailles,
  jamais sur l'admin ; sur l'application livreur, présente (numéro intégré à la construction).
- **Inscription d'un livreur** (390) : « Étape 2 sur 3 · Livreur » ; le numéro fixe quitté montre son message ; un
  envoi incomplet montre « 4 points à corriger ».
- **Double authentification de l'admin** : « Confirmez avec votre code » en six cases (FEAT-030, réponses simulées).
- Captures : `assets/exec-connexion-ordinateur.png`, `exec-connexion-telephone.png`,
  `exec-inscription-saisie-telephone.png`, `exec-inscription-envoi-telephone.png`, `exec-admin-ordinateur.png`,
  `exec-restaurant-ordinateur.png`, `exec-restaurant-telephone.png`, `exec-livreur-ordinateur.png`,
  `exec-livreur-telephone.png`.
- Écarts avec les maquettes : la carte blanche reste autour du formulaire des consoles (invariant de FEAT-025) ;
  « Renvoyer le code (dans 42 s) » garde ses mots d'aujourd'hui (Q03) ; le choix du type n'a pas de compteur (Q02).

## Décisions

- SPEC-029-01 v2 : `ACCOUNT_TYPES` garde ses émojis pour l'application client Expo (Q10).
- SPEC-029-04 v2 : changer de type garde tout ce qui a été saisi, comme aujourd'hui (Q09).
- SPEC-029-02 v2 : les données du scénario SC04 corrigées (« abc » et une confirmation vide font quatre problèmes).
- SPEC-029-03 v2 : « Modifier l'adresse e-mail » écrit avec l'apostrophe typographique, comme le reste du site.

## Bloquants

- Aucun.

## Dernière vérification

Voir `verification.md` (verify --full, commit de la pull request).

## Reste à faire

- Essai sur un vrai téléphone (remplissage du code par le téléphone, clavier numérique) et avec un lecteur d'écran.
