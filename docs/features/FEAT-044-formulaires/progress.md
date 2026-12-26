# FEAT-044 — Avancement

<!--
Journal ordinaire (pas un moteur de workflow) : c'est ce que lit
/feature-resume pour reprendre. Mettre à jour à la fin de chaque étape.
Un résultat de vérification n'est valable que pour le commit indiqué :
après toute modification de code, spec, capture ou config qualité, relancer.
-->

| Étape                   | Statut       | Date       | Notes                                                                                                                                                                                      |
| ----------------------- | ------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Intake                  | fait         | 2026-12-20 | feature `ready` confirmée ; 8 captures de `main` (0.50.1, `6504ef8`) prises et ouvertes (VIS01–VIS08) ; `check:specs` : seulement « AC non couvert » ×9, attendu avant les specs           |
| Specs                   | fait         | 2026-12-20 | SPEC-044-01 à 06 (draft v1) : règle pure, formulaire, changements non enregistrés, liste, profil, tailles et parcours ; `check:specs` 0 erreur                                             |
| Grill-me                | fait         | 2026-12-20 | `clarifications.md` : Q01–Q09 tranchées (utilisateur), Q10–Q30 hypothèses ; aucune bloquante ; specs `clarified` v1                                                                        |
| Brief                   | fait         | 2026-12-20 | `brief.md` épingle 01@1, 02@2, 03@1, 04@1, 05@2, 06@2 (Q31) ; 21 fichiers, couches, 63 scénarios avec leur oracle                                                                          |
| Tests dérivés des specs | fait         | 2026-12-20 | 4 fichiers de test (sdk, `lib`, `/adresses`, `/profil`) et le faux `api` étendu ; avant le code : 3 fichiers en échec (module absent), 39 tests en échec, 7 passent (comportements gardés) |
| Implémentation          | fait         | 2026-12-20 | code écrit, tests verts (sdk 145, web 464), parcours de navigateur 20/20 sur base neuve                                                                                                    |
| Visuel (7 tailles)      | fait         | 2026-12-20 | 49 captures `assets/exec-*.png` ouvertes une à une ; « ? » seul à la ligne corrigé ; Lighthouse : accessibilité 100, CLS < 0,1 sur les 10 pages                                            |
| Revue qualité           | fait         | 2026-12-20 | `review.md` : 0 bloquant, 2 majeurs, 10 mineurs, 8 notes ; majeurs et mineurs corrigés (4 et 5 en partie, limites dans `pr.md`) ; `verify --full` : 13 pass                                |
| PR                      | fait (local) | 2026-12-20 | `pr.md` écrit ; rien d'envoyé : commit et envoi attendent l'accord de l'utilisateur                                                                                                        |

## Intake (2026-12-20)

