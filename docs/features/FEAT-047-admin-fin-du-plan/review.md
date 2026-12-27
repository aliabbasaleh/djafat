# FEAT-047 — Revue qualité

<!--
Produit par /feature-review. Pas de sous-agent dans cette session (l'utilisateur ne veut pas d'orchestration) : la
revue est faite par l'auteur du code, specs relues avant le diff — une limite, dite au verdict. Deux parties séparées :
ce que les OUTILS ont mesuré (déterministe) et ce que la REVUE juge (avis argumenté).
-->

## 1. Résultats déterministes

**verify:full** sur `7b0484a` + modifications non commitées — 2026-12-27T10:07:26.543Z
(`docs/features/FEAT-047-admin-fin-du-plan/verification.md`)

| Vérification       | Résultat | Détail                          |
| ------------------ | -------- | ------------------------------- |
| `format`           | ✅ pass  | 11s                             |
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
| `test:int`         | ✅ pass  | 73s                             |
| `e2e`              | ✅ pass  | 443s                            |

**Verdict** : all checks pass

Classement : les 13 vérifications passent ; aucun nouvel échec, aucun échec préexistant
(`scripts/pipeline/baselines/known-failures.json` est vide), rien de sauté ni d'indisponible. Le passage porte sur
le code final, la branche `feat/admin-finitions` depuis `main` `7b0484a` (0.53.1), rien de commité encore : le
parcours du navigateur sur sa propre base (`djafat_e2e_verify_e2e`, Redis 15), l'intégration sur la base `djafat_e2e`
recréée (Redis 13, des secrets jetables, sans `.env`), le banc de développement arrêté. Un premier passage (09:46 UTC)
avait aussi tout passé ; le second suit le changement du banc (constat 1). Après lui, seuls des documents ont changé
(`review.md`, `pr.md`, `progress.md`) ; `pnpm verify:fast` les a vus (§ « Après la revue »).

`node scripts/pipeline/check-specs.mjs --matrix FEAT-047` : 0 erreur ; 40 scénarios, 37 prouvés par des tests (unité
ou banc), les 3 de SPEC-047-08 par la revue (ci-dessous). Les huit specs `implemented` ; SPEC-047-01, 03, 05 et 07 en
v2 (notes datées), le brief réépinglé.

Hors `verify` :

