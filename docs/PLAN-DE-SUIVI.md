# Plan de suivi DJAFAT — frontend, backend et le reste

> **Mis à jour le 19 déc. 2026**, sur `main` en 0.46.0 ; dernières cases cochées avec la 0.47.0 (F-78, F-76).
> Établi à partir du code lui-même (les 183 routes de l'API, le SDK, les écrans des cinq
> applications), de [`ROADMAP.md`](ROADMAP.md), des dossiers [`features/`](features/) et de l'audit
> [`docs_2/`](../docs_2/FINDINGS.md).
>
> **Frontend :** `mainoufils` — `apps/web`, `apps/admin`, `apps/restaurant`, `apps/courier`,
> `apps/mobile`, `packages/ui`, `packages/tokens`.
> **Backend :** `aliabbasaleh`, propriétaire du dépôt — `apps/api`, `apps/worker`, Prisma,
> `packages/core`, le serveur.
> **But :** démarrer le pilote à N'Djamena le plus tôt possible.

**Urgent cette semaine :** A-01 (essai Oracle, **vers le 16 déc.**), B-01 (PR #53), B-31 (PR #58 : une
ligne de test à ajouter), A-02 (déploiement de la 0.40.x), A-03 (règles du contrat API).

## Comment se servir de ce fichier

- Chaque tâche a un numéro : **F-** frontend, **B-** backend, **A-** le reste (DJAFAT, décisions,
  serveur). Un numéro ne change jamais, même si la tâche change de place.
- **Priorités :**
  - **P0** — bloque le pilote : à finir avant de le démarrer ;
  - **P1** — complète un écran déjà livré, ou sert dès les premières semaines du pilote ;
  - **P2** — solidité et confort, avant de grandir ;
  - **P3** — après le pilote.
- **« Attend B-xx »** : l'écran ne se finit qu'après cette tâche du backend. En attendant, il fait sans,
  comme aujourd'hui. **« → F-xx »** sur une ligne du backend : l'écran qui l'attend.
- **Cocher** une case quand la tâche est fusionnée dans `main` **et** vérifiée pour de vrai (essayée,
  pas seulement écrite). Celui qui finit une tâche la coche dans sa propre pull request, avec la version.
- **Suivi proposé :** un point de 15 minutes deux fois par semaine, ce fichier ouvert : ce qui est fini,
  ce qui bloque, qui prend quoi ensuite.
- **Le pilote démarre quand toutes les lignes P0 des trois parties sont cochées.**

## 1. Où on en est

| Portail                 | Fait                                                                                                                                                                                                           | Reste surtout                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Site client             | Prêt pour le pilote : recherche, restaurants, plats, panier sans compte, commande en une page (espèces ou mobile money), « Mes commandes » avec suivi et code, compte, adresses, toutes les connexions         | Essai sur de vrais téléphones, textes légaux définitifs                                              |
| Console restaurant      | Prête : inscription en 5 étapes, tableau des commandes (sonnerie, refus, pause), menu avec photos et options, horaires, historique, relevé, papiers                                                            | Essai dans un vrai restaurant ; options, versements, notifications (backend)                         |
| Console admin           | Prête pour le quotidien : accueil, commandes, demandes, livreurs, utilisateurs, remboursements, versements, finance (lecture), quartiers, commande par téléphone, événements bloqués, « Paramètres » en partie | Les écrans de l'argent (reçus mobile money, espèces des livreurs, téléphones SMS) ; infos du support |
| Application livreur     | Prête : dossier, « En ligne », offre qui sonne, livraison pas à pas avec carte et code, gains, retraits                                                                                                        | Nouvelle construction et essai sur de vrais téléphones, espèces, montant à encaisser (backend)       |
| Application client Expo | 6 écrans de base                                                                                                                                                                                               | Phase 7, après le pilote                                                                             |
| Serveur                 | En ligne sur djafat.com ; mis à jour le 12 déc. au soir (routes de la 0.38.0 présentes, page « Événements bloqués » de la 0.40.0 absente)                                                                      | Déployer la 0.40.x, surveillance, essai Oracle                                                       |

## 2. Frontend — à faire par `mainoufils`

Tout ce qui suit se fait avec des routes qui existent déjà, sauf les lignes « Attend B-xx ». Chaque
nouvel écran ajoute sa fonction au SDK (`packages/sdk`) : jamais d'appel direct à l'API.

### 2.1 Site client (`apps/web`)

- [ ] **F-01** (P0) Essayer tout le parcours sur de vrais téléphones (un Android d'entrée de gamme, un
      iPhone), sur réseau mobile : visiteur → panier → connexion → commande en espèces, puis en mobile
      money → suivi → code de livraison. Les phases 1 à 3 de la refonte n'ont jamais été essayées sur un
      téléphone.
- [x] **F-02** (P0) Vérifier dans un navigateur qu'une session dure plus de 15 minutes sans se couper
      (audit `FE-02`, tâche T-207 : la correction est sur `main`, sa vérification dans le navigateur
      n'a pas été faite). **Fait (13 déc.)** : vérifié dans Chrome, jetons de 900 s, quatre applications ouvertes 18 min (tableau du restaurant, console admin, application livreur, page d'une commande du site) : chacune renouvelle sa session vers 14 min sans renvoi à la connexion et rouvre sa connexion en direct ; après le renouvellement, une nouvelle commande arrive sur le tableau, l'annulation d'une commande sur la page du client, la liste des commandes se relit dans l'admin, et une offre plein écran arrive au livreur (vu avec des jetons de 60 s). Audit `FE-02` résolu.
