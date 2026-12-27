# feat(mobile): version 0.53.0, l'application livreur finie avec le plan de suivi (FEAT-046)

<!--
Contenu de PR préparé par /feature-pr ; envoyé avec l'accord de l'utilisateur du 27 déc. Dans le même
commit que le code : la version 0.53.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md` ; F-86 et F-81
(pour le front) cochés dans `docs/PLAN-DE-SUIVI.md`, B-96 et B-97 pour le propriétaire ; R-20 cochée dans
`docs/REFONTE-CE-QUI-RESTE.md`. Les synchronisations de `docs_2/` S-125 (`6324c7d`) et S-126
sont sur la branche, chacune dans son propre commit.
-->

## Objectif

FEAT-046 — finir l'application livreur (`apps/courier`) avec ce que le plan de suivi y prévoit et ce que l'API permet
déjà, deuxième portail après le site : on devient livreur dans l'application, plus sur le site (F-86, chaque portail sa
connexion et son inscription, FEAT-045-Q36) ; l'écran reste allumé pendant le travail (R-20) ; sans réseau, l'écran et
l'interrupteur restent et une bannière le dit (FEAT-045-Q21, F-82) ; la version web est compressée à la construction
(F-81) ; les écrans du livreur mesurés aux 7 tailles (R-25). Les réponses de l'utilisateur à une série de quatre
questions (26 déc.) valent confirmation du document.

## Avant / après

|                                            | Avant (`main`)                                                                    | Après                                                                                                                                                                                                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| « Pas encore de compte ? Devenir livreur » | Ouvrait le site (`/compte`) dans un autre onglet                                  | L'inscription de l'application, en deux étapes (« Vous », puis véhicule, quartier, date de naissance, conditions), le code reçu par e-mail, « Compte livreur créé » et « Compléter mon dossier », puis le dossier               |
| Un compte qui n'a pas le rôle livreur      | « Ce compte n'est pas enregistré comme livreur DJAFAT. », la session refusée      | « Devenir livreur avec ce compte » : l'adresse e-mail et le nom s'il en manque, « Votre activité », « Devenir livreur » ; rien d'écrit sur l'appareil avant la fin ; « Annuler » ferme la session sur le serveur                |
| Le site                                    | Le formulaire du livreur dans « Créer un compte » et « Mon profil »               | Retiré ; ses anciens liens ouvrent l'inscription du client                                                                                                                                                                      |
| L'écran pendant le travail                 | S'éteignait selon les réglages du téléphone                                       | Allumé de « En ligne » à « Hors ligne », offre et course comprises ; rendu hors ligne et à la déconnexion ; la phrase de l'accueil le dit                                                                                       |
| Sans réseau                                | « En ligne » qui échoue : l'écran « Connexion au serveur impossible. »            | L'accueil et l'interrupteur gardés, la phrase sous l'interrupteur, les tuiles avec leurs chiffres ; « Hors connexion : aucune course ne peut vous arriver. » en haut de chaque écran connecté, puis « De nouveau en ligne » 3 s |
| La version web                             | Compressée à la volée par Caddy : le fichier principal en 372 031 octets          | Brotli 11 et zstd 19 à la construction : 309 737 octets en 0.53.1, envoyés tels quels par le banc (309 673 reçus en 0.53.0) ; la ligne de la production au propriétaire (B-96)                                                  |
| Une fenêtre d'ordinateur                   | La connexion enfermée dans la colonne de 480 px                                   | La connexion et l'inscription sur toute la fenêtre, la photo à côté dès 905 px ; l'étape et ce qui est tapé gardés quand la fenêtre passe 905 px                                                                                |
| Lecteurs d'écran                           | Le focus perdu au changement d'étape ; l'onglet ouvert non dit dans le navigateur | Le titre de l'étape qui s'ouvre prend le focus, un choix à corriger aussi ; `aria-selected` sur les onglets ; « Afficher / Masquer » de 44 px                                                                                   |

## Specs et critères couverts

`node scripts/pipeline/check-specs.mjs --matrix FEAT-046` : 0 erreur, 49 scénarios ; 48 prouvés par des tests,
SPEC-046-04-SC07 à la main (l'écran allumé sur un vrai téléphone Android, avec F-50).

| Critère                      | Spec (version)              | Scénario         | Preuve                                                                                                                             |
| ---------------------------- | --------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC01 | `scripts/e2e/browser/courier-signup.spec.mjs`                                                                                      |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC02 | `scripts/e2e/browser/courier-signup.spec.mjs`                                                                                      |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC03 | `apps/courier/lib/signup.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC01, FEAT-046-AC03 | SPEC-046-01@3 (implemented) | SPEC-046-01-SC04 | `apps/courier/lib/signup.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC05 | `scripts/e2e/browser/courier-signup.spec.mjs`                                                                                      |
| FEAT-046-AC03                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC06 | `apps/courier/lib/signup.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC03                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC07 | `scripts/e2e/browser/courier-signup.spec.mjs`                                                                                      |
| FEAT-046-AC03                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC08 | `scripts/e2e/browser/courier-signup.spec.mjs`                                                                                      |
| FEAT-046-AC03                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC09 | `scripts/e2e/browser/courier-signup.spec.mjs`                                                                                      |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC10 | `apps/courier/lib/signup.spec.ts`                                                                                                  |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC11 | `apps/courier/lib/signup.spec.ts`                                                                                                  |
| FEAT-046-AC01                | SPEC-046-01@3 (implemented) | SPEC-046-01-SC12 | `scripts/e2e/browser/courier-app.spec.mjs`                                                                                         |
| FEAT-046-AC02                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC01 | `apps/courier/lib/become.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC02                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC02 | `apps/courier/lib/become.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC02                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC03 | `apps/courier/lib/team-login.spec.ts`<br>`packages/sdk/src/team-login.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`    |
| FEAT-046-AC02                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC04 | `apps/courier/lib/held-session.spec.ts`<br>`apps/courier/lib/team-login.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`  |
| FEAT-046-AC03                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC05 | `apps/courier/lib/become.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC03                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC06 | `apps/courier/lib/become.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC03                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC07 | `apps/courier/lib/become.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC03                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC08 | `apps/courier/lib/become.spec.ts`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                                 |
| FEAT-046-AC02                | SPEC-046-02@3 (implemented) | SPEC-046-02-SC09 | `apps/courier/lib/become.spec.ts`                                                                                                  |
| FEAT-046-AC04                | SPEC-046-03@2 (implemented) | SPEC-046-03-SC01 | `apps/web/src/app/compte/CompteHub.spec.tsx`<br>`apps/web/src/components/account/Steps.spec.tsx`                                   |
| FEAT-046-AC04                | SPEC-046-03@2 (implemented) | SPEC-046-03-SC02 | `apps/web/src/app/compte/CompteHub.spec.tsx`                                                                                       |
| FEAT-046-AC04                | SPEC-046-03@2 (implemented) | SPEC-046-03-SC03 | `apps/web/src/app/profil/Profil.spec.tsx`                                                                                          |
| FEAT-046-AC04                | SPEC-046-03@2 (implemented) | SPEC-046-03-SC04 | `apps/web/src/app/compte/CompteHub.spec.tsx`                                                                                       |
| FEAT-046-AC04                | SPEC-046-03@2 (implemented) | SPEC-046-03-SC05 | `apps/web/src/lib/signin-invariants.spec.ts`                                                                                       |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC01 | `apps/courier/lib/screen-keeper.spec.ts`<br>`scripts/e2e/browser/courier-app.spec.mjs`                                             |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC02 | `apps/courier/lib/screen-keeper.spec.ts`                                                                                           |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC03 | `apps/courier/lib/screen-keeper.spec.ts`                                                                                           |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC04 | `apps/courier/lib/screen-keeper.spec.ts`<br>`scripts/e2e/browser/courier-app.spec.mjs`                                             |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC05 | `apps/courier/lib/screen-keeper.spec.ts`<br>`scripts/e2e/browser/courier-app.spec.mjs`                                             |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC06 | `apps/courier/lib/home.spec.ts`<br>`scripts/e2e/browser/courier-app.spec.mjs`                                                      |
| FEAT-046-AC05                | SPEC-046-04@2 (implemented) | SPEC-046-04-SC07 | _manual_                                                                                                                           |
| FEAT-046-AC06                | SPEC-046-05@1 (implemented) | SPEC-046-05-SC01 | `apps/courier/lib/home.spec.ts`<br>`scripts/e2e/browser/courier-app.spec.mjs`                                                      |
| FEAT-046-AC06                | SPEC-046-05@1 (implemented) | SPEC-046-05-SC02 | `apps/courier/lib/home.spec.ts`                                                                                                    |
| FEAT-046-AC07                | SPEC-046-05@1 (implemented) | SPEC-046-05-SC03 | `scripts/e2e/browser/courier-app.spec.mjs`                                                                                         |
| FEAT-046-AC07                | SPEC-046-05@1 (implemented) | SPEC-046-05-SC04 | `scripts/e2e/browser/courier-app.spec.mjs`                                                                                         |
| FEAT-046-AC07                | SPEC-046-05@1 (implemented) | SPEC-046-05-SC05 | `apps/web/src/components/site/OfflineBanner.spec.tsx`<br>`apps/web/src/lib/api.spec.ts`<br>`packages/sdk/src/connectivity.spec.ts` |
| FEAT-046-AC07                | SPEC-046-05@1 (implemented) | SPEC-046-05-SC06 | `packages/sdk/src/connectivity.spec.ts`                                                                                            |
| FEAT-046-AC08                | SPEC-046-06@1 (implemented) | SPEC-046-06-SC01 | `apps/courier/scripts/precompress.spec.mjs`                                                                                        |
| FEAT-046-AC08                | SPEC-046-06@1 (implemented) | SPEC-046-06-SC02 | `apps/courier/scripts/precompress.spec.mjs`                                                                                        |
| FEAT-046-AC08                | SPEC-046-06@1 (implemented) | SPEC-046-06-SC03 | `scripts/e2e/browser/served-like-production.spec.mjs`                                                                              |
| FEAT-046-AC08                | SPEC-046-06@1 (implemented) | SPEC-046-06-SC04 | `scripts/e2e/browser/served-like-production.spec.mjs`                                                                              |
| FEAT-046-AC08                | SPEC-046-06@1 (implemented) | SPEC-046-06-SC05 | `apps/courier/scripts/precompress.spec.mjs`                                                                                        |
| FEAT-046-AC08                | SPEC-046-06@1 (implemented) | SPEC-046-06-SC06 | `apps/courier/scripts/precompress.spec.mjs`                                                                                        |
| FEAT-046-AC09                | SPEC-046-07@2 (implemented) | SPEC-046-07-SC01 | `scripts/e2e/browser/courier-app.spec.mjs`                                                                                         |
| FEAT-046-AC09                | SPEC-046-07@2 (implemented) | SPEC-046-07-SC02 | `scripts/e2e/browser/courier-app.spec.mjs`                                                                                         |
| FEAT-046-AC09                | SPEC-046-07@2 (implemented) | SPEC-046-07-SC03 | `scripts/e2e/browser/courier-app.spec.mjs`<br>`scripts/e2e/browser/courier-signup.spec.mjs`                                        |
| FEAT-046-AC09                | SPEC-046-07@2 (implemented) | SPEC-046-07-SC04 | `scripts/e2e/browser/courier-app.spec.mjs`                                                                                         |

## Changements d'architecture

- `packages/sdk` : `TeamSessionKeeper` gagne un point d'entrée facultatif qui reçoit la session refusée (`holdDenied`,
  les consoles inchangées) ; la surveillance de la connexion déplacée du site (`connectivity.ts`, noms préfixés
  `CONNECTIVITY_`) ; `app-links.ts` inchangé pour la console restaurant.
- `packages/tokens` : l'icône `check` (copiée de Lucide 1.73.0, vérifiée contre `lucide`).
- `apps/courier/lib` (logique client, nouveaux) : `signup.ts`, `become.ts`, `held-session.ts` (la session gardée en
  mémoire), `screen-keeper.ts`, `keep-awake(.web).ts`, `connectivity.ts`, `take-focus(.web).ts` ; changés :
  `home.ts` (`afterFailedRead`), `courier-live.tsx`, `api.ts` (`createHeldClient`), `auth-storage.ts`.
- Écrans et composants : `app/(auth)/signup.tsx` (nouveau), `login.tsx`, `app/(app)/_layout.tsx` (la colonne de
  480 px et la bannière), `app/_layout.tsx` ; `AuthFrame`, `CourierDetailsFields`, `EmailCodeStep`, `AccountCreated`,
  `BecomeCourier`, `OfflineBanner` (nouveaux) ; `StepBar`, `CourierTabBar`.
- Construction : `scripts/precompress.mjs` (nouveau, avec son test), `scripts/build-web.mjs` ; une dépendance de
  l'application, `expo-keep-awake` (`~14.1.4`, la version du SDK Expo 53).
- Le site : le formulaire du livreur retiré (`account.ts`, `RegisterPanel`, `SignupDone`, `WorkSection`, les pages
  `compte` et `profil`, `api.ts`) ; `connectivity.ts` parti dans le SDK.
- Banc : `run.mjs` (le bloc de l'application livreur sert les copies), `support.mjs`, `served-like-production`,
  `network-cut` ; `courier-app.spec.mjs` et `courier-signup.spec.mjs` (nouveaux).
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `infra/`, les consoles ni
  l'application Expo du client.
- Specs d'autres features : une note datée sur chaque règle ou scénario changé, leurs briefs réépinglés (SPEC-021-02
  v4, 021-04 v2, 022-01 v5, 022-02 v5, 022-08 v8, 023-05 v4, 026-04 v4, 027-01 v3, 029-01 v4, 029-03 v3, 029-04 v5,
  033-01 v2, 040-01 v2, 042-03 v3, 042-04 v2, 044-05 v4, 045-01 v4, 045-05 v4). Celles de FEAT-046 : SPEC-046-01 v3,
  02 v3, 03 v2, 04 v2, 05 v1, 06 v1, 07 v2, toutes `implemented`.
- Baselines : aucune entrée ajoutée ni retirée (architecture, audit, échecs connus, hygiène).

## Vérifications exécutées

Sur `9601d7b` (0.53.1), tout commité : la branche à jour de `main` (`bb7123e` : la feature, `d8ac35a`, et `main`
fusionné, `d88b5e2`, la PR #78 du propriétaire, 0.52.2) et les deux correctifs que la première CI de cette PR a
demandés (ci-dessous).

`node scripts/pipeline/verify.mjs --full` — 2026-12-27, de 04:26 à 04:33 UTC (`verification.md`, `review.md`
section 1) :

| Classement        | Vérifications                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pass (13)         | `format`, `specs`, `hygiene`, `arch`, `pipeline-tooling`, `prisma`, `typecheck` (24/24), `lint` (24/24), `test` (24/24), `build` (16/16), `audit`, `test:int` (73 s), `e2e` (286 s, sur sa propre base) |
| nouvel échec      | aucun                                                                                                                                                                                                   |
| échec préexistant | aucun                                                                                                                                                                                                   |
| sauté             | aucun                                                                                                                                                                                                   |
| indisponible      | aucun                                                                                                                                                                                                   |

La première CI de cette PR, sur `bb10629` (0.53.0), avait deux **nouveaux échecs, de cette branche**, corrigés en
0.53.1 sans changer de test (le détail dans `review.md`, section 1) :

- Windows, « Unit tests » : `apps/courier/scripts/precompress.spec.mjs` ne se chargeait pas (« SyntaxError: Invalid
  or unexpected token »). La ligne `#!/usr/bin/env node` du script, que Vitest n'enlève pas avec les fins de ligne
  CRLF de Windows, part (`729ce82`).