- `node --test scripts/e2e/browser/run.test.mjs` (le banc a changé) : 3 réussis, 1 échec, 1 sauté. L'échec,
  « start() against a Node executable copied to a path containing a space », est le préexistant
  [`TEST-19`](../../../docs_2/FINDINGS.md#test-19) (il échoue sous macOS, aucune vérification ne le lance) ; le saut
  est voulu (Windows seulement).
- Les fichiers du banc un par un, sur le banc servi depuis l'arbre de travail : `admin-pages` 8/8, `admin-security`
  3/3, `admin-signup` 3/3, `order-journey` 2/2 ; après les corrections des captures, `admin-pages` et `admin-signup`
  de nouveau (11/11), puis `admin-signup` (3/3).
- Une police plus large forcée (Verdana, comme la CI Linux — leçon de la PR #83) : la connexion, l'inscription (vide,
  ses problèmes, remplie, l'étape du code, « Compte créé »), les quinze pages de SPEC-047-07 R3 et leurs onglets, la
  recherche et la confirmation des sessions, aux 7 tailles, avec `overflowing(page, { scrollingFrames: true })` :
  rien ne dépasse (script jetable, hors dépôt).

## 2. Constats de revue

| #   | Sévérité         | Emplacement                                             | Constat                                                                                                                                                                                                                                                                                                                                                                             | Justification                                                                                                                      | Correction attendue                                                                                                                                                                                                                                                                                    |
| --- | ---------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | majeur (corrigé) | `scripts/e2e/browser/run.mjs` (`prepareTestData`)       | Le parcours entier demande 34 codes par heure (25 par les appels des essais, 9 par les navigateurs, lus dans Redis après `verify --full`), quand l'API en permet 30 par réseau (`otp_rate_limit_per_ip`). Sur ce Mac, deux adresses se les partagent ; sur la CI Linux, Caddy partage le réseau de la machine : tout compte pour 127.0.0.1 et les derniers essais seraient refusés. | Les trois fichiers nouveaux ajoutent 10 codes ; « merge only when every check is green ».                                          | Fait : la base du banc seulement reçoit 200 codes par heure et par réseau ; le budget par numéro (3 en 10 minutes) reste celui de la production. Aucun essai du navigateur ne vérifie ce plafond (celui de `admin-security` imite la réponse). Vérifié : le réglage lu dans la base du passage, 13/13. |
| 2   | mineur (corrigé) | `apps/admin/src/app/signup/page.tsx`, `page.module.css` | Les captures à 390 px : le numéro de « Compte créé » coupé en deux lignes (« 66 » / « 99 81 48 »), puis « « » seul en fin de ligne ; la phrase sous « Créer mon compte » coupée au trait d'union de « e-mail ».                                                                                                                                                                     | SPEC-047-01 R8 (le numéro à donner) ; la mesure de R-25 ne voit pas les coupures de ligne.                                         | Fait : `createdParts` (le numéro et « « Utilisateurs » » chacun sur une ligne, testé) ; `text-wrap: balance` sur la phrase. Captures reprises et ouvertes ; SPEC-047-07 v2.                                                                                                                            |
| 3   | note             | `scripts/e2e/browser/support.mjs` (`overflowing`)       | La mesure laisse de côté, pour toutes les apps, les mots que seul un lecteur d'écran lit (absolus et rognés à rien, `visuallyHiddenStyle` du kit), qui la faisaient échouer sur l'inscription (« , indicatif +235 », « : à faire »).                                                                                                                                                | SPEC-047-07 R1 dit que, sans l'option, la mesure du site et du livreur ne change pas : celle-ci ne retire que des mots invisibles. | Aucune ; la page d'essai de SC04 en a un, jamais signalé ; noté en SPEC-047-07 v2. Le site et le livreur passent toujours (13/13).                                                                                                                                                                     |
| 4   | note             | SPEC-047-01 R5 et SC04                                  | Le serveur ne refuse jamais une adresse qui a déjà un compte (FEAT-020-Q16 : un avis au lieu d'un code, la même réponse) : la phrase « Cette adresse a déjà un compte DJAFAT… » ne paraît jamais, l'étape du code s'ouvre et tout code est refusé.                                                                                                                                  | La spec v1 supposait un 409 `EMAIL_ALREADY_USED` ; lu dans `registration.service.ts`.                                              | SPEC-047-01 v2 (R5, SC04) ; l'essai suit le vrai comportement. La phrase reste dans `signupRefusal`, défensive.                                                                                                                                                                                        |
| 5   | note             | `apps/admin/src/app/admin/security/page.tsx`            | Le champ du code des actions protégées (« Confirmer ») est un champ simple de toute la largeur, quand la désactivation a les six cases.                                                                                                                                                                                                                                             | Préexistant (capture « actuel » FEAT-047-VIS06) ; hors du périmètre (F-36).                                                        | Aucune ici ; à reprendre avec la console si l'utilisateur le veut.                                                                                                                                                                                                                                     |
| 6   | note             | `apps/admin/src/app/signup/page.tsx` (après « E-mail ») | Un espace plus grand sous « E-mail » : `FieldSuggestion` garde sa place, vide, dans la pile.                                                                                                                                                                                                                                                                                        | La connexion fait de même (préexistant) ; cohérent.                                                                                | Aucune.                                                                                                                                                                                                                                                                                                |
| 7   | note             | SPEC-047-07 R5                                          | La fiche d'une demande (`/admin/applications/courier/<id>`, `/restaurant/<id>`) n'est pas mesurée : la base d'essai n'en a pas.                                                                                                                                                                                                                                                     | R5 le prévoit.                                                                                                                     | Non vérifié, dit dans `pr.md`.                                                                                                                                                                                                                                                                         |
| 8   | note             | SPEC-047-08                                             | Relu : F-88 et F-36 cochées (« FEAT-047, 0.54.0 »), F-34 « Attend B-22 », F-82 dit la bannière de la console, B-98 après B-29 « → R-22 » ; R-21 et R-23 cochées, R-22 « Attend B-98 », R-25 la console admin faite, le tableau « 6 Console admin — Fait, sauf R-22 (attend B-98) » ; 0.54.0 dans `package.json` et `docs/ROADMAP.md`.                                               | SC01 à SC03 (`evidence: review`) ; R5 : rien d'autre n'a changé dans ces documents.                                                | Aucune ; le même commit les portera (la version et le journal avec le code).                                                                                                                                                                                                                           |

Axes couverts :

- **Exactitude contre les specs** : chaque scénario relu contre son essai ; les écarts sont devenus des notes v2
  (SPEC-047-01 : le titre `h2`, le focus dans les cases, l'adresse prise ; 03 : SC03 et SC05 au banc ; 05 : SC05 dans
  `admin-security` ; 07 : la fenêtre du code mesurée dans le parcours des commandes, les boîtes déclarées, les mots
  invisibles, les deux coupures).
- **Régressions** : le parcours entier (site, livreur, restaurant, commandes) passe ; `AppShell` ne change rien sans
  `search` ni `banner` (la console restaurant inchangée, testé).
- **Sens des dépendances et responsabilités** : la logique dans `apps/admin/src/lib` (testée sans navigateur), les
  pages présentent ; le SDK n'emballe que des routes qui existent (`mfaDisable`, `logoutAll`, `closeSession`) ; rien
  dans `apps/api`, le worker, Prisma, `packages/core` ou `packages/types`.
- **Sécurité** : l'inscription ferme la session qu'elle ouvre avec le jeton de cette session seulement (SC07, testé ;
  au banc, le renouvellement de ce jeton refusé, 401) ; elle ne touche pas à une session de la console déjà gardée ;
  elle ne distingue pas une adresse prise (FEAT-020-Q16 respectée). La désactivation demande toujours un code frais.
  « Se déconnecter de tous les appareils » ne garde que le jeton d'appareil. Le support ne lit jamais l'état de la
  double authentification (403). Aucun secret ; le réglage du banc ne vise que sa base jetable.
- **Les essais testent la spec** : ils lisent les phrases de la spec, comptent les demandes envoyées, mesurent les
  places à l'écran, lisent le serveur (la double authentification, les rôles, la session fermée).
- **Abstractions** : `createdParts` existe pour la mise en page (deux coupures) ; rien d'autre de nouveau qui ne
  serve qu'une fois.
- **Visuel et accessibilité** : vingt captures d'exécution ouvertes une à une (320, 390, 1366 px), deux défauts
  corrigés (constat 2) ; focus, `aria-live`, `aria-activedescendant`, `aria-keyshortcuts` vérifiés au banc.

## 3. Verdict

**Prêt pour la PR.** Aucun constat bloquant ou majeur ouvert : le majeur (le budget des codes sur la CI Linux) est
corrigé et vérifié, les mineurs corrigés. Limites : la revue est celle de l'auteur, sans relecteur neuf ; la CI Linux
et Windows ne tournera qu'à l'envoi ; R-22 attend B-98, F-34 attend B-22, les commandes de Ctrl K attendent B-21 ; la
fiche d'une demande n'est pas mesurée ; aucun vrai téléphone.

### Après la revue

`pnpm verify:fast` après l'écriture de ce fichier, de `pr.md` et de `progress.md` : voir `pr.md`.