- [ ] **F-03** (P0) Mettre les textes définitifs dans `/conditions`, `/confidentialite`, `/a-propos` et
      `/contact` (textes provisoires aujourd'hui). Attend A-08.
- [x] **F-04** (P1) Finir la vérification du message anglais « Failed to fetch » (audit `FE-15` :
      correction sur `main` depuis la 0.40.0, vérifiée en partie). **Fait (0.52.0, 25 déc., FEAT-045)** :
      `scripts/e2e/browser/network-cut.spec.mjs` coupe le serveur dans le navigateur, dans les quatre applications
      (site, console admin, console restaurant, application livreur) : la connexion par code dit « Connexion au serveur
      impossible. Vérifiez votre connexion Internet, puis réessayez. », et une action dans chacune (le total du panier,
      les commandes de l'admin, la disponibilité d'un plat, « En ligne » du livreur) dit sa phrase française ; jamais
      « Failed to fetch » ni un autre texte du navigateur. Audit `FE-15` résolu. Le livreur relit son état après le
      refus et son accueil devient « Connexion au serveur impossible. » : à revoir avec son portail (FEAT-045-Q21).
- **F-05** (P2, retirée : ni faite, ni à faire) « Se déconnecter de tous les appareils » dans la page Compte
  (`POST /auth/logout-all`).
  **Retiré (25 déc., décision de l'utilisateur, FEAT-045-Q24)** : une seule façon de se déconnecter,
  « Déconnexion » sur la page Compte et « Se déconnecter » en bas de « Mon profil », comme aujourd'hui. Construit
  puis retiré avant toute publication : rien de cette tâche n'est livré ; `POST /auth/logout-all` reste dans l'API.
- [x] **F-06** (P2) Changer d'avis sur un paiement mobile money en attente, par exemple pour passer aux
      espèces (`POST /payments/:id/cancel`). **Fait (0.52.0, 25 déc., FEAT-045)** : « Choisir un autre moyen de
      paiement » à l'étape du paiement du panier et sur la page de la commande, puis la fenêtre « Payer autrement ? » :
      les paiements mobile money en attente de la commande sont annulés un par un, puis les moyens permis sont
      proposés de nouveau (un autre opérateur ou les espèces). Une clé neuve à chaque changement ; le paiement en
      attente est retrouvé après un rechargement dans ce navigateur ; après « J'ai payé », la commande ne propose plus
      de changer de moyen (l'argent est peut-être parti). Vérifié sur le banc avec Airtel Money et Tigo Cash. Sur un
      autre téléphone : B-93.
- [x] **F-85** (P2) Le site pour les clients seulement (demande de l'utilisateur du 25 déc., FEAT-045-Q25).
      **Fait (0.52.0, 25 déc., FEAT-045)** : rien sur le site n'invite plus à devenir livreur ni à inscrire un
      restaurant — la bande « Travailler avec DJAFAT » de l'accueil, la section de « À propos » et la carte de « Mon
      profil » sont retirées ; « Créer un compte » ouvre directement le formulaire du client, sans « Quel compte
      voulez-vous créer ? ». Les liens « Pas encore de compte ? » de l'application livreur et de la console restaurant
      ouvrent encore leur formulaire sur le site, en deux étapes, jusqu'à ce que ces portails aient le leur : chaque
      portail sa connexion et son inscription, à son adresse (demande de l'utilisateur du 26 déc., FEAT-045-Q36 ;
      F-86, F-87, F-88). L'application client Expo garde le choix du type (après le pilote). La même règle pour les
      portails livreur et restaurant, avec leur PR.
- À brancher quand le backend est prêt :
  - [ ] **F-07** (P1) Le nom du restaurant dans « Mes commandes », sans relire la liste publique.
        Attend B-41.
  - [ ] **F-08** (P1) La recherche par début de mot ; retirer les suggestions faites dans le
        navigateur. Attend B-40.
  - [ ] **F-09** (P1) Les opérateurs mobile money et les espèces permises, affichés avant « Commander ».
        Attend B-43.
  - [ ] **F-10** (P1) Une note pour le livreur au moment de commander. Attend B-45.
  - [ ] **F-11** (P1) La notification « Le livreur est parti avec votre commande ». Attend B-46.
  - [ ] **F-12** (P1) Le contact du support DJAFAT pris de l'API (page Contact, ligne d'aide).
        Attend B-49.
  - [ ] **F-13** (P2) L'heure d'arrivée estimée sur la page de la commande. Attend B-42.
  - [ ] **F-83** (P2) « Appeler le livreur » et son prénom sur le suivi d'une commande en route (FEAT-042
        a l'aide WhatsApp et l'appel de DJAFAT). Attend B-85.
  - [ ] **F-14** (P2) La commande et son paiement en une seule demande (plus de commande « à payer »
        après un paiement refusé). Attend B-44.
  - [ ] **F-15** (P3) « Recommander » et le panier du visiteur en une seule demande chacun. Attend B-47.

### 2.2 Console restaurant (`apps/restaurant`)

- [ ] **F-20** (P0) Essayer la console dans un vrai restaurant, sur le téléphone ou la tablette qu'il
      utilisera : sonnerie (le son s'active au premier toucher), refus, pause, menu, photo d'un plat.
- [ ] **F-21** (P1) Les notifications du restaurant (cloche). Attend B-30.
- [ ] **F-22** (P1) Changer, ajouter ou retirer une option dans un groupe existant. Attend B-31. Les
      fonctions du SDK arrivent avec la PR #58 (`addOption`, `updateOption`, `disableOptionGroup`,
      `enableOptionGroup`).
- [ ] **F-23** (P1) Les versements et les ventes par jour dans le Relevé. Attend B-33.
- [ ] **F-24** (P2) Le retard compté depuis l'acceptation, et non depuis l'arrivée. Attend B-32.
- [ ] **F-25** (P2) Une pause qui se lève toute seule après une durée choisie. Attend B-34.
- [ ] **F-87** (P1) S'inscrire dans la console restaurant, à son adresse (`resto.djafat.com`), et non plus sur le site
      (demande de l'utilisateur du 26 déc., FEAT-045-Q36) : « Pas encore de compte ? Inscrire mon restaurant » ouvre
      le formulaire en deux étapes de la console (« Vous », puis le nom du restaurant et son quartier ;
      `POST /auth/register`, puis le code), suivi du dossier en 5 étapes déjà là ; un compte qui existe déjà,
      connecté, inscrit son restaurant là aussi (`POST /me/roles/restaurant`) au lieu de « Ce compte n'est rattaché à
      aucun restaurant DJAFAT. ». Le formulaire du restaurant sur le site (`/compte?inscription=restaurant`,
      `/profil?devenir=restaurant`) part avec cette PR. Rien de nouveau côté serveur.

### 2.3 Console admin (`apps/admin`)

Nouveaux écrans, routes déjà là :

- [x] **F-30** (P0) **Reçus mobile money** : la liste, saisir un reçu, le rapprocher d'une commande, le
      marquer comme versement d'espèces d'un livreur (`GET` et `POST /payments/mobile-money/receipts`,
      `POST …/receipts/:id/match`, `POST …/receipts/:id/remit`). FEAT-009 prévoyait « l'admin
      d'abord », mais aucun écran n'existe : un transfert que la lecture des SMS ne reconnaît pas ne peut
      être rapproché par personne. **Fait (FEAT-035, 13 déc.)** : onglet « Reçus mobile money » de la page
      Finance — la liste, « Saisir un reçu » (rapproché seul quand une commande correspond),
      « Versement d'un livreur » pour les admins ; vérifié dans Chrome. Le rapprochement à la main reste
      à faire : F-47.
- [x] **F-31** (P0) **Espèces d'un livreur**, sur la page Livreurs : ce qu'il a sur lui, son plafond,
      bloqué ou non (`GET /deliveries/couriers/:courierId/cash`). FEAT-010 avait laissé les écrans de
      côté ; l'écart d'espèces est un chiffre suivi du pilote (objectif : 0 FCFA). **Fait (FEAT-035,
      13 déc.)** : colonne « Espèces » (détenu / plafond, orange dès 80 %) et badge « Bloqué » ; vérifié
      dans Chrome.
- [x] **F-32** (P1) **Téléphones passerelles SMS** et SMS mis de côté (`POST` et
      `GET /admin/sms-gateways`, `GET /admin/sms-gateways/review`). Déjà sur la feuille de route. **Fait (FEAT-036, 13 déc.)** : troisième onglet « Téléphones SMS » de la page Finance — les téléphones avec leur état (« Actif », « Silencieux », « Désactivé »), « Ajouter un téléphone » avec ses réglages et son secret montrés une fois, les SMS mis de côté avec « Saisir un reçu » prérempli ; « N téléphone(s) SMS silencieux » sur l'Accueil des admins, le nombre sur l'onglet pour la finance ; vérifié dans Chrome avec un téléphone simulé (SMS signés). Restent : F-48, F-49.
- [ ] **F-33** (P1) Vérifier de bout en bout l'envoi et le téléchargement des papiers RCCM et NIF dans
      « Paramètres », dès que B-01 est fusionnée.
- [ ] **F-46** (P2) « Versement d'un livreur » pour un compte finance (aujourd'hui les admins seulement).
      Attend B-29.
- [ ] **F-47** (P1) Rapprocher à la main un reçu et une commande (route `POST …/receipts/:id/match`
      existante, mais elle demande le numéro interne du paiement). Attend B-22.
- [ ] **F-48** (P1) Désactiver un téléphone SMS ou changer son secret (téléphone perdu). Attend B-80.
- [ ] **F-49** (P2) Marquer un SMS mis de côté comme traité, ou le relier au reçu saisi. Attend B-81.
- [ ] **F-34** (P2) Rembourser un paiement depuis le panneau d'une commande (`POST /payments/:id/refund`,
      rôles finance et admin).
- [ ] **F-35** (P2) Saisir le relevé d'un opérateur dans Finance (`POST /admin/settlements` : ce que
      l'opérateur dit avoir versé sur une période, comparé au grand livre).
- [ ] **F-36** (P2) Désactiver sa double authentification et « Se déconnecter de tous les appareils »
      (`POST /auth/mfa/disable`, `POST /auth/logout-all`).
- [ ] **F-37** (P2) Livraisons à la main : voir, créer, annuler une livraison (`GET /deliveries/:id`,
      `POST /deliveries`, `POST /deliveries/:id/cancel`). Attend B-28 (savoir si ces routes sont faites
      pour l'équipe).
- [ ] **F-88** (P2) L'équipe dans la console admin, à son adresse (`admin.djafat.com`) (demande de l'utilisateur du
      26 déc., FEAT-045-Q36) : la connexion y est déjà ; l'inscription, à décider avec l'utilisateur avant ce portail.
      Aujourd'hui, un administrateur donne le rôle à un compte qui existe (« Utilisateurs »,
      `POST /admin/users/:id/roles`, avec la double authentification) ; l'API n'a pas d'inscription de l'équipe.