- Linux, le parcours dans un navigateur : SPEC-046-07-SC01, le champ du téléphone de « Vous » sortait d'une fenêtre
  de 320 px (de 77 à 343 px), les polices de Linux étant plus larges que celles de macOS. La case de `PhoneInput` peut
  maintenant rétrécir (`minWidth: 0`, `9601d7b`) ; avec une police plus large forcée (Verdana), plus rien ne dépasse
  aux 7 tailles sur la connexion et « Vous ».

Les passages d'avant ne valent plus : le 27 déc., sur `729ce82` (04:12–04:19 UTC), sur `bb7123e` (03:46–03:53) et
sur le travail non commité (02:10–02:17), 13 sur 13 chacun ; le 26 déc., avant les corrections de la revue, `test:int` en nouvel échec : un fichier d'intégration que la branche ne
touche pas a tiré au hasard le numéro fixe d'un autre (B-97, `review.md`).

En plus :

- `pnpm verify:fast` avant chacun des deux correctifs : les 7 vérifications passent.
- Les tests unitaires des paquets touchés : l'application livreur 154 (27 fichiers), le SDK 167 (21), le site 634
  (70), `tokens` 27 (4), `ui` 175 (39). La fusion de `main` n'y touche pas.
- Le banc de développement (la construction de production derrière Caddy, base neuve, fournisseurs simulés) :
  `courier-app`, `courier-signup`, `network-cut`, `served-like-production`, 23 sur 23 ; les vérifications ajoutées
  après la revue vues en échec sur `main` et sur une construction sans les corrections (`review.md`).
