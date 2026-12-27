# feat(web): version 0.51.0, formulaires des adresses et du profil (FEAT-044)

<!--
Contenu de PR préparé par /feature-pr, en local : rien n'est envoyé sans l'accord de l'utilisateur. Dans le même commit
que le code : la version 0.51.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md`, R-17 cochée dans
`docs/REFONTE-CE-QUI-RESTE.md`, B-87 dans `docs/PLAN-DE-SUIVI.md`. La synchronisation de `docs_2/` (S-118) est déjà
dans son propre commit (`f654a73`), avant.
-->

## Objectif

FEAT-044 (R-17 de la refonte, fin de la phase 2) — qu'un client ne puisse plus enregistrer une adresse où le livreur ne
saurait ni où aller ni qui appeler, qu'il apprenne ce qui manque en quittant un champ sans perdre ce qu'il a tapé, et que
chaque formulaire de « Mon profil » se comporte comme la connexion (FEAT-029).

## Avant / après

|                           | Avant (0.50.1)                                                                                                                          | Après                                                                                                                                                                                                                               |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ce qu'une adresse demande | Rien : une adresse vide s'enregistre                                                                                                    | Le quartier ; un repère choisi dans la liste ou la position (une position déjà enregistrée compte) ; un numéro du Tchad pour le destinataire. Le reste dit « (facultatif) »                                                         |
| Numéro du destinataire    | Vide pour une nouvelle adresse ; brut (« +23566000001 ») pour une adresse modifiée                                                      | Prérempli avec le numéro du compte, groupé pendant la saisie (« 66 12 34 56 »)                                                                                                                                                      |
| Erreurs du formulaire     | Une seule, en haut, à l'envoi ; un texte anglais du serveur pouvait passer                                                              | La règle de la connexion : rien pendant la première saisie, le message en quittant le champ, « N points à corriger » à l'envoi (liens vers les champs, le focus sur le premier) ; une erreur du serveur sous son champ, en français |
| Ordre du formulaire       | Nom, Téléphone, Quartier, Rue, Repère, Portail, Position, Autre précision, Note vocale, Instructions                                    | Le nom, puis « Où » (quartier, rue, repère et la maison par rapport à lui, « Utiliser ma position ») et « Pour le livreur » (téléphone, portail, autre précision, note vocale, instructions) ; champs et boutons de 48 px           |
| Saisie en cours           | « Annuler » ferme sans rien demander                                                                                                    | « Annuler », un lien du site ou « Modifier » une autre adresse demandent « Abandonner les modifications ? » ; fermer ou recharger l'onglet : l'avertissement du navigateur                                                          |
| Liste des adresses        | Nom, rue ou « Aucun détail de rue renseigné », repère ; boutons petits, « Supprimer » seul à la ligne à 390 px ; « Supprimer » immédiat | « À compléter » et « Manque : … » pour une adresse d'avant à qui il manque quelque chose (elle sert toujours pour commander) ; « Supprimer cette adresse ? » d'abord ; boutons de 48 px sur des lignes pleines                      |
| « Mon profil »            | Vérifié à l'envoi seulement ; codes SMS et e-mail en champ simple ; numéro brut ; mot de passe sans ses règles                          | La règle de la connexion sur chaque formulaire ; codes en six cases, vérifiés au 6ᵉ chiffre ; règles du mot de passe cochées pendant la saisie, l'œil, « Majuscules activées » ; « +235 66 00 00 01 » ; la place des cartes gardée  |

## Specs et critères couverts

Specs : SPEC-044-01@1, SPEC-044-02@2, SPEC-044-03@1, SPEC-044-04@1, SPEC-044-05@2, SPEC-044-06@2, toutes `implemented`
(`brief.md` épingle ces versions). `node scripts/pipeline/check-specs.mjs --matrix FEAT-044` (0 erreur) :

| Critère                      | Spec (version)              | Scénario         | Preuve                                                                                          |
| ---------------------------- | --------------------------- | ---------------- | ----------------------------------------------------------------------------------------------- |
| FEAT-044-AC01                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC01 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC01                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC02 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC01                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC03 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC01                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC04 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC01                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC05 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC01, FEAT-044-AC02 | SPEC-044-01@1 (implemented) | SPEC-044-01-SC06 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC05                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC07 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC05                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC08 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC05                | SPEC-044-01@1 (implemented) | SPEC-044-01-SC09 | `packages/sdk/src/address-form.spec.ts`                                                         |
| FEAT-044-AC07                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC01 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC03                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC02 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC03                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC03 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC01, FEAT-044-AC03 | SPEC-044-02@2 (implemented) | SPEC-044-02-SC04 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC03                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC05 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC01, FEAT-044-AC03 | SPEC-044-02@2 (implemented) | SPEC-044-02-SC06 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC01                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC07 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC01                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC08 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts` |
| FEAT-044-AC01                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC09 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC02                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC10 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts` |
| FEAT-044-AC02                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC11 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts` |
| FEAT-044-AC02                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC12 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC02                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC13 | `apps/web/src/lib/address-form-values.spec.ts`                                                  |
| FEAT-044-AC03                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC14 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`packages/sdk/src/address-form.spec.ts`        |
| FEAT-044-AC03                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC15 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`packages/sdk/src/address-form.spec.ts`        |
| FEAT-044-AC07                | SPEC-044-02@2 (implemented) | SPEC-044-02-SC16 | _manual_                                                                                        |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC01 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC02 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts` |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC03 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts` |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC04 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts` |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC05 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC06 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`scripts/e2e/browser/addresses.spec.mjs`       |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC07 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC08 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC09 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC04                | SPEC-044-03@1 (implemented) | SPEC-044-03-SC10 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC05                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC01 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC05                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC02 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC05                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC03 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC05                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC04 | _review_                                                                                        |
| FEAT-044-AC06                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC05 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC06                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC06 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC06                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC07 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC06                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC08 | `apps/web/src/app/adresses/Adresses.spec.tsx`                                                   |
| FEAT-044-AC06                | SPEC-044-04@1 (implemented) | SPEC-044-04-SC09 | _manual_                                                                                        |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC01 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC02 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC03 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC04 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC05 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC06 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC07 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC08 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC09 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC10 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC11 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC12 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC13 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC14 | `apps/web/src/app/profil/Profil.spec.tsx`                                                       |
| FEAT-044-AC08                | SPEC-044-05@2 (implemented) | SPEC-044-05-SC15 | _manual_                                                                                        |
| FEAT-044-AC09                | SPEC-044-06@2 (implemented) | SPEC-044-06-SC01 | _manual_                                                                                        |
| FEAT-044-AC09                | SPEC-044-06@2 (implemented) | SPEC-044-06-SC02 | _manual_                                                                                        |
| FEAT-044-AC09                | SPEC-044-06@2 (implemented) | SPEC-044-06-SC03 | _manual_                                                                                        |
| FEAT-044-AC09                | SPEC-044-06@2 (implemented) | SPEC-044-06-SC04 | `scripts/e2e/browser/addresses.spec.mjs`                                                        |

Les 7 preuves à la main ou par la revue sont détaillées dans `review.md`, section 1.

## Changements d'architecture

- Logique client pure dans `packages/sdk` (exports en plus seulement, aucun changé) : `address-form.ts` (nouveau — les
  trois exigences, leurs mots, « Manque : … », `addressErrorsFromApi` qui ne montre jamais le texte du serveur) ;
  `account-form.ts` gagne `emailChangeErrors` / `EMAIL_TAKEN_MESSAGE` (la place des refus de l'e-mail) et
  `codeCheckError` (un code refusé sous les six cases, le reste en haut).
- `apps/web/src/lib/address-form-values.ts` (nouveau) : valeurs du formulaire, numéro prérempli, position déjà
  enregistrée, comparaison avec l'ouverture (« des changements »), requête envoyée (inchangée).
- Composants : `components/addresses/AddressForm.tsx` (le formulaire en deux blocs, la règle FEAT-029, les erreurs du
  serveur gardées à part jusqu'au changement de leur propre champ) et `useLeaveGuard.ts` (clic de lien en capture et
  `beforeunload`) ; `app/adresses/page.tsx` garde la liste, « À compléter », les deux questions (`ConfirmDialog` du
  panier, FEAT-041, inchangé) ; `app/profil/page.tsx`, `PhoneSection.tsx`, `PasswordSection.tsx`, `WorkSection.tsx`
  suivent la règle et utilisent `CodeInput` et `PasswordField` du kit tels quels ; `VoiceNoteRecorder.tsx` : son titre
  dit « (facultatif) ». `mapAddressError` est retiré.
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `packages/ui`, ni dans les
  consoles, l'application livreur et l'application Expo. Le serveur accepte toujours une adresse incomplète : B-87 au
  plan, pour le propriétaire.
- Tests : `packages/sdk/src/address-form.spec.ts`, `apps/web/src/lib/address-form-values.spec.ts`,
  `apps/web/src/app/adresses/Adresses.spec.tsx`, `apps/web/src/app/profil/Profil.spec.tsx` (nouveaux),
  `packages/sdk/src/account-form.spec.ts` (étendu), le faux `api` de `apps/web/src/test/fake-api.ts` étendu ; parcours
  du navigateur `scripts/e2e/browser/addresses.spec.mjs` (nouveau) ; `measure.mjs` mesure `/adresses` et `/profil`.
- Baselines : aucune entrée ajoutée ni retirée (architecture, audit, échecs connus).

## Vérifications exécutées

`node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-044-formulaires/verification.md`, sur le code
final, après les corrections de la revue (base `djafat_e2e` recréée, migrée et peuplée, Redis 13 vidé, secrets
jetables, variables de la tâche d'intégration de la CI, aucun `.env` ; le parcours du navigateur sur sa propre base
`djafat_e2e_verify_e2e` et l'index Redis 15), 2026-12-20 16:13 UTC :

| Vérification       | Résultat | Détail                          |
| ------------------ | -------- | ------------------------------- |
| `format`           | ✅ pass  | 10s                             |
| `specs`            | ✅ pass  | 0s                              |
| `hygiene`          | ✅ pass  | 0s                              |
| `arch`             | ✅ pass  | 2s                              |
| `pipeline-tooling` | ✅ pass  | 2s                              |
| `prisma`           | ✅ pass  | 1s                              |
| `typecheck`        | ✅ pass  | 24/24 tasks ok                  |
| `lint`             | ✅ pass  | 24/24 tasks ok                  |
| `test`             | ✅ pass  | 24/24 tasks ok                  |
| `build`            | ✅ pass  | 16/16 tasks ok                  |
| `audit`            | ✅ pass  | no advisory beyond the baseline |
| `test:int`         | ✅ pass  | 75s                             |
| `e2e`              | ✅ pass  | 124s                            |

Aucun échec nouveau, aucun échec connu, rien de sauté ni d'indisponible. Site : 67 fichiers / 473 tests ; SDK :
20 fichiers / 150 tests. Après ce rapport, seuls des documents ont changé (`review.md`, `progress.md`, ce fichier) :
`pnpm verify:fast` relancé ensuite — 2026-12-20 16:23 UTC : format, specs, hygiene, arch ok ; lint, typecheck, test:unit 24/24 ok.

## Captures

`docs/features/FEAT-044-formulaires/assets/` : les références « actuel » (`main` 0.50.1, VIS01–VIS08) et 49 captures
d'exécution aux 7 tailles d'essai (320, 360, 390, 768, 1024, 1366, 1920 px), prises sur la construction finale et lues
une à une (`progress.md`, « Captures (étape 7) ») :

| Référence (avant)                                                    | Exécution (après)                                                     | Constat                                                                                                                                             |
| -------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actuel-adresses-{390,1366}.png`                                     | `exec-adresses-liste-{…}.png`                                         | « Par défaut », « À compléter » et « Manque : … » sous l'adresse ; « Définir par défaut » sur sa ligne jusqu'à 480 px, les trois sur une dès 490 px |
| `actuel-adresses-ajout-{390,1366}.png`, `actuel-adresses-modifier-…` | `exec-adresses-ajout-{…}.png`                                         | Le focus sur « Nom de l'adresse » ; « Où » puis « Pour le livreur » ; « +235 » « 66 00 00 01 » prérempli                                            |
| —                                                                    | `exec-adresses-encadre-{…}.png`                                       | « 3 points à corriger » et ses liens, le focus sur Quartier, chaque message sous son champ                                                          |
| —                                                                    | `exec-adresses-abandonner-{…}.png`, `exec-adresses-supprimer-{…}.png` | Les deux questions par le bas sous 905 px, au centre au-delà ; le « ? » reste avec son mot à 320 et 360 px                                          |
| `actuel-profil-{390,1366}.png`                                       | `exec-profil-{…}.png`, `exec-profil-code-{…}.png`                     | « +235 66 00 00 01 ✓ Confirmé », les cartes à leur place ; le code en six cases, le focus dans la première                                          |

