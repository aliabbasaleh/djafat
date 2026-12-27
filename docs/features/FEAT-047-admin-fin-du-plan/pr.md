# feat(mobile): version 0.54.0, la console admin finie avec le plan de suivi (FEAT-047)

<!--
Contenu de PR préparé par /feature-pr ; rien n'est envoyé sans l'accord de l'utilisateur. Dans le même commit que le
code : la version 0.54.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md` ; F-88 et F-36 cochées dans
`docs/PLAN-DE-SUIVI.md`, F-34 « Attend B-22 », B-98 pour le propriétaire ; R-21 et R-23 cochées dans
`docs/REFONTE-CE-QUI-RESTE.md`, R-22 « Attend B-98 ». La synchronisation de `docs_2/` S-128 est sur la branche, dans
son propre commit, avant celui-ci.
-->

## Objectif

FEAT-047 — finir la console admin (`apps/admin`) avec ce que le plan de suivi y prévoit et ce que l'API permet déjà,
troisième portail après le site et l'application livreur : l'équipe crée son compte dans la console (F-88, chaque
portail sa connexion et son inscription) ; « Sécurité » pour toute l'équipe, avec « Se déconnecter de tous les
appareils » et la désactivation de la double authentification (F-36) ; « Panier moyen » et « Livreurs en ligne » sur
l'accueil (R-21) ; Ctrl K (R-23) ; une bannière hors connexion (F-82, la part de l'écran) ; chaque page mesurée aux 7
tailles (R-25). Les réponses de l'utilisateur à une série de quatre questions (27 déc.) valent confirmation du
document : l'inscription dans la console, F-36 en entier, R-22 plus tard avec un tri du serveur (B-98), la bannière.

## Avant / après

|                                   | Avant (`main`)                                                           | Après                                                                                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Créer un compte de l'équipe       | Impossible dans la console : un compte fait ailleurs, puis un rôle donné | « Pas encore de compte ? Créer un compte » : le formulaire, le code par e-mail, « Compte créé » et le numéro à donner à un administrateur ; aucune session gardée, l'appareil retenu |
| Un compte sans rôle de l'équipe   | « … n'a pas accès … », l'écran du code et « Vérifier » restaient         | « Ce compte n’a pas accès à l’administration DJAFAT. Pour l’obtenir, un administrateur doit lui donner un rôle. », de retour au formulaire, l'adresse gardée                         |
| « Utilisateurs », « 66 00 00 01 » | Rien trouvé (les espaces partaient au serveur)                           | Le compte trouvé (« 66000001 » envoyé)                                                                                                                                               |
| « Sécurité »                      | Admins et super admins ; la double authentification seulement            | Toute l'équipe : « Vos sessions » et « Se déconnecter de tous les appareils » (le support n'a que cela) ; « Désactiver la double authentification » avec un code frais               |
| L'accueil                         | Quatre chiffres du jour                                                  | Six : « Panier moyen » et « Livreurs en ligne » (« dont N en course ») ajoutés ; trois par ligne sur un ordinateur, deux sur un téléphone ; six tuiles pendant le chargement         |
| Chercher                          | Page par page                                                            | Ctrl K (⌘ K) ou « Rechercher » (admins) : cinq utilisateurs et cinq restaurants au plus, au clavier ; un restaurant ouvre sa liste filtrée                                           |
| Sans réseau                       | « Connexion au serveur impossible » dans la page seulement               | Une bannière en haut de chaque page de la console connectée, « De nouveau en ligne » au retour ; rien n'est rejoué ; la connexion et l'inscription gardent leur phrase               |
| Les largeurs                      | Mesurées à la main                                                       | `pnpm test:e2e` mesure la connexion, l'inscription, chaque page et les fenêtres aux 7 tailles ; un tableau dans sa boîte qui défile compte comme sa boîte                            |

## Specs et critères couverts

`node scripts/pipeline/check-specs.mjs --matrix FEAT-047` : 0 erreur, 40 scénarios ; 37 prouvés par des tests, les
3 de SPEC-047-08 par la revue (`review.md`, constat 8). Les dix critères FEAT-047-AC01 à AC10 couverts.

| Spec                        | Version | Scénarios | Preuve                                                                                   |
| --------------------------- | ------- | --------- | ---------------------------------------------------------------------------------------- |
| SPEC-047-01 S'inscrire      | v2      | SC01–SC07 | `signup.spec.ts`, `auth.spec.ts` (SDK), `admin-signup.spec.mjs`                          |
| SPEC-047-02 Le refus, le n° | v1      | SC01–SC04 | `team-login.spec.ts`, `search.spec.ts`, `admin-signup.spec.mjs`, `admin-pages.spec.mjs`  |
| SPEC-047-03 Sécurité        | v2      | SC01–SC06 | `admin-nav.spec.ts`, `security.spec.ts`, `auth.spec.ts`, `admin-security.spec.mjs`       |
| SPEC-047-04 L'accueil       | v1      | SC01–SC04 | `home.spec.ts`, `admin-pages.spec.mjs`                                                   |
| SPEC-047-05 Ctrl K          | v2      | SC01–SC06 | `search.spec.ts`, `AppShell.spec.tsx`, `admin-pages.spec.mjs`, `admin-security.spec.mjs` |
| SPEC-047-06 La bannière     | v1      | SC01–SC05 | `AppShell.spec.tsx`, `api.spec.ts`, `admin-pages.spec.mjs`, `admin-signup.spec.mjs`      |
| SPEC-047-07 Les largeurs    | v2      | SC01–SC05 | `admin-pages.spec.mjs`, `admin-signup.spec.mjs`, `order-journey.spec.mjs`                |
| SPEC-047-08 Les documents   | v1      | SC01–SC03 | revue                                                                                    |

Specs d'autres features, une note datée et leur brief réépinglé : SPEC-021-03 v2 (la phrase du refus), SPEC-026-03
v3 et SPEC-034-01 v3 (« Sécurité » pour toute l'équipe), SPEC-046-07 v3 (l'option `scrollingFrames`).

## Changements d'architecture

- `packages/sdk` : `auth.mfaDisable`, `auth.logoutAll`, `auth.closeSession(accessToken)` (la session présentée, jamais
  celle que l'app garde ; ne jette jamais), sur des routes qui existent.
- `packages/ui` : `AppShell` gagne `search` (le bouton « Rechercher » et son raccourci, dans la barre du haut et le
  menu) et `banner` (sous la barre du haut, en haut de la colonne du contenu) ; sans eux, rien ne change (la console
  restaurant).
- `apps/admin/src/lib` (logique, testée) : `signup.ts`, `search.ts`, `security.ts` (nouveaux) ; `home.ts`,
  `admin-nav.ts`, `auth-storage.ts`, `api.ts` (une demande sans réponse prévient la surveillance de la connexion).
- Écrans : `app/signup` (nouveau), `login`, `admin/layout.tsx`, `admin/page.tsx`, `admin/security`, `admin/users`,
  `admin/restaurants` (`?recherche=`) ; `components/SearchDialog`, `components/OfflineBanner` (nouveaux).
- Banc : `support.mjs` (`overflowing(page, { scrollingFrames })`, les mots invisibles laissés de côté,
  `measureInPlace`), `run.mjs` (le budget des codes par réseau de la base du banc, constat 1 de la revue),
  `order-journey.spec.mjs` (la liste, le panneau et la fenêtre du code aux 7 tailles) ; `admin-pages.spec.mjs`,
  `admin-security.spec.mjs`, `admin-signup.spec.mjs` (nouveaux).
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `infra/`, le site,
  l'application livreur, la console restaurant ni l'application Expo du client.
- Baselines : aucune entrée ajoutée ni retirée (architecture, audit, échecs connus, hygiène).

## Vérifications exécutées

`verify --full` sur le code final (`7b0484a` + la branche, rien de commité encore), 2026-12-27 10:07 UTC :

| Vérification                                                        | Résultat                              |
| ------------------------------------------------------------------- | ------------------------------------- |
| format, specs, hygiene, arch, pipeline-tooling, prisma              | ✅ pass                               |
| typecheck, lint, test                                               | ✅ pass (24/24 chacun)                |
| build                                                               | ✅ pass (16/16)                       |
| audit                                                               | ✅ pass (rien au-delà de la baseline) |
| test:int                                                            | ✅ pass (73 s)                        |
| e2e (le parcours du navigateur entier, les trois fichiers nouveaux) | ✅ pass (443 s)                       |

Classement : 13 sur 13 passent ; aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Hors
`verify` : `run.test.mjs` 3 réussis, 1 échec préexistant (`TEST-19`, macOS), 1 sauté (Windows) ; la console mesurée
avec Verdana forcée (la largeur des polices Linux) : rien ne dépasse. `pnpm verify:fast` après les derniers
documents : 7 sur 7.

## Captures

Vingt captures d'exécution dans `assets/` (`exec-*.png`, 320, 390 et 1366 px), ouvertes une à une ; les sept
« actuel » (FEAT-047-VIS01 à VIS07) en regard : la connexion et son lien, l'inscription (vide, ses problèmes, le
code, « Compte créé »), le refus, l'accueil, la recherche, « Sécurité » (le code pas activé, activé, la
désactivation, la confirmation des sessions), « Utilisateurs » et « 66 00 00 01 », la bannière à 390 et 1366 px.

## Échecs préexistants

Aucun dans `verify`. `TEST-19` (le test du lanceur du banc échoue sous macOS) n'est lancé par aucune vérification.

## Risques, exceptions, migrations, limites

- Le banc seulement : la base jetable du parcours permet 200 codes par heure et par réseau (30 en production), le
  parcours en demandant 34 ; le budget par numéro reste celui de la production. Le serveur et ses réglages ne
  changent pas.
- Pas de relecteur neuf (aucune orchestration dans cette session) : la revue est celle de l'auteur.
- R-22 (trier les listes) attend B-98 (nouvelle, pour le propriétaire) ; F-34 attend B-22 ; les commandes dans Ctrl K
  attendent B-21.
- Non vérifié : la fiche d'une demande aux 7 tailles (la base d'essai n'en a pas, SPEC-047-07 R5) ; un vrai téléphone.
- Aucune migration.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