- `node --test scripts/e2e/browser/run.test.mjs`, le test du lanceur venu de la PR #78, que ni `verify` ni la CI ne
  lancent : 3 passent, 1 sauté (Windows seulement), 1 échoue sous macOS, de même avec les fichiers de `main` (voir
  « Échecs préexistants »).
- `pnpm check:audit` : l'étape `audit` de ce passage, le même script, sans alerte hors de la liste acceptée.
- `gitleaks` 8.24.3, comme la tâche de la CI (`--no-merges --first-parent`, du premier commit de la branche à sa
  tête) : aucune fuite sur `6324c7d` et `d8ac35a` ; repassé sur tous les commits avant l'envoi, le résultat à la fin
  de cette description.

## Captures

Dans `assets/` : 7 captures de `main` (`actuel-*.png`, VIS01 à VIS07) et 15 de la branche (`exec-*.png`), chacune
ouverte et comparée (`progress.md`, « Captures ») — la connexion à 390, 320 et 1366 px, les deux étapes de
l'inscription (vide, puis remplie : la coche dessinée), le code, « Compte livreur créé », les deux « Devenir livreur
avec ce compte », l'ancien lien du site, l'accueil en ligne, puis sans réseau et « De nouveau en ligne ».

## Échecs préexistants

Aucun dans `scripts/pipeline/baselines/known-failures.json` (vide). Hors de cette branche, sur `main` :