Aux 7 tailles : aucune page plus large que l'écran, les boîtes entières à l'écran, les 12 contrôles du formulaire et les
5 boutons des cartes à 48 px au moins. `measure.mjs` (Lighthouse, 3G lente, 412 × 823 px) : accessibilité 100 sur les
10 pages du site, décalage 0,084 au plus (l'accueil connecté, comme en 0.50.1) ; `/adresses` et `/profil` relancées
après la revue : accessibilité 100, décalage 0,001.

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide (`tasks` et `commands`).

## Risques, exceptions, migrations, limites

- **Migrations** : aucune. **Rollback** : annuler le commit (rien n'est gardé dans le navigateur ; le serveur n'a pas
  changé, les adresses enregistrées non plus).
- **La règle ne vit que sur le site** : l'API, la console et une future application acceptent encore une adresse
  incomplète. B-87 demande au serveur de l'appliquer, et de nommer `landmarkId` quand un repère choisi n'est plus
  proposé : aujourd'hui ce refus (409 `VALIDATION_ERROR` sans détail) affiche « Impossible d'enregistrer cette adresse
  pour le moment. Réessayez. » en haut, au lieu de « Ce repère n'est plus proposé : choisissez-en un autre. » sous le
  champ (`review.md` n° 14).
- **Ce que la garde ne voit pas** (`review.md` n° 4) : elle arrête les liens du site (`<a>`, donc aussi le `Link` de
  Next), « Annuler », « Modifier » une autre adresse et la fermeture de l'onglet. La recherche de l'en-tête, une
  notification ouverte et « Se déconnecter » quittent la page sans question (ce ne sont pas des liens ; les changer
  touche l'en-tête de tout le site). Le bouton Retour du navigateur ne peut pas être arrêté (SPEC-044-03 R7).
- **« Ajouter une adresse » de la barre sur `/adresses`** (`/adresses?ajout=1`) : avec des changements, la question,
  puis un formulaire neuf ; sans changements, le lien ne fait rien quand un formulaire est déjà ouvert, comme en 0.50.1
  (`review.md` n° 5).
- **Vider un champ facultatif en modifiant** (rue, autre précision, instructions) ne l'efface pas sur le serveur, comme
  avant : la requête ne l'envoie pas (seul le portail envoie `null`). Hors du périmètre (`review.md` n° 20) ; à voir
  avec le propriétaire.
- **« Continuer la saisie »** passe sur deux lignes dans son bouton à 360 px : la boîte est celle du panier
  (`Cart.module.css`, FEAT-041), pas changée pour ne pas toucher aux boîtes du panier (`review.md` n° 18).
- **`typedPhone`** existe maintenant en trois copies (`AddressForm.tsx`, `RegisterPanel.tsx`, `LoginPanel.tsx`) : à
  partager depuis `lib/` plus tard (`review.md` n° 16).
- **Reste à faire** : l'essai sur un vrai téléphone.
