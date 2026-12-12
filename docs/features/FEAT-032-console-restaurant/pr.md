# feat(restaurant): phase 4 console — order tabs, ringing, pause, dish panel, hours, statement

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. Rien n'est commité ni poussé tant que l'utilisateur ne le demande pas.
-->

## Objectif

FEAT-032 — que la cuisine voie et traite ses commandes sans rien manquer sur un téléphone, une tablette ou un
ordinateur, mette le restaurant en pause d'un geste, et tienne son menu, ses horaires et son relevé sans aide (phase 4
de la refonte de l'interface).

## Avant / après

|            | Avant (0.36.0)                                                 | Après                                                                                                                                             |
| ---------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tableau    | quatre colonnes empilées sous `lg` (page de 2 292 px à 390 px) | quatre onglets avec leur nombre sous 905 px (cartes par deux dès 600 px), colonnes dès 905 px ; « Bonjour » retiré                                |
| Carte      | badge d'étape, « Il y a N min »                                | numéro sur une ligne, plats et options, total, action de l'étape ; en préparation « N / T min », orange à 80 %, rouge « En retard de N−T min »    |
| Alerte     | un tintement, sur le tableau seulement                         | sonnerie toutes les 4 s tant qu'une commande attend, sur toutes les pages ; « Son activé / coupé », sa ligne, le premier toucher active le son    |
| Refus      | zone de texte facultative                                      | une raison obligatoire (Plat épuisé, Trop de commandes, Fermeture bientôt, Autre + texte) dans une fenêtre par le bas ou centrée                  |
| Pause      | bouton « Fermer maintenant » au Profil                         | interrupteur « Ouvert » en haut, question, rappel « Toujours en pause » après 30 min ; l'équipe ne peut pas (règle du serveur)                    |
| Menu       | cartes sans photo, fenêtre centrée avec « URL de l'image »     | liste avec photos et « Disponible / Épuisé », panneau du plat à droite (par le bas sur téléphone), photo envoyée tout de suite, groupes d'options |
| Horaires   | une plage par jour                                             | jusqu'à trois plages, « Copier sur tous les jours », messages de FEAT-029, « Heure de N’Djamena »                                                 |
| Relevé     | « En attente (pending) », « Disponible (available) »           | deux tuiles expliquées, commandes livrées du jour et de la semaine                                                                                |
| Historique | tableau à toutes les tailles                                   | une carte par commande sous 600 px                                                                                                                |
| Émojis     | 🔈 🔊 🧾 💰 ✅ ⏳ 📍 …                                         | aucun : icônes dessinées (test `lib/console-emoji.spec.ts`)                                                                                       |

## Specs et critères couverts

