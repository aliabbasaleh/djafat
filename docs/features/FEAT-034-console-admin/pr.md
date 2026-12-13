# feat(admin,sdk,ui): admin console with a to-do home, order tabs and panel, stuck events

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. Rien n'est commité ni poussé tant que l'utilisateur ne le demande pas.
Au moment de pousser : version 0.40.0 (MINOR, une fonctionnalité) dans `package.json` et sa ligne du journal de
`docs/ROADMAP.md`, dans le même commit ; la synchronisation docs_2 S-083 dans un commit à part (docs_2 seul).
-->

## Objectif

FEAT-034 — que l'équipe voie en ouvrant la console ce qui l'attend et la journée en chiffres, retrouve et ouvre une
commande par son étape, annule avec une raison, voie ce que le système n'a pas pu envoyer, et lise partout des mots
français plutôt que des codes, sur ordinateur comme sur téléphone (phase 6 de la refonte de l'interface, la dernière
application web encore à l'ancien dessin). Avec trois nettoyages : FE-15, DOC-05, TEST-10.

## Avant / après

|                         | Avant (0.39.1)                                                                                  | Après                                                                                                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accueil                 | le salut et cinq cartes de liens, aucun nombre                                                  | « À traiter » (demandes, remboursements, versements, nouvelles commandes, en livraison, chacune avec son nombre et son lien) ; « Aujourd'hui » en quatre tuiles ; les événements bloqués |
| Commandes               | une liste « Statut » en codes, un champ « ID restaurant » à taper, états anglais, tableau coupé | huit onglets par étape avec leur nombre (un choix « Étape » sous 600 px), le restaurant choisi par son nom, états en mots, « Afficher plus », des cartes sur téléphone                   |
| Détail d'une commande   | aucun ; « Annuler » par la fenêtre du navigateur                                                | un panneau (à droite, ou par le bas sur téléphone) : plats, montants, restaurant, client, heures ; « Annuler la commande » avec une raison et le code, pour les administrateurs complets |
| Événements bloqués      | la route existait sans page                                                                     | une page en lecture seule (type en mots, objet, essais, erreur en entier au toucher, depuis quand), dans « Réglages »                                                                    |
| Autres pages            | `active`, `offline`, `cash`, `DJAFAT_REVENUE`, identifiants des livreurs, émojis                | « Actif », « Hors ligne », « Espèces », « Revenus DJAFAT » (le code en petit), les livreurs par nom et numéro, icônes dessinées ; mêmes actions, mêmes règles                            |
| Coupure réseau (FE-15)  | « Failed to fetch »                                                                             | « Connexion au serveur impossible : vérifiez votre connexion, puis réessayez. » dans toutes les applications (le message du navigateur reste dans `details`)                             |
| Console restaurant      | SPEC-026-02 v2 décrivait un lien remplacé ; `readNewOrders`, `AVAILABILITY` inutilisés          | SPEC-026-02 v3 le dit ; le code et ses tests inutiles retirés, les vérifications vivantes gardées (DOC-05)                                                                               |
| Tests du site (TEST-10) | près de 5 s sous Windows                                                                        | tapent sans délai (`delay: null`), mêmes vérifications, même limite                                                                                                                      |

## Specs et critères couverts

SPEC-034-01@2, 02@2, 03@2, 04@2, 05@1, 06@2, 07@1 ; des specs plus anciennes suivent : SPEC-026-02 v3 et SPEC-026-03 v2
(DOC-05, quatorze pages), SPEC-022-07 v7 (le nombre des onglets en pastille). Chaque scénario est prouvé par un test,
par la vérification dans Chrome (`manual`, détaillée dans `progress.md`) ou par la revue (`review`).

| Critère       | Spec (version)              | Scénario         | Preuve                                   |
| ------------- | --------------------------- | ---------------- | ---------------------------------------- |
| FEAT-034-AC01 | SPEC-034-01@2 (implemented) | SPEC-034-01-SC01 | `apps/admin/src/lib/home.spec.ts`        |
| FEAT-034-AC01 | SPEC-034-01@2 (implemented) | SPEC-034-01-SC02 | `apps/admin/src/lib/home.spec.ts`        |
| FEAT-034-AC01 | SPEC-034-01@2 (implemented) | SPEC-034-01-SC03 | `apps/admin/src/lib/home.spec.ts`        |
| FEAT-034-AC01 | SPEC-034-01@2 (implemented) | SPEC-034-01-SC04 | `apps/admin/src/lib/home.spec.ts`        |
| FEAT-034-AC01 | SPEC-034-01@2 (implemented) | SPEC-034-01-SC05 | `apps/admin/src/lib/home.spec.ts`        |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC01 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC02 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC03 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC04 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC05 | _manual_                                 |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC06 | `apps/admin/src/lib/paging.spec.ts`      |
| FEAT-034-AC02 | SPEC-034-02@2 (implemented) | SPEC-034-02-SC07 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC03 | SPEC-034-03@2 (implemented) | SPEC-034-03-SC01 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC03 | SPEC-034-03@2 (implemented) | SPEC-034-03-SC02 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC03 | SPEC-034-03@2 (implemented) | SPEC-034-03-SC03 | `apps/admin/src/lib/orders.spec.ts`      |
| FEAT-034-AC03 | SPEC-034-03@2 (implemented) | SPEC-034-03-SC04 | _manual_                                 |
| FEAT-034-AC04 | SPEC-034-04@2 (implemented) | SPEC-034-04-SC01 | `apps/admin/src/lib/events.spec.ts`      |
| FEAT-034-AC04 | SPEC-034-04@2 (implemented) | SPEC-034-04-SC02 | `apps/admin/src/lib/events.spec.ts`      |
| FEAT-034-AC04 | SPEC-034-04@2 (implemented) | SPEC-034-04-SC03 | `apps/admin/src/lib/admin-nav.spec.ts`   |
| FEAT-034-AC05 | SPEC-034-05@1 (implemented) | SPEC-034-05-SC01 | `apps/admin/src/lib/labels.spec.ts`      |
| FEAT-034-AC05 | SPEC-034-05@1 (implemented) | SPEC-034-05-SC02 | `apps/admin/src/lib/labels.spec.ts`      |
| FEAT-034-AC05 | SPEC-034-05@1 (implemented) | SPEC-034-05-SC03 | `apps/admin/src/lib/admin-emoji.spec.ts` |
| FEAT-034-AC05 | SPEC-034-05@1 (implemented) | SPEC-034-05-SC04 | _manual_                                 |
| FEAT-034-AC05 | SPEC-034-05@1 (implemented) | SPEC-034-05-SC05 | _manual_                                 |
| FEAT-034-AC06 | SPEC-034-06@2 (implemented) | SPEC-034-06-SC01 | `packages/sdk/src/sdk.spec.ts`           |
| FEAT-034-AC07 | SPEC-034-06@2 (implemented) | SPEC-034-06-SC02 | _review_                                 |
| FEAT-034-AC08 | SPEC-034-06@2 (implemented) | SPEC-034-06-SC03 | _manual_                                 |
| FEAT-034-AC09 | SPEC-034-07@1 (implemented) | SPEC-034-07-SC01 | _manual_                                 |
| FEAT-034-AC09 | SPEC-034-07@1 (implemented) | SPEC-034-07-SC02 | _manual_                                 |
| FEAT-034-AC10 | SPEC-034-07@1 (implemented) | SPEC-034-07-SC03 | _review_                                 |

## Changements d'architecture

- Interfaces seulement : `apps/admin`, deux tests de `apps/web`, `apps/restaurant/src/lib/restaurant-nav.ts` (DOC-05),
  `packages/sdk` et une règle de `packages/ui`. Aucun fichier de `apps/api`, `apps/worker`, `packages/core`, aucune
  migration (FEAT-034-AC10).
- `packages/sdk` : la phrase française des coupures réseau (`NETWORK_MESSAGE`, `http.ts`) ; `api.admin.outbox.stuck`,
  enveloppe de la route existante `GET /admin/outbox/stuck` ; `Order.courierId` devient facultatif — le serveur ne
  l'envoie pas (`OrderDto`), le type le promettait.
- `packages/ui` : `.tabList { position: relative }` — les mots cachés des nombres d'onglets (placés en absolu) sortaient
  de la liste qui défile et élargissaient la page de 600 à 905 px. Sans effet de mise en page ailleurs ; le tableau des
  commandes du restaurant et les onglets du compte sur le site n'ont pas été recapturés.
- Logique cliente pure dans `apps/admin/src/lib/` (`orders`, `home`, `events`, `labels`, `paging`), les pages la
  dessinent ; `lib/people.ts` lit un nom et un numéro par `GET /admin/users/:id`. Le contexte `AdminCounts` partage les
  nombres du menu avec l'Accueil (pas de double lecture).
- `DataTable` devient des cartes sous 600 px (en-tête de colonne en étiquette, actions en bas) ; boutons et liens des
  cartes, de la pagination, de Paramètres et de la fiche d'un utilisateur à 44 px sur téléphone.
- Le menu : « Événements bloqués » dans « Réglages », juste avant « Paramètres » (SPEC-030-01 R1) ; pendant une
  redirection vers la première page d'un rôle, rien de la page interdite ne s'affiche ni ne lit.

## Vérifications exécutées

`verify --full` (`verification.md`) sur `999eab8` + les modifications de ce commit, 2026-12-13 à 07:41 (UTC), base
isolée remise à neuf : **aucun nouvel échec**, mais pas tout vert — `e2e` indisponible (pas de suite versionnée, docs/36
§6.4). `format`, `specs`, `hygiene`, `arch`, `pipeline-tooling`, `prisma`, `typecheck` (24/24), `lint` (24/24), `test`
(24/24), `build` (16/16), `audit` (rien au-delà de la base, le 2026-12-13), `test:int` (73 s) : pass.

Tests de la console : 77, tous verts. Revue indépendante (`spec-reviewer`) : 1 majeur, 9 mineurs, 9 notes, aucun
bloquant — le majeur re-spécifié (le serveur ne donne pas le livreur d'une commande), le reste corrigé sauf des cas rares
(`review.md`), puis revérifié dans Chrome sur une nouvelle construction de production.

## Captures

Exécution sur la construction de production, environnement privé, 1366×900 et 390×844 :
`assets/exec-accueil-ordinateur.png`, `exec-accueil-telephone.png`, `exec-accueil-sans-evenement.png`,
`exec-commandes-ordinateur.png`, `exec-commandes-en-livraison.png`, `exec-commandes-telephone.png`,
`exec-commandes-telephone-nouvelles.png`, `exec-panneau-ordinateur.png`, `exec-panneau-telephone.png`,
`exec-annulation-raison.png`, `exec-annulation-code.png`, `exec-annulation-panneau-message.png`,
`exec-support-panneau.png`, `exec-evenements-ordinateur.png`, `exec-evenements-erreur.png`,
`exec-evenements-telephone.png`, et pour les pages à neuf `exec-{utilisateurs,restaurants,livreurs,remboursements,versements,finance}-{ordinateur,telephone}.png`
— face aux captures de l'état actuel `assets/*-actuel-*.png` (FEAT-034-VIS01 à VIS08). Pas de maquette : « Build
directly ». Les quinze pages ont été mesurées aux sept tailles (320 à 1366 px) : aucune plus large que la fenêtre.

## Échecs préexistants

Aucun (`scripts/pipeline/baselines/known-failures.json` est vide).

## Risques, exceptions, migrations, limites

- **Liste du propriétaire du dépôt (serveur)** : le livreur d'une commande pour l'équipe (`courierId` dans
  `GET /orders/:id`, ou la livraison d'une commande lisible par l'équipe) ; l'adresse, le paiement et l'historique d'une
  commande ; la recherche par numéro ou par date ; le nom du restaurant dans `GET /admin/orders` (ou une liste lisible
  par le support, qui ne voit aujourd'hui que les restaurants publiés) ; une route des nombres et une des chiffres du
  jour.
- **Lectures** : l'Accueil fait une lecture par état et jusqu'à dix pages de 50 commandes ; au-delà de 500 commandes
  dans la journée, il dit « 500 et plus » et « au moins ». Les onglets font treize petites lectures par restaurant.
- **Pagination par décalage** : une commande qui quitte un état entre deux pages peut ne pas apparaître avant la
  relecture (une commande qui arrive ne s'affiche plus deux fois).
- **Cas rares non traités** (revue, constat 19) : un nombre plus grand que zéro avec une page vide, la roue d'« Afficher
  plus » qui finit sur l'onglet suivant, l'ordre de deux commandes de la même seconde.
- **Restyle seulement** (choix de l'utilisateur) : la fiche d'un utilisateur garde `window.confirm` et `window.prompt` ;
  les numéros restent tels quels hors de « Livreurs ».
- **Événements bloqués** : un événement `failed` est encore réessayé toutes les 5 minutes par le serveur ; la page ne
  répare rien (« Rien ne se répare d'ici. »).
- **Windows** : TEST-10 se juge sur la vérification Windows de cette PR.
