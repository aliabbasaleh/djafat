# Plan de suivi DJAFAT — frontend, backend et le reste

> **Mis à jour le 27 déc. 2026** (revue CTO du parcours commercial du 23 déc. : § 1 bis ; le site client, FEAT-045 ;
> l'application livreur, FEAT-046 ; la console admin, FEAT-047 ; la console restaurant, FEAT-048), sur `main` en
> 0.54.1, la branche `feat/resto-finitions` en 0.55.0 ; dernières cases cochées : F-04, F-06, F-73, F-85 (0.52.0 ;
> F-05 retiré), F-70 (0.52.1), F-86 et F-81 pour le front (0.53.0), F-88 et F-36 (0.54.0), F-87 (0.55.0).
> Établi à partir du code lui-même (les 183 routes de l'API, le SDK, les écrans des cinq
> applications), de [`ROADMAP.md`](ROADMAP.md), des dossiers [`features/`](features/) et de l'audit
> [`docs_2/`](../docs_2/FINDINGS.md).
>
> **Frontend :** `mainoufils` — `apps/web`, `apps/admin`, `apps/restaurant`, `apps/courier`,
> `apps/mobile`, `packages/ui`, `packages/tokens`.
> **Backend :** `aliabbasaleh`, propriétaire du dépôt — `apps/api`, `apps/worker`, Prisma,
> `packages/core`, le serveur.
> **But :** démarrer le pilote à N'Djamena le plus tôt possible.

**Urgent depuis la revue du 23 déc. :** les sauvegardes et les clés hors du serveur (A-01, B-89), puis le
déblocage des PR #61 et #67, puis la livraison échouée et le code bloqué (B-88, B-60), puis l'argent des
espèces (B-65). L'ordre complet est au § 6, les règles de lancement au § 1 bis.

**Urgent la semaine du 14 déc. (à relire au prochain point de suivi) :** A-01 (essai Oracle, **vers le
16 déc.**), B-01 (PR #53), B-31 (PR #58 : une ligne de test à ajouter), A-02 (déploiement de la 0.40.x),
A-03 (règles du contrat API).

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
- **Le pilote démarre quand toutes les lignes P0 des trois parties sont cochées** et que les règles de
  lancement du § 1 bis sont tenues.

## 1. Où on en est

| Portail                 | Fait                                                                                                                                                                                                                                                            | Reste surtout                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Site client             | Prêt pour le pilote : recherche, restaurants, plats, panier sans compte, commande en une page (espèces ou mobile money), « Mes commandes » avec suivi et code, compte, adresses, toutes les connexions                                                          | Essai sur de vrais téléphones, textes légaux définitifs                                           |
| Console restaurant      | Prête : inscription en 5 étapes, tableau des commandes (sonnerie, refus, pause), menu avec photos et options, horaires, historique, relevé, papiers                                                                                                             | Essai dans un vrai restaurant ; options, versements (backend)                                     |
| Console admin           | Prête pour le quotidien : accueil, commandes, demandes, livreurs, utilisateurs, remboursements, versements, finance (soldes, reçus, relevés des opérateurs), alertes et cloche, quartiers, commande par téléphone, événements bloqués, « Paramètres » en partie | Le paiement, l'adresse et le livreur d'une commande (B-20, B-22) ; infos du support               |
| Application livreur     | Prête : inscription dans l'application, dossier, « En ligne » écran allumé, offre qui sonne, bannière sans réseau, livraison pas à pas avec carte, code et montant à encaisser, gains, retraits                                                                 | Nouvelle construction et essai sur de vrais téléphones ; où envoyer ses espèces (B-15)            |
| Application client Expo | 6 écrans de base                                                                                                                                                                                                                                                | Phase 7, après le pilote                                                                          |
| Serveur                 | En ligne sur djafat.com ; mis à jour le 12 déc. au soir (routes de la 0.38.0 présentes, page « Événements bloqués » de la 0.40.0 absente) ; état non revérifié depuis                                                                                           | Déployer `main` (A-02), copie externe (A-01, B-89), surveillance (B-02), production réelle (B-90) |

## 1 bis. Revue CTO du 23 déc. 2026 — ce qui bloque le lancement commercial

Relecture du parcours « commande → livraison → argent → exploitation » sur le code de `main` en 0.51.1
(`769d4e6`). Les constats viennent de la **lecture du code** : aucun n'a été rejoué en exécutant le logiciel, et
rien n'a été vérifié sur le serveur de production (pas d'accès). Les repères `E1` à `E16` sont ceux de la
revue : ils servent à retrouver une preuve, jamais à remplacer un numéro de tâche. Une tâche existante est
**complétée** quand elle couvrait déjà le sujet ; une tâche n'est **créée** que si rien ne le couvrait
(B-88 à B-91, F-84, A-15 à A-19).

### Ce qui passe en P0

- **Livraison échouée ou annulée après la récupération (E1).** Le livreur ne peut déclarer un échec qu'après avoir
  récupéré la commande (B-11), mais la commande ne suit pas : elle reste « récupérée » ou « en route » pour
  toujours, et un paiement d'avance n'est jamais remboursé. Un client absent à la porte suffit à y arriver.
  → **B-88** (nouvelle) ; règles d'argent : **A-15 à A-17** ; procédure : **A-19**.
- **Code de livraison bloqué ou expiré (E10).** Après cinq essais faux, ou quand le code a plus de quatre heures, le
  livreur ne peut plus finir la livraison, et l'équipe n'a aucun moyen de le faire à sa place. → **B-60** (P1 → P0).
- **Règlement des espèces (E3, `PAY-08`).** L'encaissement d'une livraison en espèces n'est qu'une réaction en
  mémoire, sans reprise : le défaut décrit par `PAY-08` est réel et atteignable. → **B-65** (P1 → P0).
- **Sauvegardes et clés (`OPS-06`).** Rien ne prouve qu'une copie de la base, des photos et des clés d'`.env.prod`
  existe hors du serveur, dont l'essai Oracle arrive à échéance. → **A-01**, **B-02** (complétées), **B-89**
  (nouvelle).
- **Passage de la démo à la production.** Le mode réel existe, mais aucune procédure ne convertit un serveur
  installé en démo, et rien n'indique qu'il ait été rejoué sur un hôte vierge. → **B-90** (nouvelle), **A-02**
  et **B-70** (complétées).

### Ce qui reste P1 ou P2 (même revue, rattaché à des tâches)

- **E2 (P1)** : le signal « absent à la porte » de FEAT-015 compte des lignes d'historique que E1 empêche
  d'écrire → B-88 (point 4).
- **E6 et E7 (P1)** : les réactions en mémoire (paiement → commande, commande prête → livraison, livraison →
  espèces) n'ont ni reprise ni détection, et un transfert mobile money à la porte n'a pas d'échéance → **B-91**
  (nouvelle). La migration complète d'`ARCH-01` reste en B-67 (P2).
- **E8 (P1)** : un livreur qui accepte puis disparaît ne peut pas être remplacé → B-11 (complétée) ; d'ici là, la
  procédure A-19.
- **E9 (P1)** : une commande en espèces annulée après la préparation ne rapporte rien au restaurant → décision
  A-17, puis B-33 et A-10.
- **E11** : les versements aux restaurants (`PAY-06`) sont B-33 et A-10, déjà P0 ; le minimum de commande que le
  serveur n'applique pas (`ORD-03`) est B-61 (P1, complétée).
- **E12** : une branche locale non publiée contient deux tâches du worker utiles à E3, E6 et E7 → B-65 et B-91.
- **E13 à E16 (P2)** : « Prête » en deux transactions, routes sans `Idempotency-Key`, idempotence des paiements,
  paiement `needs_review` sans sortie → B-67 (complétée). Aucun ne bloque le pilote.

### Pull requests qui bloquent des P0 (état au 23 déc.)

- **PR #61** (B-10, F-53 ; E4) : ouverte le 13 déc., dernière mise à jour le 14 déc., **en conflit avec `main`** ;
  son dernier échec de CI est le parcours dans un navigateur. Elle touche les mêmes fonctions que B-88 et B-65
  (`orders.service.ts`, `payments.service.ts`, `deliveries.service.ts`, `mobile-money-receipts.service.ts`) et
  ajoute une réaction **en mémoire**, `payment.door_claimed` : la rendre durable ou transactionnelle avant de la
  fusionner (même défaut qu'`ARCH-01`), pour ne pas en ajouter une de plus.
  **27 déc. : fait sur la PR (0.58.0)** — la déclaration et l'événement `payment.door_claimed` partent dans la même
  transaction (boîte d'envoi) ; `orders` le traite aussi depuis le relais, une seule marque par paiement (ligne de la
  commande verrouillée). Mise à jour depuis `main` (0.57.0). Reste : CI verte sur Linux et Windows, puis la fusion.
- **PR #67** (B-20, F-38 ; E5) : documentation seulement, ouverte le 14 déc., **en conflit avec `main`**. Y inscrire
  l'issue d'une livraison échouée après la récupération (B-88) dans le contrat « commande côté livreur ». Elle
  réécrit les lignes B-20 et F-38 de ce fichier : la rebaser sur cette version.
  **28 déc. : fait** — issue de l'échec écrite (§12.8), §12.5 tranché, PR mise à jour depuis `main`.
- **PR #65** (B-02) : ouverte le 13 déc., dernière mise à jour le 14 déc., **en conflit avec `main`** ; son dernier
  échec de CI est aussi le parcours dans un navigateur. **27 déc. :** à jour avec `main` (0.56.2), sans conflit ; la
  relecture a trouvé deux cas où `restore-check.sh` écrivait « OK » sans avoir fini (une requête de contrôle en
  échec, un signal reçu après la restauration), corrigés et prouvés sous `dash` (10/10 avec, 7/10 sans) ; CI à
  relancer de jour, puis fusion par le CTO.
- **PR #78** (le lanceur du parcours dans un navigateur sous Windows) : ouverte, ses contrôles passent sauf
  `pnpm audit`. **PR #79 et #80** (dépendances) : `#79` remplace `plist` par la 5.0.1 ; `#80` contient `#79` et
  ajoute une **exception datée** (jusqu'au 5 janv. 2027) pour sept avis de `cron-parser` et de `domutils`, avec une
  version minimale de Node (`^20.19.0 || >=22.12.0`). **`#80` est fusionnée le 26 déc.** (0.51.3, `50e7a1b`), tous
  ses contrôles verts ; `#79`, qu'elle contient, est marquée fusionnée avec elle. **Une exception d'audit n'est pas une correction** :
  les sept avis restent ouverts, l'examen du 5 janv. 2027 est à tenir, et l'atteignabilité de `cron-parser` et de
  `domutils` n'a été lue que dans le code, jamais exécutée. Ce n'est pas un P0 du pilote ; c'est un risque suivi.
- Pour #61 et #65, ce dernier échec a été lancé après 22 h à N'Djamena : signature probable de `TEST-13`, corrigé
  sur `main` par la PR #68. À relancer de jour après la mise à jour depuis `main`. Les trois PR sont à **relire
  avant** d'être fusionnées (étapes 1 et 2 du § 6).

### Règles de lancement (CTO, 23 déc.)

Elles s'ajoutent à « toutes les lignes P0 sont cochées ». Quand l'une n'est pas tenue, le pilote ne démarre pas,
ou le moyen de paiement concerné reste fermé.

1. **Aucun moyen de paiement n'ouvre avant que son parcours soit vérifié de bout en bout** : commande, paiement,
   livraison, écritures du grand livre, remise de l'argent.
2. **Pas de lancement en espèces tant que B-65 est ouvert** (E3) : l'encaissement d'une livraison peut ne jamais
   être écrit.
3. **Pas de mobile money sans un essai réel de bout en bout et un rapprochement financier validé** : vrais numéros
   marchands (A-04), reçus et rapprochement (F-30, B-22, F-47), décision A-18.
4. **Une procédure opérationnelle pour les livraisons échouées** (A-19) avant le premier client réel, même quand
   B-88 et B-60 sont faits.
5. **Une sauvegarde hors du serveur et une restauration vérifiée** (A-01, B-89, B-02) avant le premier client
   réel : base, photos et clés.
6. **Le passage de la démo à la production a ses conditions** (B-90) : `MODE=live`, aucun compte de démonstration,
   vrais canaux de connexion et de paiement, premier `super_admin` créé, sauvegarde et restauration vérifiées ; il
   se joue d'abord à blanc sur un hôte vierge.
7. **F-11, F-45 et F-82 ne retardent aucun P0**, sauf une sous-fonction déjà identifiée : les alertes « aucun
   livreur trouvé » et « livraison échouée » pour l'équipe (voir F-45 ; faites, FEAT-049, 0.56.0).
8. **Un événement émis en mémoire n'est pas un traitement durable.** Tant que B-91 n'est pas fait, un paiement
   d'avance réussi dont la commande n'est pas placée n'est jamais remboursé (B-91 a) : **B-91 passe P0 dès qu'un
   moyen de paiement d'avance s'ouvre** (décision A-18). Aucun test unitaire ne vaut preuve d'un de ces parcours : il
   faut le test d'intégration qui arrête l'API entre le commit et la réaction.

### Le pilote de janvier 2027, en un coup d'œil

Rien de neuf ici : un renvoi vers ce qui précède. Un point n'est « prêt » que s'il est coché **et** vérifié (§ « Comment
se servir de ce fichier ») ; sinon il reste NON TESTÉ ou BLOQUÉ.

| Classe                             | Quoi                                                                                                                                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **P0 bloquants**                   | B-88 (échec après récupération), B-60 (code bloqué), B-65 (espèces), A-01 + B-89 + B-02 (copie hors serveur, clés, restauration), B-90 + A-02 (démo → production), B-10 (PR #61, fusionnée ; F-53 fait), B-20 + F-38 (PR #67), B-33 / A-10, F-20 |
| **P1 reportables, sous condition** | B-91 (P0 si paiement d'avance), B-12 (le `courierId` : à faire avec B-88), B-11, B-61, F-55, F-84 ; F-11 et F-82 ne retardent aucun P0 (règle 7)                                                                                                 |
| **P2 différables**                 | B-67 (E13 à E16) (F-45 : fait, 0.59.0)                                                                                                                                                                                                           |
| **Décisions du dirigeant**         | A-15, A-16, A-17, A-18, A-10, A-09 ; A-01 (compte Oracle) ; A-19 (procédure)                                                                                                                                                                     |
| **Non fait, non daté**             | Aucun essai de bout en bout en espèces ou en mobile money n'a été rejoué ; aucun accès au serveur de production n'a servi à cette revue                                                                                                          |

### Décisions attendues du dirigeant

Le code ne peut pas les prendre à la place de DJAFAT. Chacune est une ligne ouverte du § 4, qui dit ce que le
code fait aujourd'hui et ce qu'elle débloque ; aucune réponse n'est proposée dans ce fichier.

- **A-15** : le client est absent après la récupération — qui supporte la perte ?
- **A-16** : une commande payée d'avance n'est pas livrée après la récupération — la rembourse-t-on ?
- **A-17** : le restaurant a préparé, puis la commande est annulée — est-il payé du plat, et par qui ?
- **A-10** (complétée) : la politique de versement aux restaurants.
- **A-18** : mobile money ouvert ou fermé pendant le pilote.
- **A-09** (complétée) : le restaurant du premier essai réel (F-20).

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
      **Complété le 27 déc. (0.56.4, audit `FE-19`) :** un cas manquait, le téléphone ou l'ordinateur en veille plus de
      15 minutes. Le serveur refuse alors la reconnexion en direct, et la page de la commande comme le tableau du
      restaurant ne la reprenaient jamais. Corrigé pour le site et la console restaurant (la console admin l'avait déjà).
      L'application livreur et l'application client Expo gardent l'ancien code : lu, pas essayé.
- [ ] **F-03** (P0) Mettre les textes définitifs dans `/conditions`, `/confidentialite`, `/a-propos` et
      `/contact`, et dans ceux des livreurs et des restaurants. Attend A-08. **Brouillons complets écrits le 1er janv. (FEAT-051,
      0.59.0)**, à la demande de l'utilisateur : généraux, conformes à ce que le service fait aujourd'hui, et marqués
      « Texte provisoire » jusqu'à l'accord des spécialistes. « Au cas par cas » est écrit là où rien n'est décidé
      (A-15, A-16). **À fournir ou à vérifier par les spécialistes :**
      (1) l'identité de l'entreprise : dénomination, siège, RCCM, NIF, horaires de l'équipe (WhatsApp, appels, e-mail et
      ville sont donnés par l'utilisateur le 1er janv. et déjà écrits dans les pages) ;
      (2) le rôle d'intermédiaire de DJAFAT, le moment où la vente est conclue, les responsabilités de chacun ;
      (3) l'annulation et le remboursement : gratuit avant la préparation, remboursement en totalité avant la remise au
      livreur, délais de remboursement et de réclamation ;
      (4) le paiement en espèces décidé automatiquement selon l'historique du compte (FEAT-015) ;
      (5) l'âge minimum, les tribunaux compétents, une version en arabe ;
      (6) les données : les durées de conservation, l'envoi hors du Tchad (serveur, SMS, WhatsApp, cartes), la
      déclaration à l'autorité. Références trouvées, à confirmer sur les textes officiels : loi n° 007/PR/2015
      (données personnelles) et son décret n° 075/PR/2019, loi n° 008/PR/2015 (transactions électroniques), autorité :
      ANSICE. Aucune n'est citée dans les pages.
      **La mention « Texte provisoire » est partie (0.62.0, F-92), à la demande de l'utilisateur : les textes ne sont
      toujours pas relus.** À relire aussi : les deux textes des livreurs (`apps/courier/lib/legal.ts`) et les deux des
      restaurants (`apps/restaurant/src/app/{terms,privacy}/page.tsx`), dont (7) le statut du livreur. Ensuite, changer la
      date de la version dans chaque texte. Les contrats des livreurs et des restaurants restent A-07.
- [x] **F-92** (P1) Les pages d'information, chaque portail avec les siennes (demande de l'utilisateur du 1er janv.).
      **Fait (FEAT-053, 0.62.0, PR #108) :** les cinq pages du site ont le même dessin et ne parlent
      qu'aux clients ; « Contact » a quatre petites cartes, dont la ville ; « À propos » dit DJAFAT,
      pourquoi il existe, sa mission, sa vision et ses valeurs. Le livreur et le restaurant ont leurs conditions et leur page
      de confidentialité dans leur portail ; l'inscription n'ouvre plus celles du site. **À confirmer par l'utilisateur :**
      les mots de la mission, de la vision et des valeurs (FEAT-053-Q10).
- [ ] **F-94** (P2) Une seule carte pour se connecter et s'inscrire, la même sur les quatre portails (demande de l'utilisateur du
      2 janv.). Écrit et essayé (FEAT-055, 0.65.0), à fusionner : la photo du plat est partie ; la page du client ne montre que la
      carte. **Reste à** l'utilisateur de l'essayer.
- [x] **F-89** (P1, confirmée par l'utilisateur le 1er janv.) Dire sous « Créer mon compte » et sous « Commander » que continuer vaut
      acceptation des conditions, avec les deux textes. **Fait (0.59.0, 1er janv., FEAT-051, SPEC-051-11)** : une phrase, lue sur un
      téléphone dans la barre de « Commander » ; « Confidentialité » est donnée à lire, pas à accepter. Les mots restent à relire
      par les spécialistes (F-03). Dans l'application client Expo aussi (0.59.2) : les deux textes s'ouvrent dans le navigateur du
      téléphone. À savoir : un numéro inconnu qui se connecte par un code SMS reçoit un compte sans passer par « Créer mon compte » ;
      il lit la phrase à sa première commande.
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
      F-86, F-87, F-88). La même règle pour les portails livreur (0.53.0), admin (0.54.0) et restaurant (0.55.0), avec
      leur PR ; depuis la 0.55.0, le site n'a plus aucun formulaire de livreur ni de restaurant, et l'application
      client Expo ne crée plus que des comptes de client (FEAT-046-Q30).
- À brancher quand le backend est prêt :
  - [ ] **F-07** (P1) Le nom du restaurant dans « Mes commandes », sans relire la liste publique.
        Attend B-41.
  - [x] **F-08** (P1) La recherche par début de mot. **Fait (0.60.0, PR #105, SPEC-027-02 v4) :** « Au
        menu » propose les restaurants qui servent ce qu'on tape. Les suggestions par le nom restent dans le navigateur : elles
        répondent sans attendre le réseau.
  - [ ] **F-09** (P1) Les opérateurs mobile money et les espèces permises, affichés avant « Commander ».
        Attend B-43.
  - [ ] **F-10** (P1) Une note pour le livreur au moment de commander. Attend B-45.
  - [x] **F-11** (P1) La notification « Le livreur est parti avec votre commande ». **Fait (FEAT-051, 0.59.0) :** un
        message, une fois, sur n'importe quelle page du site, avec « Suivre ». Le site fermé, rien ne part (B-46,
        temps réel seulement).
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
- [x] **F-21** (P1) Les notifications du restaurant (cloche). **Fait (FEAT-051, 0.59.0) :** une commande annulée par
      l'équipe ou le client est dite en haut de chaque page, avec un son, jusqu'à « Vu » ; la cloche garde 24 heures
      les annulations, le livreur trouvé et la commande partie. Le serveur ne garde rien (B-30, temps réel seulement) :
      la console compare ses lectures, et garde les nouvelles sur l'appareil.
- [ ] **F-22** (P1) Changer, ajouter ou retirer une option dans un groupe existant. Attend B-31. Les
      fonctions du SDK arrivent avec la PR #58 (`addOption`, `updateOption`, `disableOptionGroup`,
      `enableOptionGroup`).
- [ ] **F-23** (P1) Les versements et les ventes par jour dans le Relevé. Attend B-33.
- [ ] **F-24** (P2) Le retard compté depuis l'acceptation, et non depuis l'arrivée. Attend B-32.
- [ ] **F-25** (P2) Une pause qui se lève toute seule après une durée choisie. Attend B-34.
- [x] **F-87** (P1) S'inscrire dans la console restaurant, à son adresse (`resto.djafat.com`), et non plus sur le site
      (demande de l'utilisateur du 26 déc., FEAT-045-Q36) : « Pas encore de compte ? Inscrire mon restaurant » ouvre
      le formulaire en deux étapes de la console (« Vous », puis le nom du restaurant et son quartier ;
      `POST /auth/register`, puis le code), suivi du dossier en 5 étapes déjà là ; un compte qui existe déjà,
      connecté, inscrit son restaurant là aussi (`POST /me/roles/restaurant`) au lieu de « Ce compte n'est rattaché à
      aucun restaurant DJAFAT. ». Le formulaire du restaurant sur le site (`/compte?inscription=restaurant`,
      `/profil?devenir=restaurant`) part avec cette PR. Rien de nouveau côté serveur. **Fait (0.55.0, 27 déc.,
      FEAT-048)** : « Inscrire mon restaurant » ouvre l'inscription de la console (« Vous », « Votre restaurant », le
      code par e-mail), puis « Compte restaurant créé » et « Compléter mon dossier » ; un compte sans restaurant voit
      « Inscrire mon restaurant avec ce compte » au lieu du refus (son adresse et son code d'abord s'il n'en a pas de
      confirmée), rien n'étant gardé dans le navigateur avant la fin ; les anciens liens du site ouvrent l'inscription
      du client et « Mon profil » habituel.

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
      rôles finance et admin). Attend B-22 : le panneau d'une commande n'a pas le numéro du paiement à rembourser
      (FEAT-047, 27 déc.). Depuis la 0.57.0 (FEAT-050), le panneau lit les paiements, sans bouton : à vérifier
      avant, `POST /payments/:id/refund` refuse les portefeuilles marchands (`refund: false`, réponse 409).
- [x] **F-35** (P2) Saisir le relevé d'un opérateur dans Finance (`POST /admin/settlements` : ce que
      l'opérateur dit avoir versé sur une période, comparé au grand livre). **Fait (FEAT-051, 0.59.0) :** « Saisir un
      relevé », le net calculé, « Écart à vérifier » quand il n'est pas le net attendu. Le grand livre ne distingue pas
      les opérateurs : son solde est donné en aide, la personne écrit ce qu'elle attend.
- [x] **F-36** (P2) Désactiver sa double authentification et « Se déconnecter de tous les appareils »
      (`POST /auth/mfa/disable`, `POST /auth/logout-all`). **Fait (FEAT-047, 0.54.0)** : « Sécurité » ouverte à
      toute l'équipe ; « Vos sessions » et « Se déconnecter de tous les appareils », confirmé, ramène à la connexion
      (le support n'a que cela) ; la double authentification activée, « Désactiver la double authentification »
      demande un code frais, même actions protégées ouvertes.
- [ ] **F-37** (P2) Livraisons à la main : voir, créer, annuler une livraison (`GET /deliveries/:id`,
      `POST /deliveries`, `POST /deliveries/:id/cancel`). Attend B-28 (savoir si ces routes sont faites
      pour l'équipe).
- [x] **F-88** (P2) L'équipe dans la console admin, à son adresse (`admin.djafat.com`) (demande de l'utilisateur du
      26 déc., FEAT-045-Q36) : la connexion y est déjà ; l'inscription, à décider avec l'utilisateur avant ce portail.
      Aujourd'hui, un administrateur donne le rôle à un compte qui existe (« Utilisateurs »,
      `POST /admin/users/:id/roles`, avec la double authentification) ; l'API n'a pas d'inscription de l'équipe.
      **Fait (FEAT-047, 0.54.0)** : « Pas encore de compte ? Créer un compte » sur la connexion ouvre l'inscription de
      la console (un compte DJAFAT ordinaire, le code par e-mail, aucune session gardée), puis « Compte créé » dit de
      donner son numéro à un administrateur, qui le retrouve dans « Utilisateurs » tapé avec des espaces ; le refus
      d'un compte sans rôle dit comment obtenir l'accès. Rien de nouveau côté serveur.

À brancher quand le backend est prêt :

- [ ] **F-38** (P0) Le livreur d'une commande dans son panneau. Attend B-20. Contrat validé
      ([`30`](30-bloc-9-admin-operations-security.md) §12) : `courierId` sur `GET /admin/orders/:id` (route de
      l'équipe, B-22), nom et numéro par `GET /admin/users/:id` ; l'issue d'une livraison échouée après la
      récupération y est décrite (§12.8). Peut démarrer sans attendre l'implémentation.
- [ ] **F-39** (P1) Chercher une commande par numéro ou par date. Attend B-21.
- [ ] **F-40** (P1) L'adresse, le paiement et l'historique d'une commande dans son panneau. **L'écran est écrit**
      (FEAT-050, 0.57.0) sur le contrat de la PR #89 ; il paraît de lui-même quand le serveur a les deux routes.
      Attend B-22 : à essayer avec le vrai serveur, puis à cocher.
- [ ] **F-41** (P1) Le nom du restaurant dans la liste des commandes, aussi pour le support. Attend B-23.
- [ ] **F-42** (P1) « Paramètres » : le mobile money et les contacts enregistrés pour de vrai.
      Les contacts : faits (0.63.0), et montrés par le site, la console restaurant et l'application livreur. Le mobile
      money attend B-26.
- [ ] **F-43** (P2) L'Accueil lit ses nombres et les chiffres du jour en une demande chacun (aujourd'hui
      jusqu'à dix pages de commandes). Attend B-24.
- [ ] **F-44** (P2) Relancer un événement bloqué depuis sa page. Attend B-25.
- [x] **F-45** (P2) Les notifications de l'équipe (cloche). **Revue du 23 déc. :** ne retarde aucun
      P0. **Le sous-ensemble mis à part est fait (FEAT-049, 0.56.0, demandé par l'utilisateur le 27 déc.) :** pour les
      administrateurs et le support, une barre en haut de chaque page de la console, avec un son que chacun peut
      couper, pour une commande « Prête » depuis 5 minutes sans livreur et pour une livraison échouée, gardée jusqu'à
      « Vu ». Ses limites : il faut une page de la console ouverte au moment de l'échec ; la console trouve elle-même
      les commandes sans livreur, car le serveur n'envoie presque jamais `delivery.searching_no_courier` (B-99).
      **La cloche est faite (FEAT-051, 0.59.0) :** ces alertes, et « Paiement à vérifier » (`payment.needs_review`, que
      rien ne montrait), gardées 24 heures sur l'ordinateur ; une ligne ouvre la commande. Le serveur ne garde rien
      (B-27, temps réel seulement) : un événement reçu console fermée n'y paraît pas.
- [ ] **F-84** (P1) Résoudre depuis le panneau d'une commande les deux impasses de la livraison : une livraison
      échouée ou annulée après la récupération (annuler avec un motif et la double authentification, voir l'issue
      et le remboursement) et un code de livraison bloqué ou expiré (réémettre le code ou terminer la livraison).
      Même panneau que F-40. Attend B-88 et B-60. Tant que l'écran n'existe pas : la procédure de A-19, la route
      est appelée à la main par le propriétaire. **Passe en P0** si le CTO refuse cette solution d'attente.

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
- [x] **F-53** (P0) Le montant à encaisser chez le client, dans la course (`amountToCollect`, B-10, PR #61). **Fait
      (FEAT-051, 0.59.0) :** le montant au-dessus du grand bouton, ou « Déjà payé », « Paiement par transfert annoncé »,
      « Montant à vérifier » avec « Appeler DJAFAT ». Vérifié dans Chrome (application web), sur le vrai serveur du banc ;
      dans l'application Android avec F-50.
- [ ] **F-54** (P1) Signaler un problème avant la récupération ; « Je suis au restaurant » enregistré sur
      le serveur. Attend B-11.
- [ ] **F-55** (P1) Revenir tout de suite à l'attente quand une offre expire. Attend B-12.
- [ ] **F-56** (P2) Mettre Expo à jour (alertes de sécurité de l'outil de construction, tâche T-105).
- [ ] **F-57** (P2) Changer de fournisseur de fonds de carte si besoin. Attend A-13.
- [ ] **F-59** (P1) Donner au livreur le numéro marchand DJAFAT où envoyer ses espèces. Attend B-15.
- [ ] **F-58** (P3) Les offres quand l'application est fermée, la position en arrière-plan. Attend B-14.
- [x] **F-86** (P1) S'inscrire dans l'application livreur, à son adresse (`livreur.djafat.com`), et non plus sur le
      site (demande de l'utilisateur du 26 déc., FEAT-045-Q36) : « Pas encore de compte ? Devenir livreur » ouvre le
      formulaire en deux étapes de l'application (« Vous », puis le véhicule, le quartier, la date de naissance et les
      conditions ; `POST /auth/register`, puis le code), suivi du dossier déjà là ; un compte qui existe déjà,
      connecté, devient livreur là aussi (`POST /me/roles/courier`) au lieu de « Ce compte n'est pas enregistré comme
      livreur DJAFAT. ». Le formulaire du livreur sur le site (`/compte?inscription=livreur`,
      `/profil?devenir=livreur`) part avec cette PR. Rien de nouveau côté serveur. **Fait (0.53.0, 27 déc., FEAT-046)** :
      « Devenir livreur » ouvre l'inscription de l'application (« Vous », « Votre activité », le code par e-mail),
      puis « Compte livreur créé » et « Compléter mon dossier » ; un compte sans le rôle voit « Devenir livreur avec ce
      compte » au lieu du refus (son adresse et son code d'abord s'il n'en a pas de confirmée), rien n'étant gardé sur
      l'appareil avant la fin ; le formulaire du livreur a quitté le site, dont les anciens liens ouvrent l'inscription
      du client. Sur un ordinateur, la connexion et l'inscription ont la photo à côté, sur toute la fenêtre.

- [x] **F-91** (P1) L'application livreur sur toute la largeur d'un téléphone, d'une tablette et d'un ordinateur (demande de
      l'utilisateur du 1er janv.). **Fait (FEAT-052, 0.61.0, SPEC-052-05, PR #107) :** la colonne de
      480 px disparaît ; les onglets passent à gauche dès 905 px ; chaque écran a deux colonnes quand la place le permet.

### 2.5 Application client Expo (`apps/mobile`) — après le pilote

- [ ] **F-60** (P3) Phase 7 : mettre l'application au niveau du site (commande en une page, mobile
      money, suivi, compte, connexions, notifications), puis l'arabe (audit `I18N-01`). Les
      notifications sur le téléphone attendent B-14.

### 2.6 Commun à tous les portails

- [x] **F-70** (P1) Finir la vérification de `TEST-10` : deux passages Windows de plus (deux tests de
      connexion du site au bord de la limite de 5 s). **Correction faite (0.42.1, 13 déc.)** : `Errors.spec.tsx` tape aussi sans délai (7 tests : 740 → 443 ms en local) ; reste à voir trois passages Windows de suite.
      **Corrigé de nouveau (0.52.0, 25 déc., FEAT-045) ; fait (0.52.1, 26 déc.)** : 26 passages Windows de suite sans
      échec depuis la correction (13 au 24 déc.) ; le plus lent des tests de connexion de chaque passage de 1,5 à
      4,2 s (SPEC-029-03-SC01, 4 163 ms le 18 déc.), donc pas encore « bien sous la limite ». Ce test et
      SPEC-029-03-SC02 remplissent maintenant le compte d'un seul changement par champ (`setAccount`), le chemin vers
      le code et non ce qu'ils vérifient ; leurs vérifications ne changent pas, et `Steps.spec.tsx` et
      `Errors.spec.tsx` tapent toujours le compte touche par touche (FEAT-045-Q23). Le passage Windows de sa pull
      request (PR #82, le 26 déc.) : SPEC-029-03-SC01 en 535 ms, le plus lent des tests de connexion en 1 625 ms
      (SPEC-029-04-SC01) — bien sous la limite.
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
- [x] **F-81** (P2) Envoyer l'application livreur déjà compressée : Caddy compresse à la volée en `zstd` rapide (382
      Kio) ; compressé à l'avance au plus fort, le même fichier ferait 293 Kio en Brotli (−23 %). Produire les `.br` et
      `.zst` à la construction (`build:web`) et servir avec `file_server { precompressed br zstd gzip }` — la ligne du
      `Caddyfile` de la production est à voir avec `aliabbasaleh` (le serveur) ; le banc la recopie. Vu le 19 déc.
      (FEAT-040). **Fait pour le front (0.53.0, 27 déc., FEAT-046)** : `build:web` écrit les copies `.br` (Brotli 11) et
      `.zst` (zstd 19) des fichiers de texte, gardées si plus petites, et le banc les sert. Sur la construction de
      `main` (1 229 257 octets), le fichier principal fait 301 139 octets en Brotli au lieu de 372 031 compressé à la
      volée (−19 %) ; avec les écrans de cette version (1 268 883 octets en 0.53.1), le banc l'envoie en 309 737 octets. La
      ligne de la production : B-96.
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
      simplement parce que la bannière réseau fonctionne. **La bannière est dans les quatre portails** : le site
      (0.49.0), l'application livreur (0.53.0), la console admin (0.54.0), la console restaurant (0.55.0, FEAT-048 :
      « Hors connexion : les nouvelles commandes n'arrivent pas. Vérifiez votre réseau. »). Tout le reste est à faire.
      **Partage proposé (19 déc., `mainoufils`, à confirmer ensemble) :** la bannière du site (coupure
      détectée, dite, retour de la connexion ; R-11 de `REFONTE-CE-QUI-RESTE.md`) dans FEAT-042, par
      `mainoufils` — **faite (0.49.0)** : `apps/web/src/lib/connectivity.ts`, une demande du site sans réponse ou
      l'événement `offline` du navigateur, vérification `GET /health` toutes les 15 s, rien n'est rejoué ; la file des nouveaux essais, les états « en attente / confirmée / à vérifier » et le
      côté serveur, par le propriétaire. **L'application livreur (0.53.0, 27 déc., FEAT-046)** : la même bannière, le
      module passé dans le SDK (`packages/sdk/src/connectivity.ts`, le site s'en sert aussi) ; sans réseau, l'accueil
      garde son écran et l'interrupteur, et dit sous lui qu'un « En ligne » n'est pas parti ; rien n'est rejoué
      (FEAT-045-Q21). **La console admin (0.54.0, 27 déc., FEAT-047)** : la même bannière en haut des pages de la
      console connectée (pas sur la connexion ni l'inscription, qui disent le réseau dans leur phrase) ; rien n'est
      rejoué. La file des nouveaux essais reste à faire, côté serveur par le propriétaire.

- [x] **F-90** (P1) Après l'inscription, une page de bienvenue ; après l'envoi du dossier, une page « En attente de validation »
      avec le suivi, jusqu'à la décision (demande de l'utilisateur du 1er janv.). **Fait (FEAT-052, 0.61.0, SPEC-052-02 et
      SPEC-052-04, PR #107) :** la même dans la console restaurant et dans l'application livreur ; un
      e-mail confirme l'envoi (B-108). Reste possible : les icônes des catégories dans l'application client (F-60), qui les
      reçoit déjà.

### 2.7 Le frontend par objectif

- **Démarrer le pilote (P0) :** F-01, F-02, F-03, F-20, F-38, F-50 (faits : F-30, F-31, F-51, F-53).
- **L'argent juste (espèces et mobile money) :** F-47, F-59, F-23, F-34, F-46 (faits : F-30,
  F-31, F-35, F-51, F-53).
- **Le support pendant le pilote :** F-38, F-39, F-40, F-41, F-84, F-32.
- **Chaque portail chez lui (connexion et inscription à son adresse) :** F-86, F-87, F-88 (tous faits).
- **La qualité :** F-02, F-04, F-70, F-71, F-72, F-75, F-76, F-77, F-78, F-79, F-80, F-81 (faits : F-02, F-04, F-70,
  F-71, F-72, F-75, F-76, F-77, F-78, F-79, F-81 pour le front).

## 3. Backend — à faire par `aliabbasaleh`

Pour chaque nouvelle route, le contrat s'écrit d'abord (§5). Le détail de chaque besoin est dans le
dossier de la feature citée.

### 3.1 Tout de suite

- [ ] **B-01** (P0) PR #53 (papiers RCCM et NIF) : la mettre à jour depuis `main`, puis la fusionner
      quand tout est vert. Son échec Windows vient de deux tests de connexion du site (`TEST-10`),
      corrigés sur `main` après le départ de la branche : la mise à jour devrait suffire.
- [ ] **B-02** (P0) Installer la surveillance et le contrôle de restauration sur le serveur
      (`healthcheck.sh`, `restore-check.sh`, prêts depuis la 0.23.1 ; [`38`](38-exploitation-demo.md)).
      **Revue du 23 déc. :** la case est ouverte et rien dans le dépôt ne prouve que les deux scripts tournent sur
      le serveur. Leur durcissement est dans la **PR #65** (`fix/b-02-monitoring-restore` : le service ponctuel
      `migrate` distingué des services permanents, `/v1/ready` jugé sur son corps JSON, une base temporaire unique par
      passage, un résultat toujours écrit ; tests réels 16/16 et 7/8, le huitième — l'interruption — prouvé dans un
      conteneur Linux) : à rebaser sur `main`, relancer la CI de jour, relire, fusionner. Puis, sur le serveur : les
      deux tâches planifiées, `ALERT_NTFY_URL`, un contrôle externe ([`38`](38-exploitation-demo.md) §1), **un premier
      `restore-check.sh` réussi sur une vraie sauvegarde de production**, puis **une restauration complète,
      chronométrée, sur un hôte vierge** avec la copie et les clés de B-89. `restore-check.sh` ne vérifie pas encore
      que les valeurs chiffrées se relisent avec les clés : B-89.
      **27 déc. :** la PR #65 est à jour avec `main` et corrigée : `restore-check.sh` n'écrit plus « OK » après une
      requête de contrôle en échec ni après un signal (scénarios 9 et 10, et le scénario 6 qui ne visait pas le bon
      processus). Ces tests tournent contre un PostgreSQL isolé, **pas dans la CI**. Rien n'a tourné sur le serveur :
      la case reste ouverte.
      **Fait (0.59.3), 1er janv. 2027 :** la PR #65 est fusionnée depuis le 28 déc. (le texte du 27 ci-dessus la
      disait encore à fusionner). Sur le serveur, les **deux tâches planifiées sont installées et prouvées en
      service** (`crontab -l` de `ubuntu` : `healthcheck.sh` toutes les 5 min, `restore-check.sh` chaque lundi à
      09:30 UTC, soit après la sauvegarde de 08:43 — le contrôle porte donc sur la plus fraîche) : le journal
      système montre une exécution réelle (`CRON[2861672]: (ubuntu) CMD … healthcheck.sh`, 18:15:01Z) et
      `backups/.healthcheck.log` sa première ligne `OK`. Et **le premier `restore-check.sh` sur une vraie
      sauvegarde de production a réussi** : `djafat-2027-01-01T0843.dump`, 43 migrations restaurées (43 en
      service), 13 comptes, **0 groupe de grand livre déséquilibré**, PostGIS 3.5.2, 6 photos référencées et 0
      manquante dans `uploads-2027-01-01T0843.tar.gz` ; base temporaire supprimée et base en service intacte (la
      liste des bases est identique avant et après).
      **Fait (0.59.4), 1er janv. 2027 :** les alertes et la sonde externe. (a) `ALERT_NTFY_URL` est posé dans
      `.env.prod` (sujet de 24 lettres tiré sur le serveur ; il sert de mot de passe, donc il n'est écrit nulle
      part ailleurs — le lire avec `sudo grep ALERT_NTFY_URL …/.env.prod`). Chaîne prouvée de bout en bout, pas
      seulement la publication : une panne simulée par `CHECK_URLS` sur une adresse inexistante a fait passer
      `healthcheck.sh` en `PROBLEM` (code 1) et **l'alerte est partie** — le script n'a imprimé ni
      « (no ALERT_NTFY_URL) » ni « alert could not be sent », ses deux messages d'échec ; le passage de cron suivant
      a revu `OK` et envoyé l'alerte « rétabli », sans intervention. (b) La sonde externe est
      `.github/workflows/uptime.yml`, pas un prestataire tiers : toutes les 10 min, depuis GitHub, `/v1/health`,
      `/v1/ready` (jugés sur leur corps JSON, B-64 étant ouvert) et les quatre sites publics ; GitHub prévient par
      courriel quand un passage échoue. Aucun compte à ouvrir, et la sonde se relit en pull request. (c) Au
      passage, l'image MinIO modifiée à la main sur le serveur depuis le 29 nov. et jamais versionnée — qui faisait
      refuser `git pull` à chaque déploiement — est **épinglée par empreinte** dans
      `infra/deploy/docker-compose.prod.yml`, sur celle qui tourne déjà : le dépôt décrit enfin ce qui est déployé,
      et `:latest` ne peut plus changer le magasin d'objets en silence.
      **Chronométrage du rétablissement (1er janv. 2027, sur le serveur, acompte sur B-89) :** restauration de la
      base **et** de tous les contrôles d'intégrité, **4 s** ; extraction de l'archive photos, **moins d'1 s**
      (6 fichiers, 632 Ko) ; reconstruction des images et démarrage, **~25 min** (relevé du déploiement du soir).
      Conclusion utile pour le feu vert : **le temps de rétablissement n'est pas dominé par les données mais par le
      `docker build`** — à ce stade la base et les photos se restaurent en quelques secondes. Sur un hôte vierge, ce
      serait donc le poste principal, et il est réductible en publiant des images déjà construites dans un registre
      au lieu de reconstruire sur place (piste pour A-02 / B-90, non engagée).
      Restent ouverts, d'où la case non cochée : **l'abonnement au sujet ntfy depuis le téléphone du titulaire**
      (les alertes partent, mais personne ne les reçoit tant que ce n'est pas fait — c'est la seule action qui ne
      peut pas être faite à sa place, ni contournée par un renvoi vers son adresse e-mail, qui la confierait à un
      service tiers), et la restauration complète sur un **hôte vierge**, qui dépend de la copie et des clés de
      B-89 : le chronométrage ci-dessus a été fait sur le serveur lui-même, faute de second hôte.
- [ ] **B-88** (P0) **La fin d'une livraison échouée ou annulée après la récupération** (revue du 23 déc., E1 ; la
      dette n'était écrite que dans le code et dans [`25`](25-bloc-6-delivery-dispatch.md) §23). **Ce que fait le
      code** : le livreur peut déclarer l'échec depuis `picked_up` ou `on_the_way`
      (`packages/core/src/delivery/state-machine.ts:102-120`), mais la commande ne le suit pas : aucune transition
      ne quitte `picked_up` ou `on_the_way` vers `cancelled`
      (`packages/core/src/order/state-machine.ts:72-118`, la dette est notée dans le commentaire), l'erreur est avalée
      au niveau `debug` (`orders.service.ts:1290-1311`), l'annulation par l'équipe s'arrête à `courier_assigned`
      (`state-machine.ts:76-105`, `orders.service.ts:1090-1098`) et le remboursement n'agit que sur une commande
      `cancelled` ou `rejected` (`order-refunds.service.ts:87`). Résultat : la commande reste « en route » pour le
      client, le restaurant et la console, un paiement d'avance n'est pas remboursé, et le code bloqué de B-60 mène à la
      même impasse. **À faire** : (1) la commande suit `delivery.failed` et `delivery.cancelled` depuis `picked_up` et
      `on_the_way` (transition système), et l'équipe peut l'annuler avec un motif et la double authentification, comme
      une annulation par un admin aujourd'hui ; (2) l'issue est écrite dans l'historique de la commande, sans avaler
      d'erreur ; (3) la règle d'argent décidée en A-15 à A-17 (remboursement du paiement d'avance, part du restaurant,
      espèces non encaissées) ; (4) **E2 (P1)** : le compte des « absences » du client (`getCustomerTrustSignals`,
      `orders.service.ts:545-571` ; `cod-trust.ts` : deux absences ferment les espèces) lit des lignes d'historique
      (`delivery.failed`) qui ne sont pratiquement jamais écrites ; après (1), ne compter que les échecs d'après la
      récupération — sinon un problème côté restaurant pénaliserait le client — et refaire de jour la vérification de
      FEAT-015 (son procès-verbal du 9 nov. a tourné à 23 h, quand un compte neuf se voit déjà refuser les espèces :
      `features/FEAT-015-cod-trust-score/e2e-demo.md`) ; (5) un test d'intégration : récupération, échec, état final de
      la commande, remboursement, grand livre équilibré, rejeu sans doublon. Même branche que B-60 et que le
      `courierId` de B-12. Les transitions et la sortie de l'équipe n'attendent pas les décisions ; seule la règle
      d'argent attend A-15 à A-17. Après la PR #61 (mêmes fichiers). → F-84, A-19
- [ ] **B-89** (P0) **Sauvegardes hors du serveur et clés d'`.env.prod`** (revue du 23 déc. ; `OPS-06`). **Ce que fait
      le code** : `backup.sh` garde chaque nuit un `pg_dump -Fc` et l'archive des photos, 14 jours, **sur le disque du
      serveur** ; la copie hors serveur n'est qu'une commande `rsync` à lancer à la main depuis un ordinateur de
      l'équipe ([`38`](38-exploitation-demo.md) §2, « indispensable »), sans preuve qu'elle se fasse ; et
      `infra/deploy/.env.prod` « ne quitte jamais le serveur » (`infra/deploy/README.md` §3) : sans
      `MFA_ENCRYPTION_KEY`, `DELIVERY_CODE_ENCRYPTION_KEY` et `SMS_GATEWAY_ENCRYPTION_KEY`, une base restaurée
      ailleurs ne peut plus relire les secrets de double authentification, les codes de livraison ni les secrets des
      téléphones SMS (lecture de `packages/config/src/env.ts`). Si Oracle reprend le serveur (A-01), tout part avec lui.
      **À faire** : (1) une copie **chiffrée** de `backups/` chaque jour vers un endroit qui n'est ni ce serveur ni le
      même compte Oracle (où : décision d'A-01), programmée, avec une alerte quand la dernière copie a plus de 26 h,
      comme `healthcheck.sh` le fait déjà pour la sauvegarde locale ; (2) les clés d'`.env.prod`, et la clé qui chiffre
      la copie, dans un coffre chiffré hors du serveur, à accès nominatif — **jamais dans Git** (le dépôt est public)
      **ni dans une conversation** ; (3) `restore-check.sh` vérifie aussi que les valeurs chiffrées se relisent avec ces
      clés. **Fini quand** : une base restaurée sur un hôte vierge, avec la copie et les clés du coffre pour seuls
      ingrédients, ouvre une session avec double authentification. Avec A-01 et B-02.

### 3.2 Pour l'application livreur

- [ ] **B-10** (P0) Le montant en espèces à encaisser chez le client, dans la course (`DeliveryContext`).
      Sans lui, le livreur ne sait pas combien demander, alors que les espèces sont le paiement principal
      du pilote. → F-53 (FEAT-033-Q15) **En cours (13 déc.) : PR #61, branche `feat/b10-cod-amount-to-collect`** — `DeliveryContext.amountToCollect` (montant ou `null`), calculé par le serveur. Avant la fusion : ajouter `amountToCollect: null` au contexte de `apps/courier/lib/offer.spec.ts` (sinon la vérification des types de l'application livreur échoue, constat `TEST-12`), et la mettre à jour depuis `main` en prenant la version suivante (elle annonce 0.41.0, `main` est en 0.42.x). **27 déc.** : `offer.spec.ts` a déjà `amountToCollect: null` ; PR mise à jour depuis `main` en 0.58.0, `payment.door_claimed` rendu durable (voir « Pull requests qui bloquent des P0 »).
- [ ] **B-11** (P1) Une route « arrivé au restaurant » (l'état `courier_arrived_restaurant` existe déjà).
      Aujourd'hui le serveur refuse l'échec avant la récupération : aucun problème ne peut se signaler
      avant. → F-54 (FEAT-033-Q28) **Revue du 23 déc. (E8) :** même zone, autre impasse — un livreur qui a accepté
      puis disparaît (panne, batterie) ne peut pas être remplacé : depuis `courier_accepted`, la livraison ne sort que
      vers `pickup_in_progress` ou `cancelled` (`packages/core/src/delivery/state-machine.ts:38-43, 69-74, 99`),
      `POST /deliveries` ne crée qu'une livraison manquante (`deliveries.service.ts:201-249`) et annuler la livraison
      annule la commande (`packages/core/src/order/state-machine.ts:106-118`) : un plat prêt est perdu. À ajouter
      ici : une action de l'équipe « retirer le livreur et relancer la recherche » (libérer le livreur, nouvelle vague
      d'offres), avec un test. D'ici là, la procédure de A-19. → F-84
- [ ] **B-12** (P1) Le `courierId` dans l'événement `offer_expired`, pour que l'application le reçoive
      tout de suite. → F-55 (FEAT-033-Q29) **Même cause, vue le 23 déc. :** `delivery.picked_up`,
      `delivery.cancelled` (deux chemins) et `delivery.failed` partent eux aussi sans `courierId`, alors que la ligne
      le fournit (`deliveries.service.ts:735, 1156, 1212, 1299`) : le routeur laisse tomber la room `courier:{id}`
      (`domain-event-router.ts:153-157`) et l'application du livreur n'apprend pas qu'une livraison a été annulée ou
      déclarée échouée. À corriger dans la même branche que B-88, avec un test sur le contenu réellement envoyé
      (`domain-event-router.spec.ts:167-178` fabrique ses événements avec `courierId`).
- [ ] **B-15** (P1) Les numéros marchands de DJAFAT lisibles par le livreur (pour savoir où envoyer ses
      espèces ; aujourd'hui seule la page « Paramètres » des admins les lit). → F-59 (FEAT-035-Q04)
- [ ] **B-14** (P3) Les notifications sur le téléphone (offres quand l'application est fermée) et la
      position en arrière-plan (audit `COUR-01`, `NOTIF-01`). → F-58, F-60

### 3.3 Pour la console admin

- [ ] **B-20** (P0) Le livreur d'une commande pour l'équipe : `courierId` dans `GET /orders/:id`, ou une
      route de l'équipe qui relie une commande à sa livraison. Pendant le pilote, le support doit savoir
      qui a la commande. → F-38 (SPEC-034-03 v2)
      **Contrat validé (PR #67, 28 déc.)** : [`30`](30-bloc-9-admin-operations-security.md) §12. `courierId`
      réservé à l'équipe, sur `GET /admin/orders/:id` (pas sur `OrderDto`, lu aussi par le client), toujours
      rempli après la fin de la course ; §12.8 fixe ce que l'équipe lit après un échec d'après la récupération
      (B-88), sans rien décider de l'argent (A-15 à A-17). À implémenter avec B-22.
- [ ] **B-21** (P1) Chercher une commande par numéro ou par date dans `GET /admin/orders` (aujourd'hui :
      l'étape et le restaurant seulement). → F-39
- [ ] **B-22** (P1) L'adresse, le paiement et l'historique des états d'une commande, pour l'équipe.
      Le numéro du paiement permettrait aussi de rapprocher un reçu à la main. Contrat : PR #89 ; l'écran l'attend
      déjà (FEAT-050). → F-40, F-47
- [ ] **B-23** (P1) Le nom du restaurant dans `GET /admin/orders`, ou une liste des restaurants lisible
      par le support (`GET /admin/restaurants` est réservée aux admins). → F-41
- [ ] **B-24** (P2) Une route des nombres « à traiter » et une route des chiffres du jour. → F-43
- [ ] **B-25** (P2) Relancer un événement bloqué de la boîte d'envoi. → F-44
- [ ] **B-26** (P1) Les routes qui restent de « Paramètres » : `PUT /admin/settings/mobile-money/:providerCode`
      et `PUT /admin/settings/contacts` (contrat complet :
      [`SPEC-030-03`](features/FEAT-030-parametres-admin/specs/SPEC-030-03.md)). → F-42
      **Les contacts sont faits par nous (2 janv., 0.63.0, demande de l'utilisateur) : à relire, pas à refaire.**
      `PUT /admin/settings/contacts` et `GET /config/contacts` (publique), sans migration
      ([`SPEC-030-04`](features/FEAT-030-parametres-admin/specs/SPEC-030-04.md)). Mêmes fichiers que la PR #53. Reste
      le mobile money.
- [ ] **B-27** (P2) Les notifications pour l'équipe, en temps réel seulement (arbitrage CTO du
      19 déc.) : la room `admin:ops` existe déjà côté serveur et reçoit déjà les événements
      (`domain-event-router.ts`) — rien à coder côté backend. Pas de cloche persistée ni de nouveau
      système de notifications d'équipe pour le MVP. **Corrigé le 27 déc. (FEAT-049) :** vrai pour
      `delivery.failed`, pas pour « aucun livreur trouvé » (B-99). → F-45
- [ ] **B-28** (P2) Dire si `GET /deliveries/:id`, `POST /deliveries` et `POST /deliveries/:id/cancel`
      sont faites pour un écran de l'équipe, et pour quels rôles. → F-37
- [ ] **B-29** (P2) La liste des livreurs et leurs noms lisibles par la finance (`GET /admin/couriers`,
      `GET /admin/users/:id` : admins et support seulement). → F-46 (FEAT-035-Q05)
- [ ] **B-98** (P3) Trier les listes de l'équipe côté serveur : un paramètre de tri (la colonne et le sens) sur les
      listes de l'administration (`GET /admin/users`, `/admin/restaurants`, `/admin/couriers`, `/admin/orders`) ;
      aujourd'hui, toujours les plus récentes d'abord, 20 par page. Trier dans le navigateur ne trierait que la page
      affichée. → R-22 (FEAT-047)
- [ ] **B-99** (P2) Le worker prévient quand personne ne prend une course : écrire `delivery.searching_no_courier` une
      fois, quand la dernière recherche (`dispatch_max_waves`) ne trouve personne. Aujourd'hui, seule l'API l'écrit, à
      la première recherche ou après un refus ; les recherches suivantes sont celles du worker (`retrySearching`,
      `dispatch.processor.ts`), qui ne l'écrit jamais (`WRK-03`). La console n'en dépend plus (FEAT-049). → F-45
- [ ] **B-100** (P3) `POST /deliveries` répond 500 quand « Prête » crée la même livraison au même instant
      (`createIfMissing` lit puis crée, sans rattraper le doublon ; vu le 27 déc. dans les essais de FEAT-049). Rendre
      la livraison déjà créée. Aucun écran ne l'appelle aujourd'hui. → F-37
- [x] **B-101** (P0) **Un remboursement en cours ne réservait pas son montant** (audit du 28 déc.). `POST
/payments/:id/refund` ne déduisait du reste que les remboursements `succeeded`, sans verrouiller le paiement :
      deux demandes (simultanées, ou l'une après l'autre tant que la première est `pending` ou `processing`) pouvaient
      chacune envoyer le montant entier au fournisseur ; le déclencheur `refunds_guard_over_refund` ne bloquait la
      seconde qu'à son enregistrement, après la sortie de l'argent. Reproduit sur PostgreSQL le 28 déc.
      (`apps/api/test/refunds.int.spec.ts`, B-101 SC01 à SC05 et SC09 : le fournisseur recevait 2 × 5 500 sur un
      paiement de 5 500). **Corrigé** (PR #92, fusion `cee2e8a`, version 0.58.5) : le paiement est verrouillé (`FOR UPDATE`) dans la transaction
      qui crée le remboursement, et le reste déduit `pending`, `processing` et `succeeded`, comme le remboursement
      automatique ; reprendre à la main un remboursement `failed` revérifie qu'il tient encore. Preuves : `refunds.int.spec.ts`, 10 cas sur PostgreSQL réel en CI (B-101 SC01 à SC09 ; avant le correctif, 5 des 9 premiers échouaient) ; CI de `main` verte sur `a358f8b` (intégration 249/249) ; Linux et Windows verts sur la PR. Non rejoué en local : Docker/WSL indisponible le 29 déc. Préalable au remboursement mobile money demandé pour la console.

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

- [x] **B-40** (P1) La recherche par début de mot (« pou » ne trouve rien, « poulet » trouve ; audit
      `API-03`). → F-08. **Fait (0.60.0, PR #105)**, de notre côté, à la demande de l'utilisateur
      (`catalog/search-words.ts`, sans migration).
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
- [x] **B-86** (P3) Un vrai filtre par catégorie dans `GET /restaurants`, d'un restaurant à l'autre : son
      `categoryId` ne vise aujourd'hui qu'une rubrique du menu d'un seul restaurant (`catalog.service.ts:311-317`) et
      `GET /categories` rend des noms sans identifiant. En attendant, une puce de catégorie de la liste cherche son nom
      (`search=<nom>`, FEAT-043, R-15), ce qui trouve aussi un restaurant dont un plat porte ce nom. Le site passera au
      filtre dès qu'il sera là.
      **Fait par nous, à la demande de l'utilisateur (1er janv., FEAT-052, 0.61.0, PR #107) :** les
      catégories sont maintenant une liste de DJAFAT (`category_types`, 60 au départ, chacune avec son icône), et
      `GET /restaurants?kind=` filtre dessus. Propriétaire : **ne pas le refaire**. → B-108
- [x] **B-108** (P1) **Côté serveur de FEAT-052, fait par nous (1er janv., 0.61.0) : à relire, pas à refaire.** Migrations
      `0046_menu_category_kind` et `0047_category_types`, qui ajoutent seulement (`0043` et `0045` restent aux deux PR
      ouvertes) ; `GET /category-types` (public) ; `GET`, `POST` et `PATCH /admin/category-types` ; `kind` dans les plats,
      les sections et la liste des restaurants ; quatre codes d'erreur `CATEGORY_*` ; `POST /menu-categories` ne reçoit
      plus que `{ kind }` : un restaurant ne crée plus de catégorie. L'e-mail « Votre dossier est bien arrivé »
      (`application_received`) part à chaque envoi d'un dossier. Corrigé en route : un plat pouvait être rangé dans la
      section d'un autre restaurant. Au déploiement : les migrations, puis les données de référence, qui apportent les
      soixante catégories. Sur `main` depuis le 2 janv. (PR #107) ; **pas encore déployé**.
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

- [ ] **B-105** (P2) `POST /carts/items` ajoute une ligne à chaque demande, même pour un plat déjà dans le panier avec les
      mêmes choix : « + » trois fois faisait trois lignes de 1. Demandé : augmenter la ligne qui existe (même plat, mêmes
      options, 99 au plus) et répondre comme aujourd'hui. Le site contourne depuis la 0.59.0 (FEAT-051) : il relit la ligne
      et change sa quantité (`apps/web/src/lib/site-cart-store.ts`). Restent concernés : l'application client Expo et deux
      appareils qui ajoutent au même instant.
- [ ] **B-106** (P1, avant l'ouverture ; audit `AUTH-02` et `DB-01`) Supprimer un compte à la demande, comme le promet la
      page « Confidentialité ».
      `UsersService.deleteAndAnonymize` existe (`users.service.ts`) mais **rien ne l'appelle** : ni route, ni console. Elle
      n'efface que le nom, le téléphone, l'e-mail et le mot de passe : les adresses (repère, numéro du destinataire, note
      vocale), les appareils reconnus, les sessions, les jetons de notification et les papiers d'un livreur ou d'un
      restaurant restent. À faire aussi : les durées de conservation écrites en
      [`06`](06-schema-postgresql.md) §6.13 (notifications 90 jours, journal 2 ans…) n'ont aucune tâche qui les applique dans
      `apps/worker`. Les durées elles-mêmes : A-08. → F-03

### 3.6 Pour la connexion (toutes les applications)

- [ ] **B-50** (P2) Le temps d'attente dans les refus « trop de demandes » et « trop de tentatives » (les
      écrans disent aujourd'hui un temps fixe). (FEAT-029)
- [ ] **B-51** (P2) Le nombre d'essais qui restent après un code faux. (FEAT-029)

### 3.7 Solidité du serveur (constats ouverts de l'audit)

Détails, preuves et correction attendue : [`docs_2/FINDINGS.md`](../docs_2/FINDINGS.md).

- [ ] **B-60** (P0, était P1 : requalifié à la revue du 23 déc., E10) Livraison : aucun moyen de finir une
      livraison quand le code est bloqué ou expiré (`DLV-02`) ; la récupération n'est pas atomique (`DLV-03`).
      **Ce que fait le code** : après `MAX_PROOF_ATTEMPTS = 5` essais faux, le serveur répond 429 « Contact support… »
      et un code de plus de 4 h (`DELIVERY_CODE_TTL_MS`) est refusé (`deliveries.service.ts:104-106, 947-981`) ; seul
      le livreur assigné, avec le bon code, peut passer la livraison à « livrée » (`:995-1003`) : l'équipe n'a aucune
      action pour la terminer ou la débloquer. **À faire** : (1) une action de l'équipe, avec motif, double
      authentification et trace, pour réémettre le code, terminer la livraison ou l'annuler (jusqu'à la commande : B-88),
      sans effacer la preuve de livraison ni lever la limite d'essais du livreur ; (2) la récupération en une seule
      transaction — aujourd'hui `picked_up`, puis `on_the_way`, puis le code, puis l'événement sont des écritures
      séparées (`doMarkPickedUp`, `:655-740`) et le rejeu ne réémet pas de code (`:699-701`) ; (3) un test d'intégration :
      code bloqué → l'équipe termine ; coupure au milieu de la récupération → un code existe après la reprise. Même
      branche que B-88. `DLV-03` seul resterait P1 : il passe avec `DLV-02` parce que les deux se corrigent dans le
      même code et qu'une coupure pendant la récupération mène à l'impasse de B-88. → F-84
      **Fait (0.58.14)** : (2) est corrigé — statut, code du client et événement dans une seule transaction, un rejeu
      réémet un code manquant, et une prise en charge interrompue est reprise en conservant l'heure réelle de départ ;
      un code déjà donné au client n'est jamais prolongé en silence, cela reste (1). La coupure au milieu de la
      récupération de (3) est couverte (`apps/api/test/pickup-atomicity.int.spec.ts`). Restent (1) l'action de
      l'équipe et la moitié de (3) qui en dépend, d'où la case encore ouverte.
- [ ] **B-61** (P1) Le minimum de commande est affiché mais pas appliqué (`ORD-03`). **Relu le 23 déc. (E11) :**
      `loadAndValidateCartForCheckout` (`apps/api/src/modules/carts/carts.service.ts:393`) ne lit jamais
      `min_order_minor` et le module `carts` n'a aucun contrôle de minimum ; seul le site retient « Commander » sous
      le minimum, dans le navigateur (`apps/web/src/lib/minimum.ts`). Une commande envoyée directement à l'API
      l'ignore.
- [ ] **B-62** (P1) Sécurité : n'importe qui peut bloquer la connexion d'un numéro (`SEC-03`) ;
      `X-Forwarded-For` cru sur parole (`SEC-04`) ; pas de limite générale de requêtes (`SEC-06`).
- [ ] **B-63** (P1) Les alertes de sécurité des dépendances de production (`DEP-01`).
- [ ] **B-64** (P1) Le suivi des erreurs (`OBS-01`) et la sonde « prêt » qui répond 200 quand l'API
      n'est pas prête (`OPS-03`) : la surveillance (B-02) s'appuie dessus. **Revue du 23 déc. :** `/v1/health` annonce
      aussi `0.0.0` dans le conteneur (`health.controller.ts:8` lit `npm_package_version`, absent quand l'API est
      lancée par `node`, `infra/docker/api.Dockerfile:40` ; lecture du code, à vérifier sur le serveur) : exposer le
      SHA déployé, que A-02 note après chaque déploiement.
      **Fait en partie (0.58.13, vérifié en production le 1er janv. 2027) :** la lecture du code était juste et le
      défaut bien réel — `https://api.djafat.com/v1/health` répondait encore `"version":"0.0.0"` sans commit le
      1er janvier au matin. `install.sh` passe désormais `GIT_SHA` et `APP_VERSION` en arguments de build et la
      route les expose : la production annonce maintenant `"version":"0.59.x"` et son `"commit"`. **Attention :**
      un `docker compose up --build` lancé à la main ne transmet pas ces arguments et ferait réapparaître `0.0.0` —
      déployer par `install.sh`. Restent ouverts : le suivi des erreurs (`OBS-01`) et surtout `/v1/ready` qui
      répond toujours 200 même en `not_ready` (`OPS-03`) — `healthcheck.sh` et la sonde externe
      (`.github/workflows/uptime.yml`) contournent tous deux cette limite en jugeant le corps JSON, mais un
      contrôle qui ne lirait que le code HTTP serait trompé : c'est pour cela que la case reste ouverte.
- [ ] **B-65** (P0, était P1 : requalifié à la revue du 23 déc., E3) **Le règlement des espèces d'une commande
      livrée** (`PAY-08`). **Confirmé dans le code : le défaut est réel et atteignable** (`PAY-08` le disait
      inatteignable tant que `PAY-02` était ouvert ; `PAY-02` est résolu sur `main`). À la livraison, le groupe
      `funds_available` est écrit dans la transaction de la livraison, puis `delivery.delivered` n'est émis
      qu'**après** le commit (`deliveries.service.ts:1005-1056`) ; l'encaissement en espèces (`order_accrual`, avec le
      débit de `CASH_FLOAT:<livreur>`) n'existe que comme réaction **en mémoire** à cet événement
      (`payments.service.ts:459-474`), comme le passage de la commande à « livrée » (`orders.service.ts:1326-1331`).
      Aucun consommateur durable ne la reprend (le relais par Redis ne sert que le temps réel, les notifications et
      le remboursement) et aucune tâche du worker ne la rattrape. Si la réaction est perdue (redémarrage, erreur) : le
      paiement reste « en attente », `CASH_FLOAT` du livreur n'est jamais débité (les espèces qu'il détient
      restent invisibles, donc le plafond de FEAT-010, lu dans le grand livre, ne joue plus), les comptes « à
      payer » du restaurant et du livreur deviennent négatifs, la commande reste « en route ». Aucun test
      d'intégration ne couvre une commande en espèces. **Fermée quand** : (1) l'encaissement et `funds_available` sont
      écrits dans **une seule transaction, l'encaissement d'abord** — ou par une réaction durable et idempotente (clé :
      l'événement de la boîte d'envoi), au choix d'`ARCH-01` ; (2) le grand livre reste cohérent à chaque instant
      (aucun compte « à payer » négatif entre deux écritures) ; (3) rejouer la livraison ou l'événement n'encaisse pas
      deux fois ; (4) après un arrêt de l'API entre le commit et la réaction, l'état converge au redémarrage —
      paiement, commande « livrée » et plafond d'espèces compris ; (5) un détecteur signale une livraison livrée dont
      le paiement est encore en attente (B-91) ; (6) **un vrai test d'intégration**, dans la CI, d'une commande en
      espèces livrée, avec des assertions sur le grand livre (`CASH_FLOAT`, comptes « à payer », plafond). Réutiliser,
      sur une branche neuve depuis `main`, les deux tâches du worker de la branche locale non publiée
      `fix/payment-reliability-and-cash-management` (B-91) plutôt que de les réécrire. Après les PR #61 et #67
      (mêmes fichiers) ; sans lui, pas de lancement en espèces (§ 1 bis, règle 2).
- [ ] **B-66** (P1) Revérifier `DLV-01` (un restaurant créé par l'API ne recevait jamais de livreur)
      depuis l'inscription des restaurants (FEAT-022), puis le fermer ou le corriger.
- [ ] **B-67** (P2) `SEC-07` (le seul écrivain du grand livre n'est pas imposé par la base), `SEC-08`
      (jetons encore valables 15 min après une déconnexion), `DLV-04` (empreinte du code de livraison
      sans clé), `ORD-04` (un restaurateur peut créer d'autres restaurants), `API-01` (erreurs du
      client répondues en 500), `PAY-09`, `WRK-01` (tâches de fond, nettoyage), `ARCH-01`, `ARCH-02`,
      `TEST-03` (tests d'intégration du worker hors CI), `AUTH-02` (ce qui reste, à revérifier :
      suppression de compte). **Revue du 23 déc. :** `ARCH-01` reste ici pour sa migration complète vers le flux
      durable (P2) ; ses effets sur le parcours commercial en sont sortis : B-65 (espèces), B-88 (livraison échouée),
      B-91 (détection et rattrapage). Constats P2 de la même revue, qui ne bloquent pas le pilote : **E13** « Prête »
      (`markReady`) passe par deux transitions dans deux transactions (`orders.service.ts:1034-1041`) — une coupure
      entre les deux laisse la commande « en préparation » ; **E14** confirmer, prête, refuser et l'annulation par le
      client n'ont pas d'`Idempotency-Key` (`orders.controller.ts:146-201`) : la machine à états refuse le rejeu, mais
      l'écran affiche une erreur pour une action réussie — traiter « déjà dans l'état demandé » comme un succès
      (donnée d'entrée de F-82) ; **E15** l'idempotence des paiements (`PAY-09`, `API-01` : portée de la clé,
      réservation orpheline, plusieurs paiements ouverts par commande ; non revérifié ligne à ligne) ; **E16** un
      paiement `needs_review` n'a aucune sortie : aucune route ni tâche ne le reprend (`payments.service.ts:307-320`
      et `:489-497`) — une route de résolution pour l'équipe, avec la double authentification ; il ne naît que du
      webhook d'un prestataire de paiement, et aucun n'est branché pour le pilote (`PAY-07`).
- [ ] **B-68** (P2) Les photos sont sur le disque du serveur : un stockage compatible S3 avant de grandir
      (`STOR-01`, l'image MinIO est verrouillée).
- [ ] **B-69** (P3) `ORD-05` (frais de livraison par zone), `RT-01` (temps réel sur plusieurs serveurs),
      `DB-01`, `CI-02`, `OPS-01`, et `SEC-05` avec le frontend (jetons hors de `localStorage`, ce qui
      demande des cookies côté serveur). **Revue du 23 déc. :** `OPS-01` ne vise que le fichier de développement ;
      le même défaut dans le fichier de production (`minio`) est traité dans B-90.
- [ ] **B-91** (P1 ; **P0 dès qu'un paiement d'avance s'ouvre**, règle 8) **Rattraper les réactions perdues, et le dire** (revue du 23 déc., E6, E7 ; `ARCH-01`). Les
      réactions qui changent l'état des commandes et de l'argent sont des événements **en mémoire**, sans reprise : un
      redémarrage au mauvais moment les perd, et rien ne le détecte. **Constaté** : (a) une commande dont le paiement a
      réussi mais qui n'a pas été placée est expirée par le travail d'expiration, et le paiement n'est jamais
      remboursé (le remboursement n'agit que sur `cancelled` et `rejected`, `order-refunds.service.ts:22, 87`) ;
      `markPlacedFromPayment` écrit trois lignes sans transaction (`orders.service.ts:1203-1235`) ; (b) le paiement à
      la livraison (`payment.on_delivery`, `payments.service.ts:233`) n'existe qu'en mémoire
      (`orders.service.ts:1242-1274`) : une commande en espèces peut expirer en silence ; (c) si `order.ready` est
      perdu, aucune livraison n'est créée et aucun travail ne rattrape (`deliveries.service.ts:179-182`) ;
      `POST /deliveries` répare, sans écran (B-28, F-37) ; (d) un transfert mobile money encaissé à la porte
      (`doorWallet`) laisse le paiement « en attente », sans échéance ni alerte, quand aucun reçu ne le rapproche
      (`mobile-money-receipts.service.ts:248-297`, `payments.service.ts:465-472`). **À faire** : un travail du worker
      qui repère et signale à l'équipe : un paiement réussi dont la commande n'est ni placée ni remboursée ; une
      commande « prête » sans livraison ; une livraison livrée dont le paiement est encore en attente (avec B-65) ; un
      transfert à la porte non rapproché après une échéance (un réglage) ; et qui fait rembourser les commandes
      `expired` payées. Reprendre, sur une branche neuve depuis `main`, les deux travaux de la branche locale non
      publiée `fix/payment-reliability-and-cash-management` du propriétaire (`payments-reconcile.processor.ts`, qui
      laisse de côté les paiements en espèces, et `cash-ceiling-reconcile.processor.ts`, qui recalcule le plafond
      d'espèces depuis le grand livre) plutôt que de les réécrire, sans le reste de cette branche. Tant que la cloche
      de F-45 n'existe pas, l'alerte doit arriver là où quelqu'un la lit (à fixer avec A-19). Test : arrêter l'API
      entre le commit et la réaction ; au redémarrage l'état converge, ou l'alerte part. La migration complète vers le
      flux durable reste en B-67 (P2). Attend B-65 pour le détecteur « livrée + paiement en attente ».
      → F-45 (sous-ensemble), F-47
- [x] **B-102** (P1) **Un corps volumineux ne doit pas coûter plus cher à refuser qu'à envoyer** (revue du 29 déc. ;
      voisin de B-62, `SEC-06`, qui reste ouvert). **Constaté**, mesuré sur une vraie base : sur six routes qui
      valident un tableau (`POST /carts/items`, `PATCH /carts/items/:itemId`, `POST /products/:id/option-groups`,
      `PUT /restaurants/me/hours`, `POST /couriers/me/location`, `POST /admin/phone-orders`), un corps de 1 Mio (la
      limite du serveur) de ≈ 524 000 éléments fait construire à zod 3 une erreur par élément : il valide chaque élément
      d'un tableau déjà trop long. La boucle du serveur est bloquée de 1,1 à 2,7 s, le tas grossit de 158 à 311 Mo et,
      sur cinq routes sur six, la réponse 422 pèse 36 à 42 Mo. Le panier est ouvert à tout client inscrit. **Corrigé** (PR #94, fusion `a358f8b`, version 0.58.6) :
      (1) un plafond de taille du corps par route, égal à deux fois le plus gros corps légitime que le contrat permet
      (16 Kio, 32 Kio ou 144 Kio), refusé en 413 avant la lecture du corps, donc avant les gardes et avant zod ;
      (2) un tableau plus long que ce que le contrat autorise (50, 20, 21, 20 ou 30 : les nombres déjà écrits) est refusé
      avec une seule erreur, sans regarder ses éléments ; un test échoue si une déclaration de tableau zod brute
      réapparaît dans l'API. Aucune règle métier, aucun droit d'accès et aucun format de réponse ne change. Mesure : le
      même corps de 1 Mio est refusé en 5 ms (413, 86 octets) au lieu de 2 s. **Reste ouvert, hors de cette tâche** :
      la limite générale de requêtes (B-62) ; les chaînes de chiffres sans longueur converties en `BigInt` (un corps de
      1 Mio coûte ≈ 2 s sur le prix d'un produit, le montant minimal d'un restaurant et les réglages de l'admin : les
      borner à 19 chiffres, l'entier de la base, est une décision à prendre) ; les `metadata` d'un paiement (96 000 clés :
      0,5 s) ; la migration vers zod 4. Test : `apps/api/test/validation-guard.int.spec.ts` (75 cas sur PostgreSQL et
      Redis réels, dont 34 échouent sans le correctif) et deux tests unitaires (59 cas). CI de `main` verte sur `a358f8b` (intégration 249/249, `validation-guard.int.spec.ts` 75/75) ; Linux et Windows verts sur la PR. Non rejoué en local : Docker/WSL indisponible le 29 déc.

### 3.8 Configuration du serveur (pas de code)

- [ ] **B-70** (P0) Brancher les vrais comptes dès qu'ils existent (A-04 à A-06) : `MOBILE_MONEY_WALLETS`,
      `SMS_PROVIDER=http`, `WHATSAPP_PROVIDER=cloud` dans `.env.prod` (pas à pas dans
      [`ROADMAP.md`](ROADMAP.md), « Pour que l'API tourne à 100 % »). **Revue du 23 déc. :** si le mobile money est
      fermé au pilote (A-18), retirer `airtel_money=…` de `MOBILE_MONEY_WALLETS` : un portefeuille absent n'est jamais
      proposé (`packages/config/src/env.ts`, `MOBILE_MONEY_WALLETS`). Le gabarit du mode `live` y écrit
      `REPLACE_WITH_AIRTEL_MERCHANT_NUMBER` (`infra/deploy/gen-secrets.sh`), qui ne passe pas la validation du
      format : l'API ne démarre pas tant qu'il n'est pas remplacé par le vrai numéro ou retiré (lecture du code, à
      confirmer à blanc dans B-90). Se joue après B-90.
- [ ] **B-71** (P1) Couper le SMS sur le serveur quand chaque compte de l'équipe a un e-mail vérifié et un
      mot de passe (`infra/deploy/README.md` §4).
- [ ] **B-90** (P0) **Passer le serveur de la démo à la production** (revue du 23 déc. ; `SEC-02`, `OPS-05`, et
      `OPS-01` étendu au fichier de production). **Ce que fait le code** : le mode réel existe
      (`infra/deploy/gen-secrets.sh` avec `MODE=live` ; dans `docker-compose.prod.yml`, le `seed.ts` de démonstration
      ne tourne que si `SEED_DEMO=1`, et le script refuse de tourner en production sans cela ; les données de
      référence se rejouent sans écraser un réglage changé sur le serveur, `infra/deploy/README.md` §4). **Ce qui
      manque** : une procédure pour un serveur **déjà installé en démo**. `install.sh` ne régénère jamais un
      `.env.prod` existant (`:39-45`) : le serveur reste en `MODE=demo` tant que le fichier n'est pas changé à la
      main ; sa base a reçu les données de démonstration à la première installation (dont un `super_admin` sur un
      numéro publié) ; en démo, chaque déploiement remet les réglages à leurs valeurs par défaut (`prisma/seed.ts`,
      `resetTunables: true`) ; le service `minio` est encore déclaré dans `docker-compose.prod.yml` (`:31-40`) alors
      que les photos sont sur le disque, et son image est signalée introuvable (`ROADMAP.md`, 23 nov. : à vérifier sur
      l'hôte vierge). **À faire**, d'abord **à blanc sur un hôte vierge**, puis sur le vrai serveur, en écrivant
      chaque étape : (1) installer en `MODE=live` sur une base neuve ; (2) créer le premier `super_admin` avec
      `create-super-admin.ts` sur un vrai numéro, puis activer sa double authentification ; (3) retirer ou isoler
      `minio` (le seul changement dans le dépôt : `docker-compose.prod.yml`) ; (4) brancher les vrais canaux (B-70) et
      régler le mobile money comme A-18 l'aura décidé ; (5) vérifier qu'aucun compte de démonstration n'existe et
      qu'aucune connexion ne passe par la boîte de test ; (6) chronométrer la reconstruction complète, base restaurée
      avec les clés de B-89. **Fini quand** : le même chemin passe sur un hôte vierge, puis sur le serveur de
      production, sans étape à la main non écrite. Avec A-02, B-02 et B-70.
- [ ] **B-96** (P2) Servir l'application livreur compressée à l'avance en production (F-81) : dans son bloc de
      `infra/deploy/Caddyfile`, `file_server` devient `file_server { precompressed br zstd }` (`encode zstd gzip`
      reste pour le reste). `build:web` écrit déjà les copies `.br` et `.zst` à côté de chaque fichier (0.53.0,
      FEAT-046), et le banc sert ainsi depuis : le fichier principal arrive en Brotli, 309 737 octets (0.53.1). Sans cette
      ligne, rien ne casse : Caddy compresse à la volée, comme aujourd'hui. → F-81
- [ ] **B-97** (P3) Les numéros tirés au hasard par les essais d'intégration ne doivent pas tomber sur les numéros
      fixes. `account-onboarding.int.spec.ts`, `customer-account.int.spec.ts` et `whatsapp-login.int.spec.ts` tirent
      « 66 xx xx xx » sur tout l'intervalle (`randomInt(0, 1_000_000)`), où sont aussi les numéros fixes des autres
      fichiers (66 00 00 01 à 08, la démo ; 66 00 00 90 à 99). Vu le 26 déc. (le `verify --full` de FEAT-046) :
      `fresh()` d'`account-onboarding` a tiré 66 00 00 96, le numéro fixe d'`admin-rbac.int.spec.ts`, et l'a créé
      avec un e-mail, son téléphone non confirmé ; la connexion par code d'`admin-rbac` a alors reçu 409
      `PHONE_NOT_CONFIRMED`. Repassés seuls, les essais d'intégration passent tous (16 fichiers, 163 essais). À
      faire : tirer hors des numéros fixes (par exemple à partir de 66 10 00 00), ou les exclure. Ni ces fichiers ni
      le serveur ne changent dans FEAT-046.
- [ ] **B-104** (P1) Donner le numéro d'appel de DJAFAT à la console restaurant et à l'application livreur en production
      (FEAT-051, 0.59.0). Dans `infra/deploy/docker-compose.prod.yml`, seul le service `web` reçoit
      `NEXT_PUBLIC_DJAFAT_CALL_NUMBER`. À ajouter : `NEXT_PUBLIC_DJAFAT_CALL_NUMBER: ${DJAFAT_CALL_NUMBER:-}` dans les `args`
      de `restaurant`, `EXPO_PUBLIC_DJAFAT_CALL_NUMBER: ${DJAFAT_CALL_NUMBER:-}` dans ceux de `caddy`, et l'`ARG`
      correspondant dans `infra/deploy/caddy.Dockerfile` (`next.Dockerfile` l'a déjà pour le site). Sans cela, rien ne
      casse : « Appeler DJAFAT » appelle le numéro des commandes.
- [ ] **B-107** (P1, au prochain déploiement, avec B-104) Mettre les nouveaux numéros de DJAFAT sur le serveur (donnés par
      l'utilisateur le 1er janv.). Dans `infra/deploy/.env.prod` : `DJAFAT_ORDER_NUMBER=+23567386346` (WhatsApp ; il prend
      aussi les appels) et `DJAFAT_CALL_NUMBER=+23531341740` (appels), puis `./infra/deploy/install.sh` : les numéros entrent
      dans les applications à la construction, et `gen-secrets.sh` ne réécrit jamais un `.env.prod` existant. Jusque-là, le
      site en ligne montre encore le 66 86 89 73 et le 30 10 90 90. Ne pas toucher à `MOBILE_MONEY_WALLETS` : ce sont les
      numéros marchands, une autre chose.

## 4. Le reste — ni frontend ni backend

- [ ] **A-01** (P0, **vers le 16 déc.**) Essai Oracle : le serveur de la démo est payé par les crédits de
      l'essai et sera repris à la fin, sauf passage en « Pay As You Go » ou déménagement
      ([`38`](38-exploitation-demo.md) §3). Qui : le titulaire du compte Oracle. **Revue du 23 déc. :** la date
      estimée est dépassée, la case « Avant la fin de l'essai Oracle » de [`ROADMAP.md`](ROADMAP.md) est ouverte
      aussi, et le dépôt ne consigne aucune décision ; l'état réel du compte n'a pas pu être vérifié (aucun accès). À
      faire tout de suite : lire dans la console Oracle l'état du compte et la date de fin, puis **décider par écrit**
      (Pay As You Go avec une alerte de budget, ou déménagement) et le consigner ici, avec l'endroit et le coût de la
      copie hors serveur (B-89). Dans la foulée : copier **hors du serveur** les sauvegardes et les clés d'`.env.prod` —
      aujourd'hui tout disparaîtrait avec lui (`OPS-06`).
- [ ] **A-02** (P0) Déployer la 0.40.x (sauvegarde `pg_dump` d'abord, puis `./install.sh` dans
      `infra/deploy`) : la console admin de la phase 6 n'est pas en ligne. Qui : à décider (les deux
      ont déjà déployé). **Revue du 23 déc. :** la cible n'est plus la 0.40.x mais `main` (0.51.1) : aucune migration
      n'a été ajoutée depuis la 0.38.0 (`apps/api/prisma/migrations` est identique entre `5f63329` et `769d4e6`), le
      déploiement n'apporte que du code. Avant : le `pg_dump` pris juste avant, copié hors serveur (B-89). Après :
      noter le SHA déployé (B-64). À écrire en même temps : la procédure de retour arrière (`OPS-02` : SHA précédent,
      `install.sh`, restauration du dump pris juste avant) — le dépôt n'en contient aucune. Le passage de la démo à la
      production réelle n'est pas ce déploiement : B-90.
- [ ] **A-03** (P0, cette semaine) Adopter ensemble les règles du contrat API (§5).
- [ ] **A-04** (P0) Les numéros marchands réels Airtel Money, Tigo Cash et Moov Money, et des téléphones
      marchands dédiés ([`39`](39-comptes-externes.md)).
- [ ] **A-05** (P0) Un fournisseur SMS au Tchad — ou décider que le pilote se connecte par e-mail et
      WhatsApp seulement.
- [ ] **A-06** (P1) WhatsApp Business (compte Meta vérifié) et le numéro à utiliser.
- [ ] **A-07** (P0) Les contrats des restaurants et des livreurs relus par un avocat au Tchad.
- [ ] **A-08** (P0) Les conditions générales et la politique de confidentialité. → F-03
- [ ] **A-09** (P0) Signer 5 à 10 restaurants pilotes, recruter 10 à 15 livreurs. **Décision attendue du dirigeant
      (revue du 23 déc.) :** confirmer le restaurant du premier essai réel (F-20) — son nom, la date, qui
      l'accompagne. Sans un restaurant confirmé, F-20 ne peut pas être coché : l'essai dans un vrai restaurant est
      son texte officiel.
- [ ] **A-10** (P0) Les décisions du pilote : quartiers, horaires, objectif de commandes par jour,
      commission des restaurants, paiement des restaurants pendant le pilote (lié à B-33), SMS de
      confirmation des commandes par téléphone (coût). **Décision attendue du dirigeant (revue du 23 déc.) — la
      politique de versement aux restaurants :** B-33 n'existe pas (seul le module des versements aux livreurs
      existe, `courier-payouts.service.ts` : les restaurants ne sont pas payés par le code) ; décider par écrit entre
      le construire avant le pilote et payer à la main pendant le pilote, et, dans les deux cas : quand, combien,
      comment, par qui, et quelle trace garder. Elle dépend de A-17 (commandes annulées après la préparation) et
      conditionne B-33 et F-23.
- [ ] **A-11** (P0) Comment les livreurs installent l'application pour le pilote : fichier APK, version
      web ou magasin d'applications. → F-50
- [ ] **A-12** (P1) Relever les vraies positions GPS des repères (FEAT-018-Q01).
- [ ] **A-13** (P2) Un fournisseur de fonds de carte si le serveur gratuit d'OpenStreetMap ne suffit pas
      (sa règle d'usage limite un usage intensif). → F-57
- [ ] **A-14** (P3) L'accès à l'API officielle Airtel Money (FEAT-019) : à demander tôt, il servira après
      le pilote.

### Décisions attendues du dirigeant (revue du 23 déc.)

Quatre décisions nouvelles, plus **A-09** et **A-10** complétées plus haut. Le code ne les prend pas à la place de
DJAFAT : chaque ligne dit ce qu'il fait aujourd'hui et ce qu'elle débloque, et reste ouverte jusqu'à une réponse
écrite ici. Aucune réponse n'est proposée dans ce fichier.

- [ ] **A-15** (P0) **Le client est absent après la récupération** (porte fermée, téléphone éteint, adresse
      introuvable, code refusé) : que devient la commande, et qui supporte la perte ? Le client est-il facturé, la
      commande annulée ou reprogrammée, que fait le livreur de la nourriture ? Aujourd'hui : rien n'est défini
      ([`25`](25-bloc-6-delivery-dispatch.md) §23 le note déjà : la politique commerciale « qui absorbe le coût »
      n'est pas définie) et la commande reste « en route » pour toujours (B-88). Débloque : B-88, A-19.
- [ ] **A-16** (P0) **Une commande payée d'avance n'est pas livrée après la récupération** : la rembourse-t-on en
      entier, en partie, pas du tout ? Aujourd'hui : le remboursement ne se déclenche que pour une commande
      `cancelled` ou `rejected` (`order-refunds.service.ts:87`) ; pour une annulation par l'équipe après le début de la
      préparation, [`37`](37-annulations-remboursements.md) dit « remboursé en entier » et DJAFAT absorbe ; rien n'est
      écrit pour une livraison échouée. Débloque : B-88.
- [ ] **A-17** (P0) **Le restaurant a préparé, puis la commande est annulée** : est-il payé du plat, et par qui ?
      Aujourd'hui : [`37`](37-annulations-remboursements.md) dit que le restaurant « garde sa part » après le début de
      la préparation, sans distinguer le moyen de paiement. Pour une commande **payée d'avance**, c'est ce que fait le
      code (l'écriture d'encaissement existe, DJAFAT absorbe le remboursement). Pour une commande **en espèces**,
      l'écriture d'encaissement n'est posée qu'à la livraison (`accrual-entries.ts`) : le restaurant ne reçoit rien.
      Débloque : B-88, B-33 et A-10.
- [ ] **A-18** (P0) **Mobile money ouvert ou fermé pendant le pilote** (espèces seulement, ou espèces et mobile
      money). Aujourd'hui : le choix se fait par `MOBILE_MONEY_WALLETS` dans `.env.prod` — un portefeuille absent n'est
      jamais proposé (`packages/config/src/env.ts`) ; le parcours n'a pas été essayé de bout en bout avec de vrais
      numéros (A-04) ; un transfert encaissé à la porte n'a ni échéance ni alerte (B-91). Débloque : B-70, B-91, F-09,
      F-47 et la règle de lancement 3 (§ 1 bis).
- [ ] **A-19** (P0) **La procédure écrite pour les livraisons échouées, les codes bloqués et un livreur qui
      disparaît** (une procédure, pas une décision) : qui appelle qui (client, livreur, restaurant), ce que fait
      l'équipe, ce qui est dit au client, comment l'argent est rendu ou le restaurant dédommagé (selon A-15 à A-17), et
      où arrivent les alertes tant que la cloche de F-45 n'existe pas (depuis la 0.56.0 : dans la console admin, pour
      qui a une page ouverte ; une livraison échouée quand personne n'y est ne se voit toujours nulle part). À finir avant le premier client réel, même
      quand B-88 et B-60 sont faits ; c'est aussi la solution d'attente de B-11 (E8) et de F-84. Qui : le dirigeant,
      avec le support.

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

**Depuis la revue du 23 déc.** L'ordre ci-dessous remplace celui par semaines de la première version (14, 21 et
28 déc.), que les dates ne permettent plus de tenir : il n'a donc **pas de dates**, seulement des dépendances et une
« porte » à passer avant l'étape suivante. **B** = le backend (`aliabbasaleh`), **F** = le frontend
(`mainoufils`), **D** = le dirigeant. Les étapes se recouvrent quand rien ne les lie.

1. **Sauvegardes et clés.** B : A-01 (l'état du compte Oracle et la décision écrite, par son titulaire), B-89, B-02
   avec la PR #65 rebasée. F : rien. _Porte :_ une copie chiffrée de la base, des photos et des clés d'`.env.prod`
   existe hors du serveur, et un premier `restore-check.sh` a réussi sur une vraie sauvegarde.
2. **Débloquer les PR #61 et #67, après relecture.** B : les rebaser sur `main`, les relire, rendre
   `payment.door_claimed` durable (#61), inscrire dans #67 l'issue d'une livraison échouée après la récupération,
   puis les fusionner (B-10, B-20). F : F-53 dès B-10, F-38 dès B-20. _Porte :_ les deux sont sur `main`, CI verte.
3. **Livraison échouée et code bloqué** (E1, E10). Après l'étape 2 : mêmes fichiers. B : B-88, B-60 et le `courierId`
   de B-12, dans une seule branche. D : A-15 à A-17 (seule la règle d'argent de B-88 en dépend) et A-19. F : F-84, et
   le sous-ensemble de F-45 si le CTO le retient. _Porte :_ les tests d'intégration « échec après la récupération » et
   « code bloqué » passent en CI.
4. **L'argent des espèces** (E3). Après les étapes 2 et 3 : mêmes fichiers. B : B-65. F : rien. _Porte :_ le test
   d'intégration d'une commande en espèces livrée, avec le grand livre, passe en CI ; une livraison livrée sans
   paiement est détectée.
5. **Rattrapage des réactions perdues** (E6, E7). Après l'étape 4 : B-91 réutilise le détecteur de B-65. B : B-91 et
   B-61 ; B-11 (E8) peut attendre les premières semaines du pilote si A-19 couvre le cas. D : A-18 (mobile money ouvert
   ou fermé : il dit si E7 compte). F : F-47 avec B-22 si le mobile money est ouvert. _Porte :_ un arrêt de l'API entre
   le commit et la réaction est rattrapé ou signalé.
6. **Restauration réelle et préparation de la production.** Après l'étape 1 pour la copie et les clés. B : A-02
   (déployer `main`, dump avant, SHA noté, retour arrière écrit), B-90 (répétition sur un hôte vierge, `MODE=live`,
   `minio` retiré), la restauration complète chronométrée de B-02, B-70 (vrais comptes : A-04 à A-06, selon A-18) ;
   B-64 et B-62 (`SEC-06`) restent P1, à confirmer comme prérequis de lancement. F : rien. _Porte :_ le serveur se
   reconstruit sur un hôte vierge, chronométré ; aucun compte de démonstration ne répond.
7. **Essai réel et restaurant pilote.** D : A-09 (restaurant confirmé), A-19 (procédure). F : F-20 (l'essai dans le
   restaurant), F-01 (vrais téléphones), F-50 (application livreur sur de vrais Android, A-11), F-03 (dès A-08).
   _Porte :_ toutes les lignes P0 cochées et les règles de lancement du § 1 bis tenues.

**En parallèle, sans attendre** (les routes existent déjà) : la préparation de F-01, de F-50 et de F-20 ; B-33 (ou la
décision A-10), B-26, B-21, B-22 et B-23 pour le support. **Ensuite** les P1, des deux côtés, dans l'ordre de ce
fichier.

- **Pendant le pilote** — les P1 restants, puis les P2. **Après le pilote** — les P3, dont
  l'application client Expo (F-60).