SPEC-032-01@2 (R8 : la connexion, FEAT-032-Q24), SPEC-032-02@2 (une phrase corrigée), SPEC-032-06@2 (plages de nuit et « toute la journée », FEAT-032-Q08 tranchée par l'utilisateur le 2026-12-11) et les autres @1, toutes `implemented` ; 53 scénarios, chacun
prouvé par un test ou par la vérification dans Chrome (`manual`, détaillée dans `progress.md`) ou la revue (`review`).

| Critère       | Spec (version)              | Scénario         | Preuve                                                                                    |
| ------------- | --------------------------- | ---------------- | ----------------------------------------------------------------------------------------- |
| FEAT-032-AC01 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC01 | `apps/restaurant/src/lib/board.spec.ts`<br>`packages/ui/src/navigation/Tabs.spec.tsx`     |
| FEAT-032-AC01 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC02 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC01 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC03 | _manual_                                                                                  |
| FEAT-032-AC01 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC04 | _manual_                                                                                  |
| FEAT-032-AC02 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC05 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC03 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC06 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC02 | SPEC-032-01@2 (implemented) | SPEC-032-01-SC07 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC04 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC01 | `apps/restaurant/src/lib/ring.spec.ts`                                                    |
| FEAT-032-AC04 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC02 | `apps/restaurant/src/lib/ring.spec.ts`                                                    |
| FEAT-032-AC04 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC03 | `apps/restaurant/src/lib/ring.spec.ts`                                                    |
| FEAT-032-AC04 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC04 | `apps/restaurant/src/lib/ring.spec.ts`                                                    |
| FEAT-032-AC05 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC05 | `apps/restaurant/src/lib/ring.spec.ts`                                                    |
| FEAT-032-AC04 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC06 | _manual_                                                                                  |
| FEAT-032-AC05 | SPEC-032-02@1 (implemented) | SPEC-032-02-SC07 | `apps/restaurant/src/lib/sound.spec.ts`                                                   |
| FEAT-032-AC06 | SPEC-032-03@1 (implemented) | SPEC-032-03-SC01 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC06 | SPEC-032-03@1 (implemented) | SPEC-032-03-SC02 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC06 | SPEC-032-03@1 (implemented) | SPEC-032-03-SC03 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC06 | SPEC-032-03@1 (implemented) | SPEC-032-03-SC04 | `apps/restaurant/src/lib/board.spec.ts`                                                   |
| FEAT-032-AC06 | SPEC-032-03@1 (implemented) | SPEC-032-03-SC05 | `packages/ui/src/overlay/AdaptiveDialog.spec.tsx`                                         |
| FEAT-032-AC07 | SPEC-032-04@1 (implemented) | SPEC-032-04-SC01 | `apps/restaurant/src/lib/pause.spec.ts`<br>`packages/ui/src/navigation/AppShell.spec.tsx` |
| FEAT-032-AC07 | SPEC-032-04@1 (implemented) | SPEC-032-04-SC02 | `apps/restaurant/src/lib/pause.spec.ts`<br>`packages/ui/src/navigation/AppShell.spec.tsx` |
| FEAT-032-AC07 | SPEC-032-04@1 (implemented) | SPEC-032-04-SC03 | `apps/restaurant/src/lib/pause.spec.ts`<br>`packages/ui/src/navigation/AppShell.spec.tsx` |
| FEAT-032-AC08 | SPEC-032-04@1 (implemented) | SPEC-032-04-SC04 | `apps/restaurant/src/lib/pause.spec.ts`                                                   |
| FEAT-032-AC07 | SPEC-032-04@1 (implemented) | SPEC-032-04-SC05 | `apps/restaurant/src/lib/pause.spec.ts`                                                   |
| FEAT-032-AC07 | SPEC-032-04@1 (implemented) | SPEC-032-04-SC06 | `apps/restaurant/src/lib/pause.spec.ts`                                                   |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC01 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC02 | `apps/restaurant/src/lib/menu.spec.ts`<br>`packages/sdk/src/restaurant.spec.ts`           |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC03 | _manual_                                                                                  |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC04 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC05 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC10 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC06 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC10 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC07 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC10 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC08 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC09 | _manual_                                                                                  |
| FEAT-032-AC09 | SPEC-032-05@1 (implemented) | SPEC-032-05-SC10 | `apps/restaurant/src/lib/menu.spec.ts`                                                    |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC01 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC02 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC03 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC04 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC05 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC06 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC07 | `apps/restaurant/src/lib/hours.spec.ts`                                                   |
| FEAT-032-AC11 | SPEC-032-06@1 (implemented) | SPEC-032-06-SC08 | _manual_                                                                                  |
| FEAT-032-AC12 | SPEC-032-07@1 (implemented) | SPEC-032-07-SC01 | `apps/restaurant/src/lib/wallet.spec.ts`                                                  |
| FEAT-032-AC12 | SPEC-032-07@1 (implemented) | SPEC-032-07-SC02 | `apps/restaurant/src/lib/wallet.spec.ts`                                                  |
| FEAT-032-AC12 | SPEC-032-07@1 (implemented) | SPEC-032-07-SC03 | `apps/restaurant/src/lib/wallet.spec.ts`                                                  |
| FEAT-032-AC12 | SPEC-032-07@1 (implemented) | SPEC-032-07-SC04 | `apps/restaurant/src/lib/wallet.spec.ts`                                                  |
| FEAT-032-AC13 | SPEC-032-08@1 (implemented) | SPEC-032-08-SC01 | _manual_                                                                                  |
| FEAT-032-AC13 | SPEC-032-08@1 (implemented) | SPEC-032-08-SC02 | `apps/restaurant/src/lib/console-emoji.spec.ts`                                           |
| FEAT-032-AC13 | SPEC-032-08@1 (implemented) | SPEC-032-08-SC03 | `packages/sdk/src/applications.spec.ts`                                                   |
| FEAT-032-AC14 | SPEC-032-08@1 (implemented) | SPEC-032-08-SC04 | _manual_                                                                                  |
| FEAT-032-AC14 | SPEC-032-08@1 (implemented) | SPEC-032-08-SC05 | _manual_                                                                                  |
| FEAT-032-AC15 | SPEC-032-08@1 (implemented) | SPEC-032-08-SC06 | _review_                                                                                  |

## Changements d'architecture

- **Interfaces seulement** : aucun fichier de `apps/api`, `apps/worker` ni `packages/core`, aucune migration (SPEC-032-08 R7).
- **Kit `@djafat/ui`** (présentation, sans IO) : `Tabs` (nombre, variante `segmented`, nom lu « Nouvelles, 2 commandes »),
  `AppShell` (l'état devient un interrupteur `role="switch"`), nouveaux `AdaptiveDialog` (par le bas sous 905 px, centrée
  au-dessus) et `useMediaQuery`/`WIDE_QUERY`, `Switch` `tone="success"` ; `useOverlay` garde le focus quand la page
  se redessine et laisse Échap/Tab à la seule fenêtre du dessus ; `@djafat/tokens` : 7 icônes Lucide.
- **Console** : logique cliente pure et testée dans `apps/restaurant/src/lib` (`board`, `ring`, `pause`, `menu`, `hours`,
  `wallet`, `sound`) ; le cadre (`layout.tsx`) lit la file une fois pour toutes les pages et la partage par
  `ConsoleContext` (FEAT-032-Q22) ; `ProductFormModal.tsx` retiré.
- **SDK** : `restaurantStatusLine` sans émoji (FEAT-022, SPEC-022-05 v7) ; aucune route nouvelle.
- Baseline : 5 avis de dépendances publiés depuis le 2026-12-07 contre un arbre inchangé, acceptés par l'utilisateur
  avec leur raison (commit `db52a98`, comme en 0.31.0 et 0.31.1).

## Vérifications exécutées

`verify --full` sur `db52a98` + modifications non commitées (le code de ce commit), 2026-12-12, base isolée
`djafat_s067`, Redis 11, fournisseurs simulés (`verification.md`) :

- **pass** : format, specs, hygiène, architecture, outillage, prisma, typecheck 24/24, lint 24/24, test 24/24,
  build 16/16, `audit` (aucun avis hors baseline), `test:int` (73 s).
- **indisponible** : `e2e` (pas de suite versionnée : le pilote en 19 étapes est un guide manuel, docs/36 §6.4).
- Aucun nouvel échec, aucun échec préexistant — pas « tout vert » pour autant, `e2e` n'existe pas encore.

Chrome sur la construction de production finale (2026-12-12) : tous les scénarios « manual » et les corrections de la
revue rejoués (`progress.md`, `review.md`).

## Captures

Exécution sur la construction de production (`assets/exec-*.png`) face aux cibles (`assets/*-attendu-*.png`) :
`exec-commandes-ordinateur`, `-telephone`, `-tablette`, `-320` ; `exec-refus-telephone`, `-message`, `-autre` ;
`exec-son-coupe`, `-active`, `exec-sonnerie-menu` ; `exec-pause-question`, `-en-pause`, `-rappel`, `-telephone`,
`-equipe` ; `exec-menu-liste`, `-ordinateur`, `-1024`, `-options`, `-photo`, `-messages`, `-epuise`, `-enregistre`,
`-groupe`, `-groupe-message`, `-nouveau`, `-nouveau-enregistre`, `-telephone`, `-telephone-options`, `-panneau-320`,
`-panneau-1024` ; `exec-horaires-ordinateur`, `-messages`, `-message`, `-telephone`, `-equipe` ; `exec-releve-ordinateur`,
`-telephone` ; `exec-historique-telephone`, `-ordinateur`.

## Échecs préexistants

Aucun (`scripts/pipeline/baselines/known-failures.json` est vide).

## Risques, exceptions, migrations, limites

- Les onglets du téléphone gardent les noms de la spec (« En préparation », « En livraison »), coupés par « … » à 320 et
  390 px ; la maquette dessinait « En prépa. » et « En route ». Le nom lu par un lecteur d'écran est complet.
- Pas d'essai sur une vraie tablette en cuisine ni d'écoute de la sonnerie sur un vrai appareil (le tintement est compté
  dans Chrome).
- Revue (`review.md`) : 3 majeurs et 12 mineurs corrigés et revérifiés ; différé : SPEC-026-02 v3 et le code mort
  de FEAT-026 (`readNewOrders`, la table des états), constat `DOC-05` de docs_2.
- Rien n'est déployé ; aucune migration.
- Liste pour le propriétaire (backend) : changer les options d'un groupe existant ; l'heure d'acceptation dans la file ;
  les ventes par jour et la liste des versements ; une pause minutée.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