À brancher quand le backend est prêt :

- [ ] **F-38** (P0) Le livreur d'une commande dans son panneau. Attend B-20.
- [ ] **F-39** (P1) Chercher une commande par numéro ou par date. Attend B-21.
- [ ] **F-40** (P1) L'adresse, le paiement et l'historique d'une commande dans son panneau. Attend B-22.
- [ ] **F-41** (P1) Le nom du restaurant dans la liste des commandes, aussi pour le support. Attend B-23.
- [ ] **F-42** (P1) « Paramètres » : le mobile money et les contacts enregistrés pour de vrai.
      Attend B-26.
- [ ] **F-43** (P2) L'Accueil lit ses nombres et les chiffres du jour en une demande chacun (aujourd'hui
      jusqu'à dix pages de commandes). Attend B-24.
- [ ] **F-44** (P2) Relancer un événement bloqué depuis sa page. Attend B-25.
- [ ] **F-45** (P2) Les notifications de l'équipe (cloche). Attend B-27.

### 2.4 Application livreur (`apps/courier`)

- [ ] **F-50** (P0) Nouvelle construction de l'application (le son et la vibration de la phase 5 :
      `expo-audio`, permission `VIBRATE`), puis essai sur de vrais Android : offre qui sonne, carte,
      code, problème signalé. La façon d'installer l'application pour le pilote se décide en A-11.
- [x] **F-51** (P0) Montrer au livreur ses espèces : ce qu'il a sur lui, son plafond, et pourquoi il ne
      reçoit plus d'offres quand il est bloqué (`GET /couriers/me/cash` ; l'application ne montre
      aujourd'hui que « Espèces à remettre »). **Fait (FEAT-035, 13 déc.)** : bande « Vous ne recevez
      plus d'offres » sur l'Accueil, ligne « Bientôt au plafond » dès 80 %, « Espèces sur vous » dans
      Gains ; vérifié dans Chrome (application web). Le numéro où envoyer : F-59.
- [x] **F-52** (P1) Dire en français, à partir de leur code, les erreurs que le serveur envoie encore en
      anglais (`DELIVERY_INVALID_STATE`, « Cannot go offline with an active delivery… »). Aucun travail
      côté serveur. **Fait (0.42.1, 13 déc.)** : « En ligne », « Retirer maintenant » et le numéro Mobile Money disent les refus en français à partir de leur code (`lib/errors.ts`, 3 tests) ; l'écran empêche déjà ces cas, ils n'arrivent qu'en concurrence.
- [ ] **F-53** (P0) Le montant à encaisser chez le client, dans la course. Attend B-10. Le champ arrive avec la PR #61 (`amountToCollect`).
- [ ] **F-54** (P1) Signaler un problème avant la récupération ; « Je suis au restaurant » enregistré sur
      le serveur. Attend B-11.
- [ ] **F-55** (P1) Revenir tout de suite à l'attente quand une offre expire. Attend B-12.
- [ ] **F-56** (P2) Mettre Expo à jour (alertes de sécurité de l'outil de construction, tâche T-105).
- [ ] **F-57** (P2) Changer de fournisseur de fonds de carte si besoin. Attend A-13.
- [ ] **F-59** (P1) Donner au livreur le numéro marchand DJAFAT où envoyer ses espèces. Attend B-15.
- [ ] **F-58** (P3) Les offres quand l'application est fermée, la position en arrière-plan. Attend B-14.
- [ ] **F-86** (P1) S'inscrire dans l'application livreur, à son adresse (`livreur.djafat.com`), et non plus sur le
      site (demande de l'utilisateur du 26 déc., FEAT-045-Q36) : « Pas encore de compte ? Devenir livreur » ouvre le
      formulaire en deux étapes de l'application (« Vous », puis le véhicule, le quartier, la date de naissance et les
      conditions ; `POST /auth/register`, puis le code), suivi du dossier déjà là ; un compte qui existe déjà,
      connecté, devient livreur là aussi (`POST /me/roles/courier`) au lieu de « Ce compte n'est pas enregistré comme
      livreur DJAFAT. ». Le formulaire du livreur sur le site (`/compte?inscription=livreur`,
      `/profil?devenir=livreur`) part avec cette PR. Rien de nouveau côté serveur.

### 2.5 Application client Expo (`apps/mobile`) — après le pilote

- [ ] **F-60** (P3) Phase 7 : mettre l'application au niveau du site (commande en une page, mobile
      money, suivi, compte, connexions, notifications), puis l'arabe (audit `I18N-01`). Les
      notifications sur le téléphone attendent B-14.

### 2.6 Commun à tous les portails

- [ ] **F-70** (P1) Finir la vérification de `TEST-10` : deux passages Windows de plus (deux tests de
      connexion du site au bord de la limite de 5 s). **Correction faite (0.42.1, 13 déc.)** : `Errors.spec.tsx` tape aussi sans délai (7 tests : 740 → 443 ms en local) ; reste à voir trois passages Windows de suite.
      **Corrigé de nouveau (0.52.0, 25 déc., FEAT-045), à cocher quand le passage Windows de sa pull request l'aura
      montré** : 26 passages Windows de suite sans échec depuis la correction (13 au 24 déc.) ;
      le plus lent des tests de connexion de chaque passage de 1,5 à 4,2 s (SPEC-029-03-SC01, 4 163 ms le 18 déc.), donc
      pas encore « bien sous la limite ». Ce test et SPEC-029-03-SC02 remplissent maintenant le compte d'un seul
      changement par champ (`setAccount`), le chemin vers le code et non ce qu'ils vérifient ; leurs vérifications ne
      changent pas, et `Steps.spec.tsx` et `Errors.spec.tsx` tapent toujours le compte touche par touche
      (FEAT-045-Q23). Reste à relever le temps de SPEC-029-03-SC01 dans ce passage Windows, ici et dans le
      `progress.md` de FEAT-045, puis cocher (la pull request suivante, si celle-ci est déjà fusionnée).