Branche `feat/formulaires`, partie de `origin/main` `6504ef8` (0.50.1, PR #75 fusionnée), sans branche distante. La
synchronisation docs_2 S-118 est en attente sur la branche, pour un commit à part.

Docs lus : `README.md` (règles), `docs/29-bloc-8-customer-address-checkout.md` §5 (la page `/adresses` : pas de carte
ni de géocodage, par décision) et §8, FEAT-029 (la règle des erreurs), FEAT-024 (les numéros), FEAT-020 (« Mon
profil »).

### Le code d'aujourd'hui, par critère

- **AC01 (champs obligatoires) — absent sur le site.**
  - `apps/web/src/app/adresses/page.tsx:293` `submitForm` envoie sans rien vérifier.
  - Le serveur accepte tout : chaque champ du schéma est facultatif
    (`apps/api/src/modules/addresses/dto/addresses.schema.ts`), une adresse sans rien passe (la « Bureau » des captures).
  - Le repère choisi dans la liste existe : `searchLandmarks` `:219`, `pickLandmark` `:234` (il pose `landmarkId`).
  - « Utiliser ma position » existe : `useMyPosition` `:239` (géolocalisation du navigateur).
  - Le Domicile de démonstration a un quartier, une position (12,14 ; 15,062, `geomSource: user`) et un numéro du
    Tchad, mais pas de `landmarkId` (son repère est le texte libre « Près du rond-point Kondolé ») : il suit donc la
    règle grâce à sa position.
- **AC02 (téléphone groupé, prérempli) — en partie.**
  - Le champ a le préfixe « +235 » (`:407`, `phoneFieldShowsDialCode`) et l'envoi passe par `phoneForSending` (`:79`).
  - Pas de groupement pendant la saisie. Celui de l'inscription existe : `groupPhoneInput`
    (`RegisterPanel.tsx:126`, `LoginPanel.tsx:78`).
  - Une adresse modifiée montre le numéro brut : `toFormValues` `:110` reprend `address.recipientPhone` tel quel
    (VIS05 : « +23566000001 »). `phoneForField` (`packages/sdk/src/account-form.ts:144`) donne « 66 12 34 56 ».
  - Une nouvelle adresse commence vide (`EMPTY_FORM` `:52`). Le numéro du compte est `MeProfile.phone`
    (`packages/sdk/src/auth.ts`).
  - Aucune vérification « numéro du Tchad » n'existe pour un numéro à appeler : `readPhoneInput(…, 'contact')` accepte
    tout numéro valide, étranger ou fixe (`packages/core/src/phone/phone-kind.ts:38`, `:71`), et le message
    « étranger » de `PHONE_INPUT_MESSAGES` parle de Mobile Money. Il faut une vérification nouvelle dans
    `packages/sdk` (lecture `contact` puis `phoneKind`), avec son propre texte. `packages/core` n'est pas touché.
- **AC03 (règle FEAT-029) — absente sur `/adresses`.**
  - Les outils existent : `checkOnChange` / `checkOnBlur` / `checkOnSubmit` / `withServerErrors` / `messageOf` /
    `SUMMARY_MIN_FIELDS` / `problemsTitle` (`packages/sdk/src/form-checks.ts:55-132`), `ErrorSummary` du kit, et
    `fieldErrorsFromApi` (`account-form.ts:243`). Ils sont utilisés par `RegisterPanel.tsx` et `LoginPanel.tsx`.
  - Une seule erreur en haut aujourd'hui (`setFormError`, `:312`). `mapAddressError` (`:123`) renvoie le texte brut du
    serveur pour `VALIDATION_ERROR` : un texte anglais peut passer.
- **AC04 (changements non enregistrés) — absent.** Aucun garde dans `apps/web` (pas de `beforeunload`). « Annuler »
  (`:526`) ferme le formulaire sans rien demander (`closeForm` `:288`). La boîte du panier est réutilisable :
  `apps/web/src/components/cart/ConfirmDialog.tsx` (déjà utilisée par `useConfirmRemove.tsx`, `useReorder.tsx`).
- **AC05 (« À compléter ») — absent.** La carte de la liste (`:551-612`) montre le nom, « Par défaut », la rue ou
  « Aucun détail de rue renseigné » (`:554`), « Repère : … » (`:566`). Le type `Address` de `packages/sdk/src/addresses.ts`
  porte tout ce qu'il faut pour juger (quartier, `landmarkId`, `lat`/`lng`, `recipientPhone`).
- **AC06 (« Supprimer » demande d'abord) — absent.** `removeAddress` (`:318`) supprime tout de suite. À 390 px,
  « Supprimer » passe seul à la ligne (VIS01).
- **AC07 (ordre, blocs, 48 px) — à refaire.** L'ordre d'aujourd'hui (VIS03) : Nom, Téléphone, Quartier, Rue, Repère,
  Portail, Position, Autre précision, Note vocale, Instructions. Le formulaire s'ouvre au-dessus de la liste. Les
  boutons de la liste sont `size="sm"` (`:590`, `:599`, `:608`). Les champs du kit ont déjà
  `min-height: var(--djafat-touch-target-min)`.
- **AC08 (« Mon profil ») — en partie.**
  - Le nom : `personNameError` à l'envoi seulement (`apps/web/src/app/profil/page.tsx:111`).
  - L'e-mail : `emailTypoCheck` à l'envoi (`:138`) ; le code e-mail est un champ simple de 6 caractères (`:298-302`).
  - Le numéro : `PhoneSection.tsx` ne fait pas taper de numéro, il le confirme par SMS ou WhatsApp ; il montre
    `me.phone` brut (`:94`) ; son code SMS est un champ simple (`:142-147`).
  - Le mot de passe : `PasswordSection.tsx` utilise `PasswordField` sans `checklist` (`:106-129`), vérifié à l'envoi
    (`validateNewPassword`, `:55`). `PasswordField` sait déjà montrer la liste, l'œil et « Majuscules activées »
    (`PasswordField.tsx:13-26`).
  - « Devenir livreur » / « Inscrire mon restaurant » : `WorkSection.tsx` vérifie à l'envoi
    (`validateCourierFields` / `validateRestaurantFields`, `:111-112`) puis `focusFirstInvalid` (`:115`).
  - Les six cases existent : `CodeInput` du kit, utilisé par `CodeStep.tsx:77`.
- **AC09 (tailles, mesures, e2e) — à ajouter.** `scripts/e2e/browser/measure.mjs:165` mesure `/compte`, ni
  `/adresses` ni `/profil`. Aucun test de navigateur n'ouvre ces deux pages, et elles n'ont pas de tests unitaires.

### Captures

Les huit (VIS01–VIS08, `assets/actuel-*.png`) ont été prises par `.cache/e2e/capture-044-actuel.mjs` (hors Git) sur le
banc, et ouvertes une à une. Aucune ne déborde de l'écran. Toutes sont « actuel », d'autorité « contextuel » ; il n'y a
pas de référence « attendu » (l'état attendu vient des réponses et des specs, comme pour FEAT-041 à FEAT-043). Aucune
capture ne fixe à elle seule une règle.

### Manques et hypothèses (pour grill-me)

Aucune question bloquante : les huit réponses du 2026-12-20 et la confirmation du document tranchent le produit.
Hypothèses techniques à écrire dans `clarifications.md` :

1. Le numéro du destinataire : « numéro du Tchad » veut dire un numéro en +235. Un fixe du Tchad (22…) est-il accepté ?
   Hypothèse : oui, un livreur peut appeler un fixe (`contact` accepte le fixe) ; seul l'étranger est refusé.
2. `/profil` ne fait taper aucun numéro : « le numéro se groupe » veut dire que le numéro du compte s'affiche groupé
   (`phoneForField`), dans « Téléphone ».
3. L'édition d'une adresse montre le numéro groupé (`phoneForField`), plus le brut.
4. Les erreurs `VALIDATION_ERROR` du serveur passent par `fieldErrorsFromApi` vers leurs champs ; jamais le texte brut.
5. Le bouton retour du navigateur ne peut pas être arrêté (dit dans le document confirmé) : seuls « Annuler », les liens
   du site et la fermeture ou le rechargement de l'onglet posent la question.
6. « À compléter » est calculé sur le site à partir de l'adresse reçue (une fonction pure de `packages/sdk`), la même
   que celle du formulaire.
7. Une tâche B- au `docs/PLAN-DE-SUIVI.md` pour que le serveur applique la règle (part du propriétaire).
8. `measure.mjs` mesure aussi `site-adresses` et `site-profil` (client connecté), et un test de navigateur ouvre
   `/adresses`.
9. Les boutons de la liste passent à 48 px ; « Supprimer » ne doit plus être seul sur sa ligne à 390 px.

## Implémentation (2026-12-20)

Fichiers (couches du brief) :

- `packages/sdk/src/address-form.ts` (nouveau, logique client pure) : les trois exigences, leurs mots, « Manque : … »,
  `addressErrorsFromApi` (chemin texte ou tableau, jamais le texte du serveur) ; exporté par `index.ts`.
- `apps/web/src/lib/address-form-values.ts` (nouveau) : valeurs du formulaire sorties de la page, numéro prérempli,
  position déjà enregistrée, comparaison à l'ouverture, requête (inchangée).
- `apps/web/src/components/addresses/AddressForm.tsx` et `.module.css` (nouveaux) : le formulaire en deux blocs, la règle
  FEAT-029, l'encadré, les erreurs du serveur gardées à part jusqu'au changement de leur propre champ (SPEC-044-02 R6),
  48 px par `--djafat-touch-target-min` redéfini (Q22). Une proposition de repère garde le focus dans le champ
  (`mousedown` empêché) et quitter le bloc du repère pour une proposition ne compte pas (R3).
- `apps/web/src/components/addresses/useLeaveGuard.ts` (nouveau) : clic de lien en capture + `beforeunload` (Q18).
- `apps/web/src/app/adresses/page.tsx` et `page.module.css` : la page tient la cible du formulaire, les deux questions
  (`ConfirmDialog`), « À compléter » et « Manque : … », la grille des boutons (media query 30rem). La liste se recharge
  sans repasser par l'écran de chargement (`load(true)`), sinon un enregistrement ou une suppression effaçait un
  formulaire ouvert. `mapAddressError` est retiré.
- `apps/web/src/components/VoiceNoteRecorder.tsx` : titre « Note vocale pour le livreur (facultatif) ».
- `apps/web/src/app/profil/page.tsx`, `PhoneSection.tsx`, `PasswordSection.tsx`, `WorkSection.tsx` : la règle FEAT-029
  partout, `noValidate`, `CodeInput` pour les deux codes (envoi au 6ᵉ chiffre), liste des règles du mot de passe, numéro
  groupé, encadré du travail quand le formulaire a plus de 3 champs.
- `scripts/e2e/browser/addresses.spec.mjs` (nouveau) et `measure.mjs` (`site-adresses`, `site-profil`).

Écarts notés :

- « EMAIL_ALREADY_USED » au code de l'e-mail ramène à l'étape de l'adresse (le champ redevient modifiable) : l'adresse
  ne peut pas servir, il faut en taper une autre. Le message est sous le champ, comme SPEC-044-05 R3 le dit.
- Les noms accessibles des boutons des cartes ajoutent le nom de l'adresse (« Modifier « Bureau » ») : SPEC-044-04 UI
  le permet. Aucun test de navigateur existant ne les nommait.
- Problème hors périmètre, pas changé : en modification, vider un champ facultatif (rue, autre précision,
  instructions) ne l'efface pas sur le serveur (`toInput` d'avant ne l'envoie pas ; seul le portail envoie `null`).
- Le banc : Postgres et Redis (`djafat-latest-*`) se sont arrêtés ensemble à 13:21 (heure locale) sans action de
  cette session ; redémarrés par `docker start` pour le parcours.

## Captures (étape 7)

Banc `run.mjs --serve` (base d'essai, client de démonstration), site construit depuis le code de la branche. Script de
captures hors Git (dossier temporaire de la session) : il ajoute « Bureau » (un nom seul) par l'API, puis le supprime ;
l'envoi du code de l'e-mail est intercepté (réponse `sent`), aucun e-mail ne part. 49 captures
`assets/exec-*.png`, ouvertes une à une. Captures pleine page : les onglets, fixés en bas de l'écran, y paraissent au
milieu ; dans « encadré », l'en-tête paraît plus bas, la page ayant défilé jusqu'au Quartier avant la capture.

Mesures du script, aux 7 tailles (320, 360, 390, 768, 1024, 1366, 1920) : défilement de côté 0 pour la liste, le
formulaire vide, le formulaire avec l'encadré, le profil et le profil avec le code ; les deux boîtes de question
entières dans la fenêtre ; le plus petit contrôle du formulaire d'adresse fait 48 px (12 contrôles), ceux des cartes
48 px (5 contrôles).

| Capture                                                    | Ce qu'elle montre                                                                                                                                                                                                                                             | Résultat                                                                                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `exec-adresses-liste-{320,360,390,768,1024,1366,1920}.png` | SPEC-044-04 : « Par défaut », « À compléter » (orange foncé), « Manque : le quartier, un repère ou la position, le téléphone » ; « Définir par défaut », « Modifier », « Supprimer »                                                                          | conforme ; jusqu'à 390 px « Définir par défaut » prend la ligne, les deux autres se la partagent dessous ; dès 768 px une seule ligne                                       |
| `exec-adresses-ajout-{…}.png`                              | SPEC-044-02 UI : le focus sur « Nom de l'adresse » ; « Où » (Quartier, Rue, Repère proche et son aide, « Utiliser ma position ») puis « Pour le livreur » (téléphone « +235 » « 66 00 00 01 » prérempli, portail, autre précision, note vocale, instructions) | conforme ; l'ordre change par rapport à VIS03/VIS04, comme décidé                                                                                                           |
| `exec-adresses-encadre-{…}.png`                            | SPEC-044-02 : « Ajouter » avec un nom seul et le numéro vidé : « 3 points à corriger » et ses trois liens, le focus sur Quartier, chaque message sous son champ                                                                                               | conforme                                                                                                                                                                    |
| `exec-adresses-abandonner-{…}.png`                         | SPEC-044-03 R2 : « Abandonner les modifications ? », « Continuer la saisie » puis « Abandonner » (rouge) ; par le bas sous 905 px, au centre au-delà                                                                                                          | conforme ; à 360 px « Continuer la saisie » passe sur deux lignes dans son bouton (boîte du panier, `Cart.module.css`, partagée avec FEAT-041 : pas changée, voir la revue) |
| `exec-adresses-supprimer-{…}.png`                          | SPEC-044-04 R4 : « Supprimer cette adresse ? », « « Bureau » sera retirée de vos adresses. », « Annuler » puis « Supprimer »                                                                                                                                  | conforme                                                                                                                                                                    |
| `exec-profil-{…}.png`                                      | SPEC-044-05 : « +235 66 00 00 01 ✓ Confirmé », les cartes à leur place                                                                                                                                                                                        | conforme (VIS07, VIS08 : le numéro était brut)                                                                                                                              |
| `exec-profil-code-{…}.png`                                 | SPEC-044-05 : le code en six cases, le focus dans la première, « Le code se vérifie tout seul au 6ᵉ chiffre. Vous pouvez aussi le coller. », l'adresse verrouillée                                                                                            | conforme                                                                                                                                                                    |

Corrigé pendant cette étape : à 320 px « Supprimer cette adresse ? » et à 360 px « Abandonner les modifications ? »
laissaient le « ? » seul sur la ligne suivante. Les deux titres ont maintenant une espace insécable avant « ? »
(`page.tsx`, et le test qui les nomme) ; le site reconstruit, les quatre captures reprises et relues.

Lighthouse (`measure.mjs --pages=site`, 3G lente simulée, même banc, site reconstruit) : accessibilité 100 sur les
10 pages du site, CLS sous 0,1 partout (SPEC-044-06-SC03).

| Page              | Accessibilité | CLS   | Performance | LCP    |
| ----------------- | ------------- | ----- | ----------- | ------ |
| `site-accueil`    | 100           | 0,084 | 68          | 10,4 s |
| `site-liste`      | 100           | 0,001 | 72          | 6,8 s  |
| `site-commandes`  | 100           | 0,001 | 70          | 10,4 s |
| `site-restaurant` | 100           | 0,001 | 72          | 6,8 s  |
| `site-plat`       | 100           | 0,001 | 70          | 10,8 s |
| `site-panier`     | 100           | 0,001 | 70          | 9,2 s  |
| `site-commande`   | 100           | 0,008 | 70          | 11,2 s |
| `site-compte`     | 100           | 0,001 | 70          | 8,8 s  |
| `site-adresses`   | 100           | 0,001 | 70          | 10,8 s |
| `site-profil`     | 100           | 0,001 | 70          | 9,8 s  |

Le CLS de l'accueil (0,084) est celui que FEAT-043 a relevé ; la performance et le LCP ne sont pas des critères de
cette feature (simulation, ils varient d'un passage à l'autre).

## Revue (étape 8)

Relecture par le sous-agent `spec-reviewer` (lecture seule, contexte neuf), puis chaque constat vérifié ici ; le détail
et la suite de chacun sont dans `review.md`. Corrigés, chacun avec un test qui échouait sur le code d'avant :

- les deux lignes annoncées du repère et de la position, dans des régions qui restent dans la page (`Text` ne transmet
  pas `aria-live`) ; vides, elles ne prennent pas de place ;
- le focus après une suppression (« Ajouter une adresse ») et après une proposition de repère choisie au clavier (le
  champ) ;
- un rechargement discret qui échoue ne vide plus la page ; une réponse d'un formulaire remplacé ne ferme plus le
  suivant ;
- un repère tapé sans être choisi compte comme un changement ; `_top` et `_parent` comptent comme cet onglet ;
  « Ajouter une adresse » de la barre sur `/adresses` ouvre un formulaire neuf après « Abandonner » ;
- « Manque : … » sous l'adresse ; `aria-controls` seulement avec la liste des propositions ;
- « Mon profil » : un code refusé sous les six cases, le réseau ou la limite en haut (`codeCheckError`) ; la place des
  refus de l'e-mail sortie dans le SDK (`emailChangeErrors`) ;
- tests renforcés : SC13 (messages et ordre exacts), une étape de garde dans le parcours du navigateur (le `Link` de
  Next), Tab vers une proposition, focus après « Abandonner ».

Mesuré sans changement : les boutons des cartes de 400 à 620 px (jamais un seul sur sa ligne). Après les corrections :
captures reprises (49), Lighthouse relancé sur `site-adresses` et `site-profil` (accessibilité 100, décalage 0,001).

## Décisions

- Les huit réponses et les choix confirmés sont dans l'en-tête de `feature.md`.

## Bloquants

- Aucun.

## Dernière vérification

`node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-044-formulaires/verification.md`, sur le code
final (après la revue), 2026-12-20 16:13 UTC : les 13 vérifications passent (format, specs, hygiene, arch,
pipeline-tooling, prisma, typecheck 24/24, lint 24/24, test 24/24, build 16/16, audit, test:int, e2e) ; aucun échec
nouveau, aucun échec connu, rien de sauté ni d'indisponible. Tests : site 473 (67 fichiers), SDK 150 (20 fichiers).
`check-specs --matrix FEAT-044` : 0 erreur, 63 scénarios, 56 avec un test automatique, 7 à la main ou par la revue.
Ensuite seuls des documents ont changé : `pnpm verify:fast` relancé (voir `pr.md`).

## Reste à faire

- Le commit et l'envoi, avec l'accord de l'utilisateur (S-118 est déjà dans son propre commit, `f654a73`) ; avant
  l'envoi : `pnpm check:audit` du jour, gitleaks sur les commits, l'activité du propriétaire, la visibilité du dépôt.
- L'essai sur un vrai téléphone.
- Pour le propriétaire : B-87 (le serveur applique la règle et nomme `landmarkId`) ; vider un champ facultatif en
  modifiant ne l'efface pas sur le serveur.
