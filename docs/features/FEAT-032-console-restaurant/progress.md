# FEAT-032 — Avancement

| Étape                   | Statut   | Date       | Notes                                                                                                                       |
| ----------------------- | -------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait     | 2026-12-07 | Trois séries de questions à choix ; captures de l'état actuel (VIS01 à VIS05) ; maquettes VIS06 à VIS12                     |
| Confirmation            | fait     | 2026-12-07 | « Build phase 4 » : `feature.md` et maquettes confirmés                                                                     |
| Specs                   | fait     | 2026-12-07 | SPEC-032-01 à 08 ; SPEC-032-01 en v2 le 2026-12-11 (R8, la connexion : FEAT-032-Q24)                                        |
| Grill-me                | fait     | 2026-12-07 | `clarifications.md` Q01 à Q24, aucune question bloquante ouverte                                                            |
| Brief                   | fait     | 2026-12-11 | épingle SPEC-032-01@2 et les autres @1                                                                                      |
| Tests dérivés des specs | fait     | 2026-12-11 | logique cliente (`apps/restaurant/src/lib/*.spec.ts`, 109 tests), kit (`Tabs`, `AppShell`, `AdaptiveDialog`, `Switch`), SDK |
| Implémentation          | fait     | 2026-12-11 | 8 pages, kit (onglets avec nombres, interrupteur d'état, fenêtre adaptative, `Switch` vert), sans émoji                     |
| Vérification visuelle   | fait     | 2026-12-11 | Chrome sur la construction de production, 7 tailles, clavier et noms ; captures `assets/exec-*.png`                         |
| Revue qualité           | fait     | 2026-12-12 | `spec-reviewer` : 3 majeurs, 12 mineurs, aucun bloquant ; corrigés et revérifiés (`review.md`)                              |
| PR                      | en cours | 2026-12-12 | « commit, push and merge » de l'utilisateur ; version 0.37.0                                                                |

## Intake (2026-12-07)

Base : `691e63c` (0.35.0, PR #48 fusionnée), branche `feat/console-restaurant`. Captures sur la construction de
production de la console restaurant, environnement privé (base `djafat_nav`, Redis 12, fournisseurs simulés), compte
du propriétaire de « Chez Fatimé » (temps de préparation 25 min), tableau rempli de commandes réelles de l'environnement
privé (deux nouvelles, trois en préparation à 9, 21 et 31 minutes, deux prêtes).

Ce qui existe, par critère :

| Critère    | Aujourd'hui                                                                                                                                                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC01       | `apps/restaurant/src/components/OrderBoard.tsx` : quatre colonnes dès `lg`, empilées en dessous (page de 2 292 px à 390 px, 2 252 px à 820 px)                                                                                               |
| AC02       | `OrderCard.tsx` : numéro, badge d'étape, plats et options, total, actions ; le numéro se coupe dans une colonne étroite (1366 px)                                                                                                            |
| AC03       | `formatElapsed(placedAt ?? createdAt)` ; aucun lien avec `prepTimeMin` (`RestaurantProfile`) ; la liste n'a pas l'heure d'acceptation                                                                                                        |
| AC04, AC05 | `app/restaurant/page.tsx` : un tintement pour un numéro nouveau en « placed », si le son est activé (`lib/sound.ts`, `primeSound`) ; sur le tableau seulement                                                                                |
| AC06       | `OrderCard.tsx` : zone de texte facultative ; `api.restaurant.orders.reject(id, reason?)` ; le serveur accepte 1 à 500 caractères (`reject-order.schema.ts`)                                                                                 |
| AC07, AC08 | la pastille d'état de `AppShell` mène à `/restaurant/profile` (FEAT-026) ; `PATCH /restaurants/:id` (`status`) demande `restaurants:write` : propriétaire oui, équipe non (`reference-data.ts`)                                              |
| AC09, AC10 | `app/restaurant/menu/page.tsx`, `ProductFormModal.tsx`, `CategoryFormModal.tsx` : liste sans photos, fenêtres centrées, « URL de l'image », options en lecture seule ; le SDK sait créer un groupe et en changer les règles, pas ses options |
| AC11       | `app/restaurant/hours/page.tsx` : une plage par jour ; `PUT /restaurants/me/hours` en accepte plusieurs (21 au plus)                                                                                                                         |
| AC12       | `app/restaurant/wallet/page.tsx` : une carte par devise, « En attente (pending) », « Disponible (available) »                                                                                                                                |
| AC13       | Historique en tableau (`components/DataTable`) ; émojis : 🔈 🔊 (son), 🧾 (tableau vide), 💰 (relevé vide), ✅ (restaurant validé)                                                                                                           |
| AC14, AC15 | règle des messages de FEAT-029 dans `@djafat/sdk` (`form-checks`) ; aucune route nouvelle n'est nécessaire                                                                                                                                   |

Travail du propriétaire du dépôt sur la même console (branche `origin/feat/connexion-integration`, 2026-12-05 ; fusionnée
dans `main` le 2026-12-07, PR #49, 0.36.0, à la demande de l'utilisateur) : `1e9b297` (inscription en cinq étapes : `ApplicationSteps.tsx`, `StepBackLink.tsx`, pages Horaires et
Papiers, `packages/sdk/src/applications.ts`) et `0c4f0f8` (envoi de la photo d'un plat, `POST /products/:id/photo`,
`api.restaurant.products.uploadPhoto`, `menu/page.tsx`, `ProductFormModal.tsx`). Voir « Dépendances » de `feature.md`.

Images : les 12 références de `feature.md` ont été ouvertes et vérifiées (aucune page plus large que la fenêtre).

## Décisions

- Réponses du 2026-12-07 recopiées en tête de `feature.md`.
- 2026-12-07, après la fusion de la branche du propriétaire (PR #49, 0.36.0) : le panneau du plat envoie la photo par
  `api.restaurant.products.uploadPhoto` ; les cinq étapes d'inscription entrent dans le périmètre (présentation
  seulement) ; la branche `feat/console-restaurant` repart de `3601f8f`.

## Construction et vérification (2026-12-07 au 2026-12-11)

Environnement privé recréé le 2026-12-11 (le nettoyage de `/private/tmp` avait effacé les scripts et le `.env`) : API et
worker de `main` (`3601f8f`) dans une copie de travail à part, base `djafat_nav` et Redis 12 du conteneur
`djafat-latest`, fournisseurs simulés (aucun vrai e-mail ni SMS), ports locaux seulement (API 3101, console 3203,
construction de production). Données : sept commandes à Chez Fatimé (temps de préparation 25 min).

Vérifié dans Chrome (scénarios « manual » des specs) :

- SPEC-032-01-SC03 : quatre colonnes avec leur nombre à 1366 px, aucun onglet ; SC04 : à 820 px, acceptée dans
  « Nouvelles », puis « En préparation » → « Marquer prête » → dans « Prêtes », sans autre étape parcourue.
- SPEC-032-02-SC06 : sur la page Menu, le tintement part 0,7 s après la commande, puis à 4,0 s et 8,0 s ; « Commandes »
  dit « 1 nouvelle commande » ; acceptée ailleurs, plus rien. SC07 : « Son coupé » et sa ligne, puis « Son activé » au
  premier toucher.
- SPEC-032-03 : sans raison, « Choisissez une raison. » ; « Autre » vide, « Précisez la raison. » et le curseur dans la
  zone ; la raison arrive au serveur (`order_status_history.reason` : « Plat épuisé », « Plus de gaz en cuisine ») ;
  Échap ferme sans refuser.
- SPEC-032-04 : la question, la pause, le rappel « Toujours en pause » après 31 min sur n'importe quelle page,
  « Rester en pause » (rappel 30 min plus tard), la réouverture depuis la barre du haut (téléphone) ; l'équipe : « Seul
  le propriétaire peut mettre le restaurant en pause. » ; Profil sans bouton, avec la phrase de l'interrupteur.
- SPEC-032-05-SC03 : panneau « Modifier le plat » à droite à 1366 px (liste visible, plat marqué « ouvert », focus sur le
  panneau), par le bas à 390 px ; SC09 : la photo montrée tout de suite dans le panneau et la liste, gardée au
  rechargement (HTTP 200) ; et SC01, SC02, SC05 à SC08, SC10 rejoués à l'écran.
- SPEC-032-06-SC08 : l'équipe lit les horaires, interrupteurs et heures désactivés, aucun bouton, la phrase du
  propriétaire ; et les messages (« 7 points à corriger » sur les plages qui se chevauchent), la copie, un vrai
  enregistrement.
- SPEC-032-07 : « Disponible 18 400 FCFA », « En attente 0 FCFA », livrées 0 et 0 (comme la base).
- SPEC-032-08-SC01 : 7 cartes à 390 px, tableau de 7 lignes à 1366 px ; SC04 : huit pages (et le menu panneau ouvert)
  aux sept tailles, jamais plus larges que la fenêtre ; SC05 : aucun bouton, onglet, interrupteur ou champ sans nom
  (390 et 1366 px, chaque page) ; onglets au clavier (← → Début Fin) ; Espace et Entrée sur l'interrupteur d'état,
  Échap, focus rendu ; le focus reste dans la fenêtre de refus.

Corrigé pendant la vérification : le panneau du plat dépassait le bas d'un écran de 768 px (boutons cachés) ; le champ
« Prix » laissait la place de trois chiffres sur téléphone (le kit garde 112 px pour un bouton) ; le titre de la fenêtre
de refus coupait le numéro à son tiret ; les interrupteurs « Ouvert » / « Disponible » passent au vert des maquettes
(`Switch` du kit, `tone="success"`).

## Revue et corrections (2026-12-11 et 2026-12-12)

Le sous-agent `spec-reviewer` a trouvé trois majeurs : le focus perdu par une fenêtre ouverte à chaque nouveau rendu de
la page ; le premier toucher qui ne rendait pas le son possible sur écran tactile ; les plages de nuit refusées alors que
le serveur les lit (FEAT-032-Q08 revue par l'utilisateur : « comme le serveur », SPEC-032-06 v2). Tous corrigés, avec
douze mineurs ; un différé (SPEC-026-02 v3, constat `DOC-05`). En refaisant les vérifications, trouvé et corrigé : le
panneau du plat grandissait à chaque défilement à côté d'une liste courte. Détail : `review.md`.

## Bloquants

- Aucun.

## Reste à faire

- La revue (`review.md`), `pr.md`, le résultat de `verify --full` (`verification.md`) ; puis, quand l'utilisateur le
  demande : commit, push (version 0.37.0 et sa ligne du ROADMAP dans le même commit), PR.