- [x] **F-71** (P1) Des tests de bout en bout dans un navigateur : commande → acceptation → livraison →
      code (audit `TEST-02`, tâche T-602). Aujourd'hui `verify` les dit « indisponibles ». **Fait (0.44.0, 13 déc., FEAT-037)** : `pnpm test:e2e` construit et lance l'API, le worker, le site, les deux consoles et l'application livreur contre une base de test, puis Playwright (Chrome) joue la commande en espèces du site jusqu'à « Livrée » (restaurant, livreur, code) et l'annulation par un admin avec son code à six chiffres ; un travail de la CI le lance sur chaque pull request qui touche du code, `verify --full` aussi quand la base répond. Vert 5 fois de suite en local sur une base neuve. Prochains parcours possibles : mobile money, commande par téléphone.
- [x] **F-72** (P1) Mesurer l'accessibilité et la vitesse sur un téléphone d'entrée de gamme en 3G (audit
      `QA-01`). **Fait (0.44.0, 13 déc., FEAT-037)** : Lighthouse sur 9 pages (site, application livreur, tableau du restaurant), `node scripts/e2e/browser/measure.mjs` ; accessibilité 100 partout après correction (badge « Fermé temporairement » illisible sur l'accueil, titres des plats `h4` → `h3`) ; décalage de mise en page sous 0,1 partout (le pied de page poussé sur le compte, une commande et un plat : 0,19 → 0,001) ; photos de plat d'un tiers plus légères. Reste la vitesse du premier chargement : F-75, F-76.
- [x] **F-73** (P3) Petites dettes : les routes typées jamais vérifiées (`FE-07`) ; revoir puis fermer
      `FE-06` (petits défauts d'interface, sans doute réglés par la refonte) ; dans le kit, `Input`
      désigne encore son aide cachée quand une erreur s'affiche (`aria-describedby`, vu le 13 déc. ; corrigé
      dans `Select`). **`Input` corrigé (0.42.1, 13 déc., `FE-17`)** ; restent `FE-07` et `FE-06`.
      **Fait (0.52.0, 25 déc., FEAT-045)** : `FE-07` — `.next` n'est plus exclu de `apps/web/tsconfig.json` et
      `typecheck` lance `next typegen` avant `tsc` : un lien vers une page qui n'existe pas fait échouer la vérification
      des types et la construction du site (essayé avec `/nope`) ; les trois liens construits sont typés (`as Route`),
      `typed-routes.spec.ts` garde la configuration. `FE-06` revu et fermé sur le code, avec un coup d'œil dans le
      navigateur à 390 et 1366 px : l'icône du site servie, la barre du site sur une ligne, les statuts lisibles dans la
      console, le livreur par son nom, des erreurs de connexion claires ; deux replis notés (aucun fichier
      `/favicon.ico` à la racine, « Livreur » et 8 caractères quand le nom manque).
- [x] **F-75** (P1) Alléger le premier chargement du site et des consoles. Mesuré le 13 déc. (FEAT-037,
      cache vide, téléphone d'entrée de gamme) : 380 à 570 Kio par page du site, contenu principal en 11 à 15 s en
      3G lente (3,2 à 4,8 s en 4G lente) ; tableau du restaurant 304 Kio, 11 s. Pistes, à mesurer une à une avant
      et après (`measure.mjs`) : la police (59 Kio préchargée sur chaque page), le code des formulaires et des
      numéros (28 Kio) et le temps réel (14 Kio) chargés sur toutes les pages au lieu des seules qui s'en servent,
      les pages préchargées par les liens, la photo de couverture (750 px), le format AVIF.
      **Fait (0.45.0, 13 déc., FEAT-038), site et console restaurant** : police réduite (59 → 37 Kio, même dessin),
      code commun chargé seulement là où il sert (site −15 à −58 Kio par page, console −17 Kio), rien de chargé
      d'avance quand le téléphone dit sa connexion lente, photos AVIF (moitié moins lourdes), vignettes du menu de la
      console optimisées (733 → 258 Kio). Dans un navigateur ralenti pour de vrai : accueil 5,3 → 4,2 s, restaurant
      11,5 → 6,3 s, plat 10,9 → 7,3 s, panier 13,8 → 12,8 s, compte 12,2 → 11,1 s, tableau 11,0 → 10,8 s. Pas encore
      sous 10 s : le panier, la commande, le compte et la console → F-77, F-78, F-79, B-83. Retirés après mesure :
      styles dans la page, couverture plus légère. La console admin reste à faire (après la PR #53).
- [x] **F-76** (P2) Découper l'application livreur web : un seul fichier de 1,38 Mo (386 Kio compressé) pour
      tous ses écrans ; contenu principal en 12 s en 3G lente, 3,8 s en 4G lente (FEAT-037). Charger chaque écran
      à part (`expo-router`), retirer ce que le web n'utilise pas. **Essayé et retiré (18 déc., FEAT-039)** : découpée
      par écran, elle n'est pas plus rapide (97 % du poids sont les bibliothèques communes : react-native-web, React,
      Expo Router, navigation ; les écrans 2,5 %). Reste : alléger ces bibliothèques — le « tree-shaking » d'Expo
      (expérimental en Expo 53) ou une mise à jour d'Expo, mesuré avant et après. **Fait (0.47.0, 19 déc.,
      FEAT-040)** : la version web construite avec le tree-shaking d'Expo (le téléphone ne change pas) ; fichier
      principal 1 346 → 1 195 Kio brut, 397 → 382 Kio envoyés ; premier écran 12,0 → 11,6 s, contenu 13,8 → 13,4 s
      (3G lente réelle, banc HTTP/2). Suite : F-80 (mise à jour d'Expo), F-81 (fichiers compressés à l'avance).
- [x] **F-77** (P1) Ne lire le panier et les adresses qu'une fois par page : aujourd'hui la barre du haut et la
      page les demandent chacune (vu le 13 déc., FEAT-038) ; sur le panier, le contenu attend sa propre lecture,
      1,5 s de plus en 3G lente. Partager la lecture entre la barre et la page. **Fait (0.46.0, 18 déc., FEAT-039)** :
      les lectures du même moment partagées, la réponse reprise 2 s, oubliée à chaque changement ; sur le panier, 3
      appels à l'API au lieu de 5, contenu à 11,2 s au lieu de 12,8 s (3G lente réelle).
- [x] **F-78** (P2) Banc de mesure comme la production : `run.mjs` sert les pages en HTTP/1.1 (6 téléchargements à
      la fois), la production en HTTP/2 par Caddy ; mesurer derrière un mandataire HTTP/2 (TLS local) pour que
      `measure.mjs` et `FE-18` disent les vrais chiffres. **Fait (0.47.0, 19 déc., FEAT-040)** : `pnpm test:e2e`
      met Caddy 2.8.4 (l'image de la production) dans Docker devant tout, en HTTPS et HTTP/2, avec la configuration de
      la production ; le parcours (local et CI) et `measure.mjs` passent par lui. En 3G lente réelle, les chiffres
      bougent de quelques dixièmes (premiers affichages du site plus tôt, jusqu'à −1 s ; la photo de couverture d'un
      restaurant +0,8 s, elle partage la ligne avec les vignettes) : les pages au-dessus de 10 s le restent.
- [ ] **F-80** (P3) Mettre à jour Expo 53 → 58 (application livreur et application client, ensemble) : `expo`,
      `expo-router` (5 → la version du SDK 58), `react-native` 0.79, `react`/`react-dom` 19.0 (à accorder avec les
      applications Next du dépôt), `react-native-web`, `react-native-screens`, `react-native-safe-area-context`,
      `react-native-svg`, les modules `expo-*` (audio, image-picker, location, secure-store…), un SDK à la fois
      (`npx expo install --fix`). Revoir `metro.config.js` (pnpm ; les options de tree-shaking de FEAT-040, peut-être
      stables), Babel, les constructions du téléphone (EAS) et les tests ; mesurer l'application livreur web avant et
      après sur le banc. Origine : F-76 (FEAT-040), l'essentiel du poids est dans ces bibliothèques.
- [ ] **F-81** (P2) Envoyer l'application livreur déjà compressée : Caddy compresse à la volée en `zstd` rapide (382
      Kio) ; compressé à l'avance au plus fort, le même fichier ferait 293 Kio en Brotli (−23 %). Produire les `.br` et
      `.zst` à la construction (`build:web`) et servir avec `file_server { precompressed br zstd gzip }` — la ligne du
      `Caddyfile` de la production est à voir avec `aliabbasaleh` (le serveur) ; le banc la recopie. Vu le 19 déc.
      (FEAT-040).
- [x] **F-79** (P2) La console restaurant n'affiche rien avant son code (premier affichage à 9 s en 3G lente) :
      envoyer le cadre de la page (menu, titre, squelette) depuis le serveur et ne garder que les données côté
      navigateur. **Fait (0.46.0, 18 déc., FEAT-039)** : un écran d'attente neutre (logo, blocs gris, ni menu ni donnée)
      envoyé par le serveur ; premier affichage à 3,8 s au lieu de 9,1 à 9,3 s.
- [x] **F-74** (P2) Application livreur à 360 px : la tuile « Gains aujourd'hui » coupe « 3 000 FC… »
      (`StatTile`, depuis FEAT-033 ; vu le 13 déc.). **Fait (0.42.1, 13 déc.)** : sous 380 px le chiffre passe à 20 px et peut prendre deux lignes ; vérifié dans Chrome à 360 px (« 4 000 FCFA » entier, « 125 000 FCFA » sur deux lignes) et à 390 px (inchangé).
- [ ] **F-82** (P1) **Gestion des coupures réseau et reprise sécurisée des actions utilisateur** :
      aujourd'hui une action qui échoue (ajouter au panier, commander, marquer livré…) affiche seulement
      « Connexion au serveur impossible » (audit `FE-15`), sans file de nouvelles tentatives — le plan
      d'origine ([`14-roadmap-et-risques.md`](14-roadmap-et-risques.md), bloc 3) prévoyait une bannière
      réseau et une file de mutations persistée (IndexedDB), jamais construites (constat de l'audit
      résilience notifications du 19 déc.). Détecter la coupure Internet et la distinguer d'une API
      indisponible ; bannière d'état claire ; prévenir quand une action n'est pas confirmée par le
      serveur ; conserver localement puis reprendre automatiquement les actions admissibles après
      reconnexion, avec tentatives progressives et temporisation ; récupérer l'état réel des commandes et
      livraisons auprès de l'API plutôt que de faire confiance à l'état local ; éviter les doublons et les
      actions devenues obsolètes ; état « en attente / confirmée / à vérifier » visible par l'utilisateur.
      Exigences de sécurité : ne jamais considérer une action locale comme confirmée avant réponse fiable
      du serveur ; réutiliser exactement la même `Idempotency-Key` à chaque nouvelle tentative d'une même
      opération, jamais en forger une nouvelle tant que le résultat est incertain ; ne jamais rejouer
      aveuglément une opération financière, vérifier d'abord son état serveur ; liste explicite des
      opérations autorisées en reprise automatique ; jamais de données de carte ou de secret en stockage
      local ; si une route ne garantit pas son idempotence, le signaler plutôt que de contourner.
      Périmètre à confirmer après inspection des applications (`apps/web`, `apps/admin`,
      `apps/restaurant`, `apps/courier` ; `apps/mobile` seulement si justifié). Tests à prévoir : coupure
      avant l'envoi, coupure pendant l'envoi, réponse serveur perdue après succès, retour d'Internet, API
      indisponible malgré Internet actif, double clic, nouvelle tentative d'une commande déjà traitée,
      opération financière incertaine, action obsolète pendant la coupure, fermeture/réouverture avec
      actions en attente — sans doublon, état final cohérent en base. Ne sera pas considérée terminée
      simplement parce que la bannière réseau fonctionne.
      **Partage proposé (19 déc., `mainoufils`, à confirmer ensemble) :** la bannière du site (coupure
      détectée, dite, retour de la connexion ; R-11 de `REFONTE-CE-QUI-RESTE.md`) dans FEAT-042, par
      `mainoufils` — **faite (0.49.0)** : `apps/web/src/lib/connectivity.ts`, une demande du site sans réponse ou
      l'événement `offline` du navigateur, vérification `GET /health` toutes les 15 s, rien n'est rejoué ; la file des nouveaux essais, les états « en attente / confirmée / à vérifier » et le
      côté serveur, par le propriétaire.

### 2.7 Le frontend par objectif

- **Démarrer le pilote (P0) :** F-01, F-02, F-03, F-20, F-38, F-50, F-53 (faits : F-30, F-31, F-51).
- **L'argent juste (espèces et mobile money) :** F-53, F-47, F-59, F-23, F-34, F-35, F-46 (faits : F-30,
  F-31, F-51).