- La CI de `d88b5e2` (run `52020499696`) a échoué sur `scripts/e2e/browser/restaurant-page.spec.mjs:129`
  (SPEC-041-01-SC01, SC02 : « Plats » sans `aria-current` après la molette), un test du site que la branche ne touche
  pas ; le même arbre passait 20 minutes plus tôt dans la CI de la PR #78, et ce test passe ici dans `verify --full`.
  Un test instable (`docs_2`, `TEST-18`) : si la CI de cette PR le rencontre, seul ce travail est relancé, sans
  changer le test.
- `scripts/e2e/browser/run.test.mjs` échoue sous macOS sur sa comparaison des dossiers : l'enfant renvoie
  `/private/var/folders/…`, le test attend `/var/folders/…` (`os.tmpdir()`, un lien sous macOS) ; sous Linux et
  Windows les deux chemins sont les mêmes. Pour le propriétaire (`docs_2`, `TEST-19`).

## Risques, exceptions, migrations, limites

- **Android pas encore essayé** : la nouvelle construction de l'application (F-50) porte le module natif de l'écran
  allumé. À vérifier à la main avec elle : SPEC-046-04-SC07 (l'écran allumé), le bouton « Retour » d'Android
  (SPEC-046-01 R8, SPEC-046-02 R8), l'ordre de lecture de TalkBack (Q38) et la taille de « Afficher / Masquer ».
- **B-96** (propriétaire) : tant que le `Caddyfile` de la production n'a pas `precompressed br zstd`, Caddy compresse à
  la volée, comme aujourd'hui ; rien ne casse.
- **B-97** (propriétaire, P3) : les numéros tirés au hasard par trois fichiers d'intégration peuvent tomber sur les
  numéros fixes ; vu une fois le 26 déc. (`admin-rbac`, 409 `PHONE_NOT_CONFIRMED`), repassé seul sans échec.
- La session gardée de « Devenir livreur » ne vit qu'en mémoire : l'application fermée au milieu ne garde rien, et la
  session vit sur le serveur jusqu'à sa fin (Q31).
- La PR #78 du propriétaire est dans `main` (0.52.2) et dans cette branche (`bb7123e`) : `scripts/e2e/browser/run.mjs`
  fusionné seul (ses changements et le bloc du livreur) ; la version (0.53.0) et le journal (0.53.0 puis 0.52.2)
  résolus à la main.
- **Les polices** : la mesure des tailles (R-25) dépend des polices du système ; la CI Linux a vu un dépassement que
  macOS ne montrait pas (corrigé ci-dessus). Sur un téléphone Android (Roboto), à revoir avec F-50.
- Q30 (le choix du type de compte dans l'application Expo du client) reste ouverte, hors de cette feature.
- Migrations : aucune ; aucune route nouvelle.
