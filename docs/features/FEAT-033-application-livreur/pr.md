# feat(mobile,tokens): courier app, ringing full-screen offer, step-by-step delivery with a map

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. Rien n'est commité ni poussé tant que l'utilisateur ne le demande pas.
Au moment de pousser : version 0.39.0 (MINOR, une fonctionnalité) dans `package.json` et sa ligne du journal de
`docs/ROADMAP.md`, dans le même commit ; la synchronisation docs_2 S-079 et S-080 dans un commit à part (docs_2 seul).
-->

## Objectif

FEAT-033 — que le livreur, téléphone en main sur sa moto, ne manque aucune offre, voie d'un coup d'œil où aller et quoi
faire à chaque étape, signale un problème en deux touchers, et comprenne ce qu'il a gagné et ce qu'il doit remettre
(phase 5 de la refonte de l'interface).

## Avant / après

|                 | Avant (0.38.0)                                                           | Après                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accueil         | un badge d'état et un bouton « Passer en ligne / hors ligne »            | un grand interrupteur « En ligne » / « Hors ligne » (nom = ses mots, comme la console), « En attente de commandes », deux tuiles du jour ; la livraison en cours d'abord              |
| Offre           | une carte dans l'Accueil, une barre sur les autres onglets, aucun son    | plein écran sur tous les écrans : anneau du temps, gain, adresses, distances en ligne droite, « Nouveau client » ; sonnerie et vibration toutes les 4 s jusqu'à la réponse            |
| Livraison       | deux états, téléphone en texte, code dans un champ, pas de carte         | quatre étapes, une à la fois (« Étape N sur 4 »), carte OpenStreetMap avec le restaurant, le client et le livreur, appel en un toucher, une seule grande action, code en quatre cases |
| Problème        | un champ libre, refusé par le serveur avant la récupération sans le dire | après la récupération : une raison à toucher (« Autre » avec un texte) puis une confirmation ; avant : l'écran dit que l'échec n'est pas encore possible et propose d'appeler         |
| Gains           | « Cette semaine » en grand, « − 30 000 FCFA » sans explication           | deux tuiles, le solde ligne à ligne avec ce que chaque montant veut dire, « Remettez d'abord vos espèces à DJAFAT. » quand il le faut                                                 |
| Courses         | par jour avec le nombre                                                  | par jour avec le nombre et le total (`BigInt`) ; la liste limitée à 50 le dit                                                                                                         |
| Profil, papiers | ✅ ⬜ ⏳ 📷 ❔ 🛵 ▶, images ⏳ ⚠️ 🟢 à la connexion WhatsApp            | icônes dessinées (Lucide) ; le salut « 👋 » reste (règle de FEAT-025)                                                                                                                 |

## Specs et critères couverts

SPEC-033-01 à 07 (v1), et deux specs plus anciennes suivent : SPEC-026-04 v3 (plus de barre ni de point pour une offre,
qui couvre l'écran ; le total du jour) et SPEC-022-06 v5 (les marques du dossier dessinées). Chaque scénario est prouvé
par un test, par la vérification dans Chrome (`manual`, détaillée dans `progress.md`) ou par la revue (`review`).

| Critère       | Spec (version)            | Scénario         | Preuve                                   |
| ------------- | ------------------------- | ---------------- | ---------------------------------------- |
| FEAT-033-AC01 | SPEC-033-01@1 (clarified) | SPEC-033-01-SC01 | `apps/courier/lib/home.spec.ts`          |
| FEAT-033-AC01 | SPEC-033-01@1 (clarified) | SPEC-033-01-SC02 | `apps/courier/lib/home.spec.ts`          |
| FEAT-033-AC01 | SPEC-033-01@1 (clarified) | SPEC-033-01-SC03 | `apps/courier/lib/home.spec.ts`          |
| FEAT-033-AC01 | SPEC-033-01@1 (clarified) | SPEC-033-01-SC04 | `apps/courier/lib/home.spec.ts`          |
| FEAT-033-AC01 | SPEC-033-01@1 (clarified) | SPEC-033-01-SC05 | _manual_                                 |
| FEAT-033-AC02 | SPEC-033-02@1 (clarified) | SPEC-033-02-SC01 | `apps/courier/lib/offer.spec.ts`         |
| FEAT-033-AC02 | SPEC-033-02@1 (clarified) | SPEC-033-02-SC02 | `apps/courier/lib/offer.spec.ts`         |
| FEAT-033-AC02 | SPEC-033-02@1 (clarified) | SPEC-033-02-SC03 | `apps/courier/lib/offer.spec.ts`         |
| FEAT-033-AC02 | SPEC-033-02@1 (clarified) | SPEC-033-02-SC04 | `apps/courier/lib/offer.spec.ts`         |
| FEAT-033-AC02 | SPEC-033-02@1 (clarified) | SPEC-033-02-SC05 | _manual_                                 |
| FEAT-033-AC03 | SPEC-033-03@1 (clarified) | SPEC-033-03-SC01 | `apps/courier/lib/ring.spec.ts`          |
| FEAT-033-AC03 | SPEC-033-03@1 (clarified) | SPEC-033-03-SC02 | `apps/courier/lib/ring.spec.ts`          |
| FEAT-033-AC03 | SPEC-033-03@1 (clarified) | SPEC-033-03-SC03 | `apps/courier/lib/ring.spec.ts`          |
| FEAT-033-AC03 | SPEC-033-03@1 (clarified) | SPEC-033-03-SC04 | _manual_                                 |
| FEAT-033-AC04 | SPEC-033-04@1 (clarified) | SPEC-033-04-SC01 | `apps/courier/lib/steps.spec.ts`         |
| FEAT-033-AC04 | SPEC-033-04@1 (clarified) | SPEC-033-04-SC02 | `apps/courier/lib/steps.spec.ts`         |
| FEAT-033-AC04 | SPEC-033-04@1 (clarified) | SPEC-033-04-SC03 | `apps/courier/lib/map.spec.ts`           |
| FEAT-033-AC05 | SPEC-033-04@1 (clarified) | SPEC-033-04-SC04 | `apps/courier/lib/steps.spec.ts`         |
| FEAT-033-AC04 | SPEC-033-04@1 (clarified) | SPEC-033-04-SC05 | _manual_                                 |
| FEAT-033-AC06 | SPEC-033-05@1 (clarified) | SPEC-033-05-SC01 | `apps/courier/lib/problems.spec.ts`      |
| FEAT-033-AC06 | SPEC-033-05@1 (clarified) | SPEC-033-05-SC02 | `apps/courier/lib/problems.spec.ts`      |
| FEAT-033-AC06 | SPEC-033-05@1 (clarified) | SPEC-033-05-SC04 | `apps/courier/lib/problems.spec.ts`      |
| FEAT-033-AC06 | SPEC-033-05@1 (clarified) | SPEC-033-05-SC03 | _manual_                                 |
| FEAT-033-AC07 | SPEC-033-06@1 (clarified) | SPEC-033-06-SC01 | `apps/courier/lib/earnings.spec.ts`      |
| FEAT-033-AC07 | SPEC-033-06@1 (clarified) | SPEC-033-06-SC02 | `apps/courier/lib/earnings.spec.ts`      |
| FEAT-033-AC07 | SPEC-033-06@1 (clarified) | SPEC-033-06-SC03 | `apps/courier/lib/earnings.spec.ts`      |
| FEAT-033-AC07 | SPEC-033-06@1 (clarified) | SPEC-033-06-SC04 | `apps/courier/lib/tabs.spec.ts`          |
| FEAT-033-AC07 | SPEC-033-06@1 (clarified) | SPEC-033-06-SC05 | `apps/courier/lib/tabs.spec.ts`          |
| FEAT-033-AC09 | SPEC-033-07@1 (clarified) | SPEC-033-07-SC01 | `apps/courier/lib/courier-emoji.spec.ts` |
| FEAT-033-AC08 | SPEC-033-07@1 (clarified) | SPEC-033-07-SC02 | `apps/courier/lib/application.spec.ts`   |
| FEAT-033-AC09 | SPEC-033-07@1 (clarified) | SPEC-033-07-SC03 | _manual_                                 |
| FEAT-033-AC09 | SPEC-033-07@1 (clarified) | SPEC-033-07-SC04 | _manual_                                 |
| FEAT-033-AC10 | SPEC-033-07@1 (clarified) | SPEC-033-07-SC05 | _review_                                 |

## Changements d'architecture

- `apps/courier` seulement, plus sept icônes Lucide copiées dans `packages/tokens/src/icons.ts` (contrôle de copie
  `icon-nodes.spec.ts`). Aucun fichier de `apps/api`, `apps/worker`, `packages/core`, aucune migration (FEAT-033-AC10).
- Nouvelle dépendance : `expo-audio` ~0.4.9 (version d'Expo SDK 53), sans dépendance transitive nouvelle ; `check:audit`
  ne trouve rien au-delà de la base. Permission Android `VIBRATE`. Un son `assets/chime.wav` (deux notes, fait par
  DJAFAT).
- Logique cliente pure dans `apps/courier/lib/` (`home`, `offer`, `geo`, `ring`, `steps`, `map`, `problems`,
  `earnings`, `tabs`), les écrans la dessinent ; le son et la vibration derrière `offer-alert.ts` /
  `offer-alert.web.ts`.
- `CourierLiveProvider` monte de `(tabs)/_layout.tsx` à `app/(app)/_layout.tsx`, pour que l'offre couvre aussi les
  écrans hors onglets ; les onglets relisent à leur retour au premier plan.
- La carte est dessinée par l'application (tuiles OpenStreetMap en images, projection Web Mercator), sans Leaflet ni
  vue web : le même code sur téléphone et dans la version web.

## Vérifications exécutées

`verify --full` (`verification.md`) sur `5b0b686` + les modifications de ce commit, 2026-12-12 à 19:06 (UTC), base
isolée remise à neuf : **aucun nouvel échec**, mais pas tout vert — `e2e` indisponible (pas de suite versionnée, docs/36
§6.4). `format`, `specs`, `hygiene`, `arch`, `pipeline-tooling`, `prisma`, `typecheck`, `lint`, `test`, `build` (dont
les paquets iOS et Android de l'application livreur), `audit`, `test:int` (72 s) : pass. Un passage plus tôt avait
échoué en `test:int` sur une base d'essai déjà utilisée (double inscription MFA, rôle déjà présent) : rien à voir avec
ce changement, revenu au vert sur une base neuve.

Tests de l'application livreur : 81, tous verts (`pnpm --filter @djafat/courier test:unit`). Revue indépendante (`spec-reviewer`) : 2 majeurs, 10 mineurs, 8 notes, aucun bloquant — corrigés et revérifiés dans Chrome (`review.md`) : une offre restée sans réponse ramène l'Accueil à l'attente avec la position toujours envoyée, la permission du micro d'`expo-audio` bloquée, une offre répondue ne revient plus, chaque refus du code dit le sien.

## Captures

Exécution sur la construction web, environnement privé (390×844) : `assets/exec-accueil-hors-ligne.png`,
`exec-accueil-en-ligne.png`, `exec-accueil-livraison.png`, `exec-offre.png`, `exec-offre-urgente.png`,
`exec-livraison-etape-1.png` à `exec-livraison-etape-4.png`, `exec-livraison-tuiles-lentes.png`, `exec-carte-rapprochee.png`, `exec-livraison-code-faux.png`,
`exec-probleme.png`, `exec-probleme-confirmation.png`, `exec-probleme-avant-recuperation.png`, `exec-gains.png`,
`exec-courses.png`, `exec-profil.png`, `exec-papiers.png`, `exec-inscription.png` — face aux captures de l'état actuel
`assets/*-actuel*.png` (FEAT-033-VIS01 à VIS08). Pas de maquette : « Build directly » (FEAT-033-Q12).

## Échecs préexistants

Aucun (`scripts/pipeline/baselines/known-failures.json` est vide).

## Risques, exceptions, migrations, limites

- **Téléphone non essayé** : la sonnerie (`expo-audio`), la vibration et l'en-tête des tuiles ne tournent que sur un
  téléphone ; il faut une nouvelle version de l'application (module natif et permission ajoutés), pas une simple mise à
  jour.
- **Application fermée ou écran éteint** : aucune sonnerie (il faudrait des notifications envoyées par le serveur) ;
  l'Accueil dit « écran allumé ».
- **`Modal` sur téléphone** : la fermeture de l'offre pendant l'ouverture de la livraison (iOS) et la marge du haut
  (Android) restent à essayer ; le clavier de l'iPhone sur « Précisez » aussi.
- **Permissions Android** : `VIBRATE` ajoutée, `RECORD_AUDIO` d'`expo-audio` bloquée, `MODIFY_AUDIO_SETTINGS` reste ;
  à relire dans le manifeste de la première construction.
- **Tuiles** : le serveur gratuit d'OpenStreetMap limite un usage intensif ; il a répondu lentement pendant les essais
  répétés. À grande échelle, un fournisseur de tuiles sera à choisir.
- **Liste du propriétaire du dépôt (serveur)** : le montant en espèces à encaisser n'est pas dans la course ; aucune
  route « arrivé au restaurant », donc aucun signalement possible avant la récupération (FEAT-033-Q28) ; `courierId`
  dans l'événement de l'offre expirée (FEAT-033-Q29) ; des messages d'erreur en anglais.
- **La note vocale** reste écoutable dans la version web seulement, comme avant (FEAT-033-Q20).
- L'arrivée au restaurant et chez le client est gardée en mémoire tant que l'application reste ouverte (FEAT-033-Q14).