- **Le support pendant le pilote :** F-38, F-39, F-40, F-41, F-32.
- **Chaque portail chez lui (connexion et inscription à son adresse) :** F-86, F-87, F-88.
- **La qualité :** F-02, F-04, F-70, F-71, F-72, F-75, F-76, F-77, F-78, F-79, F-80, F-81 (faits : F-02, F-71, F-72,
  F-75, F-76, F-77, F-78, F-79).

## 3. Backend — à faire par `aliabbasaleh`

Pour chaque nouvelle route, le contrat s'écrit d'abord (§5). Le détail de chaque besoin est dans le
dossier de la feature citée.

### 3.1 Tout de suite

- [ ] **B-01** (P0) PR #53 (papiers RCCM et NIF) : la mettre à jour depuis `main`, puis la fusionner
      quand tout est vert. Son échec Windows vient de deux tests de connexion du site (`TEST-10`),
      corrigés sur `main` après le départ de la branche : la mise à jour devrait suffire.
- [ ] **B-02** (P0) Installer la surveillance et le contrôle de restauration sur le serveur
      (`healthcheck.sh`, `restore-check.sh`, prêts depuis la 0.23.1 ; [`38`](38-exploitation-demo.md)).

### 3.2 Pour l'application livreur

- [ ] **B-10** (P0) Le montant en espèces à encaisser chez le client, dans la course (`DeliveryContext`).
      Sans lui, le livreur ne sait pas combien demander, alors que les espèces sont le paiement principal
      du pilote. → F-53 (FEAT-033-Q15) **En cours (13 déc.) : PR #61, branche `feat/b10-cod-amount-to-collect`** — `DeliveryContext.amountToCollect` (montant ou `null`), calculé par le serveur. Avant la fusion : ajouter `amountToCollect: null` au contexte de `apps/courier/lib/offer.spec.ts` (sinon la vérification des types de l'application livreur échoue, constat `TEST-12`), et la mettre à jour depuis `main` en prenant la version suivante (elle annonce 0.41.0, `main` est en 0.42.x).
- [ ] **B-11** (P1) Une route « arrivé au restaurant » (l'état `courier_arrived_restaurant` existe déjà).
      Aujourd'hui le serveur refuse l'échec avant la récupération : aucun problème ne peut se signaler
      avant. → F-54 (FEAT-033-Q28)
- [ ] **B-12** (P1) Le `courierId` dans l'événement `offer_expired`, pour que l'application le reçoive
      tout de suite. → F-55 (FEAT-033-Q29)
- [ ] **B-15** (P1) Les numéros marchands de DJAFAT lisibles par le livreur (pour savoir où envoyer ses
      espèces ; aujourd'hui seule la page « Paramètres » des admins les lit). → F-59 (FEAT-035-Q04)
- [ ] **B-14** (P3) Les notifications sur le téléphone (offres quand l'application est fermée) et la
      position en arrière-plan (audit `COUR-01`, `NOTIF-01`). → F-58, F-60

### 3.3 Pour la console admin

- [ ] **B-20** (P0) Le livreur d'une commande pour l'équipe : `courierId` dans `GET /orders/:id`, ou une
      route de l'équipe qui relie une commande à sa livraison. Pendant le pilote, le support doit savoir
      qui a la commande. → F-38 (SPEC-034-03 v2)
- [ ] **B-21** (P1) Chercher une commande par numéro ou par date dans `GET /admin/orders` (aujourd'hui :
      l'étape et le restaurant seulement). → F-39
- [ ] **B-22** (P1) L'adresse, le paiement et l'historique des états d'une commande, pour l'équipe.
      Le numéro du paiement permettrait aussi de rapprocher un reçu à la main. → F-40, F-47
- [ ] **B-23** (P1) Le nom du restaurant dans `GET /admin/orders`, ou une liste des restaurants lisible
      par le support (`GET /admin/restaurants` est réservée aux admins). → F-41
- [ ] **B-24** (P2) Une route des nombres « à traiter » et une route des chiffres du jour. → F-43
- [ ] **B-25** (P2) Relancer un événement bloqué de la boîte d'envoi. → F-44
- [ ] **B-26** (P1) Les routes qui restent de « Paramètres » : `PUT /admin/settings/mobile-money/:providerCode`
      et `PUT /admin/settings/contacts` (contrat complet :
      [`SPEC-030-03`](features/FEAT-030-parametres-admin/specs/SPEC-030-03.md)). → F-42
- [ ] **B-27** (P2) Les notifications pour l'équipe, en temps réel seulement (arbitrage CTO du
      19 déc.) : la room `admin:ops` existe déjà côté serveur et reçoit déjà les événements
      (`domain-event-router.ts`) — rien à coder côté backend. Pas de cloche persistée ni de nouveau
      système de notifications d'équipe pour le MVP. → F-45
- [ ] **B-28** (P2) Dire si `GET /deliveries/:id`, `POST /deliveries` et `POST /deliveries/:id/cancel`
      sont faites pour un écran de l'équipe, et pour quels rôles. → F-37
- [ ] **B-29** (P2) La liste des livreurs et leurs noms lisibles par la finance (`GET /admin/couriers`,
      `GET /admin/users/:id` : admins et support seulement). → F-46 (FEAT-035-Q05)

### 3.3 bis Pour les téléphones SMS (admin, FEAT-036)

- [ ] **B-80** (P1) Désactiver un téléphone SMS et lui donner un nouveau secret : aujourd'hui aucune route ne le fait, et le
      secret d'un téléphone perdu reste valable. → F-48
- [ ] **B-81** (P2) Marquer un SMS mis de côté comme traité (ou le relier au reçu saisi) : aujourd'hui il reste dans la liste
      (100 au plus). → F-49
- [ ] **B-82** (P1) Vérifier que `SMS_GATEWAY_ENCRYPTION_KEY` est réglée sur le serveur (`infra/deploy/gen-secrets.sh` la
      crée) : sans elle, « Ajouter un téléphone » est refusé (503, « SMS ingestion is not configured », vu le 13 déc. sur
      l'environnement de test).

### 3.4 Pour la console restaurant

- [ ] **B-30** (P1) Les notifications pour les restaurants, en temps réel seulement (arbitrage CTO du
      19 déc.) : la room `restaurant:orders:{id}` existe déjà côté serveur et reçoit déjà les
      événements (`realtime.gateway.ts`, `domain-event-router.ts`) — rien à coder côté backend. Pas de
      cloche persistée, pas de nouvelle table de notifications ni de diffusion à toute une équipe pour le
      MVP. → F-21
- [ ] **B-31** (P1) Changer, ajouter ou retirer une option dans un groupe d'options existant. → F-22
      **En cours (13 déc.) : PR #58, branche `feat/option-groups-editable`, mise à jour depuis `main`
      en 0.41.0.** Avant la fusion : ajouter `isActive: true` au groupe `PORTION` de
      `apps/restaurant/src/lib/menu.spec.ts` (ligne 25), sinon la vérification des types de la console
      restaurant échoue (`TS2741`, constat d'audit `TEST-11`). Cette ligne du frontend se fait dans la
      PR #58, avec l'accord de `mainoufils`. Si la 0.40.3 arrive sur `main` avant, la PR #58 reprend
      `main` une fois de plus et garde 0.41.0 (règle des versions, §5).
- [ ] **B-32** (P2) L'heure d'acceptation d'une commande dans la liste du tableau. → F-24
- [ ] **B-33** (P0) **Les versements aux restaurants** (audit `PAY-06` : les livreurs sont payés depuis
      FEAT-014, les restaurants non), puis les ventes par jour et la liste des versements pour le
      relevé. À défaut pour le démarrage : décider par écrit que les restaurants sont payés à la main
      pendant le pilote (A-10). → F-23
- [ ] **B-34** (P2) Une pause qui se lève toute seule après une durée choisie. → F-25

### 3.5 Pour le site client

- [ ] **B-40** (P1) La recherche par début de mot (« pou » ne trouve rien, « poulet » trouve ; audit
      `API-03`). → F-08
- [ ] **B-41** (P1) Le nom du restaurant dans `GET /orders/mine`. → F-07
- [ ] **B-42** (P2) L'heure d'arrivée estimée d'une commande. → F-13
- [ ] **B-43** (P1) Avant la commande : les moyens de paiement d'un restaurant (`GET /config/payment-methods`
      demande la ville, que les données publiques d'un restaurant ne donnent pas) et si les espèces sont
      permises pour ce client et ce montant (FEAT-015). → F-09
- [ ] **B-44** (P2) La commande et son paiement en une seule demande. → F-14
- [ ] **B-45** (P1) Une note pour le livreur sur la commande. → F-10
- [ ] **B-46** (P1) Une notification, en temps réel seulement, quand le livreur part avec la commande
      (arbitrage CTO du 19 déc. ; pas d'ajout au catalogue des notifications persistées). Vérifié : déjà
      fait côté backend — l'événement `delivery.picked_up` est déjà envoyé à la room `order:{id}`
      (`domain-event-router.ts`), l'état `picked_up` est déjà persisté (`deliveries.status`,
      `picked_up_at`) et récupérable sans l'événement WebSocket via
      `GET /deliveries/tracking/order/:orderId` (champ `deliveryStatus`, déjà pollé par la page). Rien à
      coder côté backend. → F-11
- [ ] **B-47** (P3) « Recommander » et le passage du panier d'un visiteur en une seule demande chacun.
      → F-15
- [ ] **B-48** (P3) Les textes des notifications envoyés par l'API — à décider ensemble ; sinon les
      applications gardent leurs textes français, comme aujourd'hui.
- [ ] **B-49** (P1) Le contact du support DJAFAT lisible par tous, par exemple dans `GET /config/public`
      une fois B-26 fait. → F-12
- [ ] **B-83** (P1) Laisser les navigateurs garder les autorisations CORS : l'API n'envoie pas
      `Access-Control-Max-Age` (vu le 13 déc., FEAT-038), donc le navigateur redemande l'autorisation (une
      requête `OPTIONS`) avant presque chaque appel, un aller-retour de plus (0,4 s en 3G lente). Une ligne dans la
      configuration CORS de l'API (`maxAge`, par exemple 7200 s, le plafond de Chrome). → F-77
- [ ] **B-84** (P2) La prochaine ouverture d'un restaurant fermé dans ses données publiques
      (`GET /restaurants/:slug`) : les horaires n'existent que côté console (`restaurant.ts`, `hours`), donc la page
      d'un restaurant fermé dit « Fermé pour le moment » sans heure (FEAT-041-Q20). Le site l'affichera dès qu'elle
      sera là.
- [ ] **B-85** (P2) Le livreur d'une commande pour son client : son prénom et un numéro à appeler, de la prise
      en charge à la livraison seulement (par exemple dans `GET /deliveries/tracking/order/:id`, qui ne donne
      aujourd'hui que sa position). Sans lui, le suivi n'a que l'aide de DJAFAT (FEAT-042, R-13). → F-83
- [ ] **B-86** (P3) Un vrai filtre par catégorie dans `GET /restaurants`, d'un restaurant à l'autre : son
      `categoryId` ne vise aujourd'hui qu'une rubrique du menu d'un seul restaurant (`catalog.service.ts:311-317`) et
      `GET /categories` rend des noms sans identifiant. En attendant, une puce de catégorie de la liste cherche son nom
      (`search=<nom>`, FEAT-043, R-15), ce qui trouve aussi un restaurant dont un plat porte ce nom. Le site passera au
      filtre dès qu'il sera là.
- [ ] **B-87** (P2) Le serveur applique la règle d'une adresse que le livreur peut trouver : un quartier, un repère
      choisi dans la liste (`landmarkId`) ou une position, et un numéro du Tchad à appeler (`recipientPhone`). Aujourd'hui
      chaque champ de `POST`/`PATCH /users/me/addresses` est facultatif (`addresses.schema.ts`) : une adresse sans rien
      passe. Le site vérifie avant d'envoyer et marque « À compléter » celles d'avant (FEAT-044, R-17,
      `packages/sdk/src/address-form.ts` donne la règle et ses mots) ; l'application Expo n'est pas encore changée.
      Dans la même tâche : un repère choisi qui n'est plus proposé est refusé par un 409 `VALIDATION_ERROR` sans
      détail (`addresses.service.ts`) ; avec `details: [{ path: 'landmarkId' }]`, le site dirait « Ce repère n’est plus
      proposé : choisissez-en un autre. » sous le champ, au lieu de « Impossible d’enregistrer cette adresse pour le
      moment. Réessayez. » en haut (qui échoue de nouveau).
- [ ] **B-92** (P2) Vider en la modifiant le nom d'une adresse, sa rue ou son « Autre précision » :
      `PATCH /users/me/addresses/:id` refuse `null` et `""` pour `label`, `street` et `landmark` (`.min(1)` sans
      `.nullable()`, `addresses.schema.ts`), alors qu'il accepte `null` pour `instructions` et `doorHint`. Un texte
      vidé reste donc enregistré, et le livreur le lit encore. Le site efface déjà les instructions et l'indication
      pour le portail (FEAT-045, SPEC-045-03) ; il enverra `null` pour les trois autres dès que le serveur l'acceptera.
- [ ] **B-93** (P2) Les paiements d'une commande pour sa cliente (par exemple `GET /orders/:id/payments`, ou
      `GET /payments?orderId=`) : aujourd'hui aucune route ne les donne, il faut l'identifiant d'un paiement
      (`GET /payments/:id`). Le site retrouve un paiement mobile money commencé, après un rechargement, seulement dans le
      navigateur qui l'a commencé (`localStorage`, FEAT-045, SPEC-045-02 R8) : sur un autre téléphone, la page de la
      commande propose de nouveau les moyens de paiement. → F-06
- [ ] **B-94** (P3) `POST /payments/:id/cancel` et le paiement en espèces d'une commande : seul l'état est vérifié
      (`pending` ou `authorized`, `payments.service.ts`, `doCancelPayment`), donc la cliente peut l'annuler par l'API.
      Le site ne le demande jamais (FEAT-045, SPEC-045-02 R6). À décider : le refuser (409), ou dire ce que devient la
      commande.
- [ ] **B-95** (P2) `POST /payments/:id/cancel` annule un paiement mobile money déjà déclaré payé : la cliente
      a touché « J'ai payé » (`transferClaim` écrit, le paiement reste `pending`) et l'annulation passe quand même
      (`doCancelPayment`, `payments.service.ts`). L'argent envoyé ne se rapproche plus (`autoMatchReceipt` ne lit que
      les paiements `pending`) : remboursement à la main. Le site ne propose plus de changer après « J'ai payé »,
      ni pendant qu'il attend sa réponse, ni quand un autre onglet l'a eue (FEAT-045, SPEC-045-02 R1) ; restent une
      réponse perdue (réseau) et un autre téléphone. Demandé : refuser l'annulation d'un paiement déclaré (409 avec un
      code à lui, que le site dira en français). → F-06

### 3.6 Pour la connexion (toutes les applications)

- [ ] **B-50** (P2) Le temps d'attente dans les refus « trop de demandes » et « trop de tentatives » (les
      écrans disent aujourd'hui un temps fixe). (FEAT-029)
- [ ] **B-51** (P2) Le nombre d'essais qui restent après un code faux. (FEAT-029)

### 3.7 Solidité du serveur (constats ouverts de l'audit)

Détails, preuves et correction attendue : [`docs_2/FINDINGS.md`](../docs_2/FINDINGS.md).

- [ ] **B-60** (P1) Livraison : aucun moyen de finir une livraison quand le code est bloqué ou expiré
      (`DLV-02`) ; la récupération n'est pas atomique (`DLV-03`).
- [ ] **B-61** (P1) Le minimum de commande est affiché mais pas appliqué (`ORD-03`).
- [ ] **B-62** (P1) Sécurité : n'importe qui peut bloquer la connexion d'un numéro (`SEC-03`) ;
      `X-Forwarded-For` cru sur parole (`SEC-04`) ; pas de limite générale de requêtes (`SEC-06`).
- [ ] **B-63** (P1) Les alertes de sécurité des dépendances de production (`DEP-01`).
- [ ] **B-64** (P1) Le suivi des erreurs (`OBS-01`) et la sonde « prêt » qui répond 200 quand l'API
      n'est pas prête (`OPS-03`) : la surveillance (B-02) s'appuie dessus.
- [ ] **B-65** (P1) L'ordre des écritures du règlement des espèces, à vérifier (`PAY-08`).
- [ ] **B-66** (P1) Revérifier `DLV-01` (un restaurant créé par l'API ne recevait jamais de livreur)
      depuis l'inscription des restaurants (FEAT-022), puis le fermer ou le corriger.
- [ ] **B-67** (P2) `SEC-07` (le seul écrivain du grand livre n'est pas imposé par la base), `SEC-08`
      (jetons encore valables 15 min après une déconnexion), `DLV-04` (empreinte du code de livraison
      sans clé), `ORD-04` (un restaurateur peut créer d'autres restaurants), `API-01` (erreurs du
      client répondues en 500), `PAY-09`, `WRK-01` (tâches de fond, nettoyage), `ARCH-01`, `ARCH-02`,
      `TEST-03` (tests d'intégration du worker hors CI), `AUTH-02` (ce qui reste, à revérifier :
      suppression de compte).
- [ ] **B-68** (P2) Les photos sont sur le disque du serveur : un stockage compatible S3 avant de grandir
      (`STOR-01`, l'image MinIO est verrouillée).
- [ ] **B-69** (P3) `ORD-05` (frais de livraison par zone), `RT-01` (temps réel sur plusieurs serveurs),
      `DB-01`, `CI-02`, `OPS-01`, et `SEC-05` avec le frontend (jetons hors de `localStorage`, ce qui
      demande des cookies côté serveur).

### 3.8 Configuration du serveur (pas de code)

- [ ] **B-70** (P0) Brancher les vrais comptes dès qu'ils existent (A-04 à A-06) : `MOBILE_MONEY_WALLETS`,
      `SMS_PROVIDER=http`, `WHATSAPP_PROVIDER=cloud` dans `.env.prod` (pas à pas dans
      [`ROADMAP.md`](ROADMAP.md), « Pour que l'API tourne à 100 % »).
- [ ] **B-71** (P1) Couper le SMS sur le serveur quand chaque compte de l'équipe a un e-mail vérifié et un
      mot de passe (`infra/deploy/README.md` §4).

## 4. Le reste — ni frontend ni backend

- [ ] **A-01** (P0, **vers le 16 déc.**) Essai Oracle : le serveur de la démo est payé par les crédits de
      l'essai et sera repris à la fin, sauf passage en « Pay As You Go » ou déménagement
      ([`38`](38-exploitation-demo.md) §3). Qui : le titulaire du compte Oracle.
- [ ] **A-02** (P0) Déployer la 0.40.x (sauvegarde `pg_dump` d'abord, puis `./install.sh` dans
      `infra/deploy`) : la console admin de la phase 6 n'est pas en ligne. Qui : à décider (les deux
      ont déjà déployé).
- [ ] **A-03** (P0, cette semaine) Adopter ensemble les règles du contrat API (§5).
- [ ] **A-04** (P0) Les numéros marchands réels Airtel Money, Tigo Cash et Moov Money, et des téléphones
      marchands dédiés ([`39`](39-comptes-externes.md)).
- [ ] **A-05** (P0) Un fournisseur SMS au Tchad — ou décider que le pilote se connecte par e-mail et
      WhatsApp seulement.
- [ ] **A-06** (P1) WhatsApp Business (compte Meta vérifié) et le numéro à utiliser.
- [ ] **A-07** (P0) Les contrats des restaurants et des livreurs relus par un avocat au Tchad.
- [ ] **A-08** (P0) Les conditions générales et la politique de confidentialité. → F-03
- [ ] **A-09** (P0) Signer 5 à 10 restaurants pilotes, recruter 10 à 15 livreurs.
- [ ] **A-10** (P0) Les décisions du pilote : quartiers, horaires, objectif de commandes par jour,
      commission des restaurants, paiement des restaurants pendant le pilote (lié à B-33), SMS de
      confirmation des commandes par téléphone (coût).
- [ ] **A-11** (P0) Comment les livreurs installent l'application pour le pilote : fichier APK, version
      web ou magasin d'applications. → F-50
- [ ] **A-12** (P1) Relever les vraies positions GPS des repères (FEAT-018-Q01).
- [ ] **A-13** (P2) Un fournisseur de fonds de carte si le serveur gratuit d'OpenStreetMap ne suffit pas
      (sa règle d'usage limite un usage intensif). → F-57
- [ ] **A-14** (P3) L'accès à l'API officielle Airtel Money (FEAT-019) : à demander tôt, il servira après
      le pilote.

## 5. Contrat API commun — travailler en parallèle sans se gêner

### Qui touche quoi

| Partie                                                                                                       | Responsable    | Règle                                                   |
| ------------------------------------------------------------------------------------------------------------ | -------------- | ------------------------------------------------------- |
| `apps/web`, `apps/admin`, `apps/restaurant`, `apps/courier`, `apps/mobile`, `packages/ui`, `packages/tokens` | `mainoufils`   | L'autre n'y touche pas sans prévenir                    |
| `apps/api`, `apps/worker`, Prisma, `packages/core`, `infra/`                                                 | `aliabbasaleh` | L'autre n'y touche pas sans prévenir                    |
| `packages/sdk`, `packages/types`, `packages/validation`, les specs `features/*/specs/`                       | Les deux       | Changé seulement par une pull request que l'autre relit |
| `package.json` (version), `ROADMAP.md`, ce fichier                                                           | Les deux       | Voir « Versions » plus bas                              |

### Le chemin d'un nouveau besoin

1. Celui qui a le besoin écrit le contrat dans la spec de la feature : la route, qui peut l'appeler
   (rôles, double authentification), ce qu'elle reçoit, ce qu'elle renvoie, ses erreurs (code et statut
   HTTP), avec un exemple.
2. L'autre le relit et dit oui, ou propose un changement, **avant** de coder.
3. Frontend : la fonction du SDK avec ses types, puis l'écran. Tant que la route n'existe pas (404),
   l'écran dit « Bientôt disponible » ou fait sans.
4. Backend : la route exactement comme écrite, avec un test d'intégration qui envoie l'exemple du
   contrat.
5. Chacun coche sa ligne ici quand sa part est fusionnée et vérifiée ; l'écran se vérifie dans un
   navigateur une fois la route sur `main`.

Ça a déjà marché pour « Paramètres » (FEAT-030) : le contrat et le SDK ont été écrits d'abord
([`SPEC-030-03`](features/FEAT-030-parametres-admin/specs/SPEC-030-03.md)), puis les routes ont été
faites sans toucher à un seul fichier du frontend (PR #52 et #53).

### Ce qui fait dériver le contrat aujourd'hui

- Les formes des réponses sont écrites deux fois : dans l'API (par exemple `OrderDto` dans
  `orders.service.ts`) et à la main dans le SDK. C'est déjà arrivé : le SDK attendait un livreur dans
  chaque commande, que le serveur n'a jamais envoyé.
- Swagger (`/v1/docs`) ne tourne qu'en développement et ne décrit presque rien.
- **Proposition (décision du backend) :** mettre les types des réponses dans `packages/types`, pour que
  l'API et le SDK importent les mêmes ; et/ou une vérification automatique, `pnpm check:contract`, qui
  échoue quand le SDK appelle une route que l'API n'a pas. Le relevé du 13 déc. l'a fait à la main :
  183 routes, dont environ 155 appelées par le SDK ; les autres sont des webhooks, des routes de test,
  ou les écrans à faire ci-dessus.

### Versions

Chaque envoi change la version du `package.json` racine et ajoute une ligne au journal de
`ROADMAP.md` : deux pull requests en parallèle s'y croisent toujours. Règle : celui qui fusionne en
second met sa branche à jour depuis `main` juste avant, et prend alors le numéro suivant.

## 6. Ordre proposé, pour aller le plus vite possible

Proposition, à ajuster au premier point de suivi.

- **Semaine du 14 déc.** — Les urgences : A-01, A-02, A-03, B-01, B-02. Frontend : F-30 et F-31 (les
  écrans de l'argent, routes déjà là) ; F-01 et F-20 commencés. Backend : B-10, B-20.
- **Semaine du 21 déc.** — Frontend : F-50, F-51, F-53 (dès B-10), F-38 (dès B-20), F-02, F-32.
  Backend : B-33 (ou la décision A-10), B-26, B-21, B-22, B-23.
- **Semaine du 28 déc.** — Toutes les lignes P0 du logiciel finies et vérifiées sur de vrais téléphones.
  Puis les P1, des deux côtés, dans l'ordre de ce fichier.
- **Pendant le pilote** — les P1 restants, puis les P2. **Après le pilote** — les P3, dont
  l'application client Expo (F-60).
