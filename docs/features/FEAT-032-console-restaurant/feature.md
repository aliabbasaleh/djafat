---
id: FEAT-032
title: Console restaurant — le tableau des commandes en onglets, une sonnerie qui insiste, la pause en un geste, et les pages Menu, Horaires et Relevé refaites
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en
anglais) et de ses réponses aux questions à choix. Phase 4 du plan de refonte
UI/UX du 2026-11-29 (« Restaurant console screens ») ; les phases 0 à 3
(FEAT-025 à FEAT-029) sont sur `main` depuis la 0.35.0.

Message d'origine (2026-12-07) : « The next phase is 4, the restaurant
console. I'll start with questions, as usual. »

Réponses du 2026-12-07 :
- Pages : « All 8 pages (Recommended) ».
- Tableau sous 905 px : « Tabs with counts (Recommended) ».
- Alerte d'une nouvelle commande : « Ring until handled » — seule option
  choisie parmi quatre (pas de bannière sur les autres pages, pas de titre
  d'onglet ni de vibration, pas d'écran maintenu allumé).
- Refus : « Reason buttons + Autre (Recommended) ».
- Où sonne la sonnerie : « Every console page (Recommended) ».
- Retard : « Minutes vs prep time (Recommended) ».
- Pause : « Switch, with a reminder (Recommended) ».
- Menu : « Side panel, options editable (Recommended) ».
- Horaires : « Several per day + copy (Recommended) ».
- Relevé : « Amounts + order counts (Recommended) ».
- Ticket imprimé : « Not now (Recommended) ».
- Suite : « Document + mock-ups (Recommended) » — ce document et les maquettes
  FEAT-032-VIS06 à VIS12, à confirmer avant la construction.

Mise à jour du 2026-12-07, après « Merge his branch and check it » : la branche du
propriétaire est sur `main` (PR #49, 0.36.0). Le panneau du plat envoie la photo par
sa route ; les étapes d'inscription entrent dans le périmètre (présentation
seulement).
-->

# FEAT-032 — Console restaurant

## Objectif utilisateur

Un restaurateur et son équipe suivent les commandes toute la journée sur un téléphone, une tablette ou un ordinateur.
Ils doivent entendre une nouvelle commande, voir laquelle est en retard, mettre le restaurant en pause d'un geste, et
tenir leur menu, leurs horaires et leurs comptes sans chercher.

Aujourd'hui (0.35.0, captures du 2026-12-07 sur la construction de production, environnement privé) :

- **Commandes** : quatre colonnes côte à côte seulement dès 1024 px. En dessous, elles s'empilent : la page fait
  2 292 px de haut sur un téléphone de 390 px et 2 252 px sur une tablette de 820 px. Une commande en préparation dit
  « il y a 31 min » sans signaler de retard. Dans une colonne étroite, le numéro de commande se coupe sur deux lignes.
- **Le son** : « 🔈 Activer le son » (émoji) ; un seul tintement à l'arrivée d'une commande, et seulement si quelqu'un
  a activé le son. Une commande non acceptée en 15 minutes expire (réglage `order_confirmation_timeout_seconds`).
- **Refuser** ouvre une zone de texte facultative.
- **La pause** se fait seulement depuis la page Profil ; la pastille « Ouvert » du menu y mène.
- **Menu** : une liste sans photos ; « Modifier » ouvre une fenêtre centrée avec « URL de l'image » ; les options d'un
  plat (portion, sauce) se lisent mais ne se modifient pas.
- **Horaires** : une seule plage par jour, alors que le serveur en accepte plusieurs.
- **Relevé** : une petite carte « XAF », « En attente (pending) », « Disponible (available) ».

## Comportement attendu

### Commandes

1. **Sous 905 px** (téléphone, tablette) : quatre onglets avec leur nombre, « Nouvelles », « En préparation »,
   « Prêtes », « En livraison » ; un onglet à la fois. Le nombre des nouvelles est sur fond orange tant qu'il y en a.
   Sur tablette, les cartes vont par deux. **Dès 905 px** : les quatre colonnes côte à côte, comme aujourd'hui.
2. **Chaque carte** : le numéro sur une ligne, les plats et leurs options, le total, et l'action de son étape :
   « Accepter » et « Refuser » ; « Marquer prête » ; « En attente du livreur » ; « Chez le livreur ». La colonne ou
   l'onglet dit déjà l'étape : la carte ne la répète pas en badge.
3. **En préparation** : « 12 / 25 min », les minutes depuis l'arrivée de la commande sur le temps de préparation du
   restaurant (réglé dans Profil). Orange dès 80 % de ce temps ; rouge, avec « En retard de 6 min », une fois le temps
   dépassé. Le temps compte depuis l'arrivée de la commande : le serveur ne donne pas l'heure d'acceptation.
4. **Nouvelles** : « À l'instant », « Il y a 3 min ».
5. **La sonnerie** : une nouvelle commande sonne, et le son revient tant que personne ne l'a acceptée ni refusée, **sur
   toutes les pages de la console** (Menu, Horaires…), où le nombre de « Commandes » la signale aussi. Elle s'arrête
   dès que la commande est acceptée ou refusée, sur cet appareil ou un autre, ou qu'elle expire.
6. **Le son** : le navigateur exige un premier toucher avant de jouer un son. « Son activé » ou « Son coupé » reste
   visible en haut du tableau ; son coupé, une ligne le dit : « Son coupé : vous n'entendrez pas les nouvelles
   commandes. Activer le son ».
7. **Refuser** ouvre une fenêtre (par le bas sur téléphone) : « Refuser la commande DJF-… ? » et quatre raisons,
   « Plat épuisé », « Trop de commandes », « Fermeture bientôt », « Autre » ; « Autre » ouvre « Précisez la raison ».
   Une raison est obligatoire. « Refuser la commande » (rouge) ou « Annuler ». La raison part au serveur en texte,
   comme aujourd'hui.

### La pause

8. La pastille « Ouvert » devient un **interrupteur** : dans la barre du haut sur téléphone et tablette, dans l'encadré
   du restaurant sur ordinateur. Le toucher demande : « Mettre Chez Fatimé en pause ? Les clients ne pourront plus
   commander chez vous jusqu'à ce que vous rouvriez. Les commandes déjà reçues restent sur le tableau. » → « Mettre en
   pause » ou « Annuler ». En pause, l'interrupteur dit « En pause », en gris ; un toucher rouvre.
9. **Le rappel** : après 30 minutes de pause, la console demande : « Toujours en pause — Chez Fatimé est en pause
   depuis 30 min : les clients ne peuvent pas commander. » → « Rouvrir maintenant » ou « Rester en pause » ; le rappel
   revient 30 minutes plus tard. Le serveur ne rouvre pas tout seul : le rappel ne vient que sur une console ouverte.

### Menu

10. **La liste**, par catégorie : la photo, le nom, le prix, les groupes d'options et l'interrupteur « Disponible » ou
    « Épuisé » de chaque plat ; « Renommer » la catégorie, « Ajouter un plat », « Nouvelle catégorie ».
11. **Toucher un plat ouvre un panneau** : à droite sur ordinateur, la liste restant visible ; par le bas sur téléphone.
    Il contient la photo et « Changer la photo », le nom, la description, le prix en FCFA, la catégorie, « Disponible
    aujourd'hui », puis les options : pour chaque groupe, son nom, « Un seul choix » ou « Plusieurs », « Obligatoire »,
    et ses options avec leur écart de prix (« − 500 FCFA », « même prix », « + 1 500 FCFA ») ; « Ajouter un groupe
    d'options ». En bas, « Enregistrer » et « Annuler ».
12. Le serveur ne permet pas encore de changer, d'ajouter ou de retirer une option dans un groupe existant : le panneau
    montre ces options sans les rendre modifiables (liste pour le propriétaire du dépôt, plus bas).

### Horaires

13. Pour chaque jour : « Ouvert » ou « Fermé », puis une ou plusieurs plages (« 11:00 à 14:30 », « 18:00 à 22:30 »),
    chacune avec « Retirer », et « Ajouter une plage ». « Copier sur tous les jours » recopie les plages d'un jour sur
    les six autres. L'heure est celle de N'Djamena. « Enregistrer les horaires ».
14. Une plage dont la fin vient avant le début, ou qui en chevauche une autre, est signalée sous la plage, selon la
    règle des messages de FEAT-029.

### Relevé

15. Deux grandes tuiles, sans mots anglais : « Disponible » (« Ce que DJAFAT peut vous verser aujourd'hui. ») et
    « En attente » (« Gagné sur des commandes livrées, pas encore réglé. »).
16. « Commandes livrées » : « Aujourd'hui » et « Cette semaine » (depuis lundi), comptées dans l'historique ;
    « Voir l'historique ».

### Les autres pages

17. Historique, Profil, Papiers, Support et les cinq étapes d'inscription d'un restaurant pas encore validé prennent la
    même présentation (titres, cartes, boutons, messages) ;
    l'historique passe en cartes sur téléphone (règle du plan : un tableau devient des cartes sous 600 px). Aucune
    fonction nouvelle sur ces pages.
18. Plus aucun émoji servant d'icône dans la console (🔈 🔊 🧾 💰 ✅) ; les formulaires suivent la règle des messages de
    FEAT-029.

## Périmètre et exclusions

- **Dans le périmètre** :
  - les huit pages de la console restaurant : Commandes, Menu, Historique, Horaires, Relevé, Profil, Papiers, Support ;
  - l'interrupteur de pause, son rappel et la sonnerie, dans le cadre commun de la console ;
  - les composants du kit qu'il faut pour cela (onglets avec nombres, interrupteur, panneau latéral et fenêtre par le
    bas, fenêtre de confirmation) et les icônes Lucide qui manquent ;
  - les cinq étapes d'inscription d'un restaurant pas encore validé (`ApplicationSteps`, sur `main` depuis la 0.36.0) :
    la même présentation, des icônes dessinées au lieu de ⬜ ✅ ⏳ ❌, sans changer leurs règles.
- **Hors périmètre** :
  - tout changement du backend : les besoins sont dans la liste ci-dessous, pour le propriétaire du dépôt ;
  - le ticket imprimé (« Not now ») ;
  - une bannière sur les autres pages, la vibration, le titre de l'onglet, l'écran maintenu allumé (non choisis) ;
  - la console admin (phase 6) et l'application livreur (phase 5).

## Critères d'acceptation

- **FEAT-032-AC01** — Sous 905 px, le tableau montre quatre onglets avec leur nombre et un seul onglet à la fois ; dès
  905 px, quatre colonnes. Sur une tablette de 820 px, une commande passe de « Nouvelles » à « Prêtes » sans faire
  défiler les autres étapes.
- **FEAT-032-AC02** — Chaque carte montre son numéro sur une ligne, ses plats et options, son total et l'action de son
  étape, sans badge qui répète l'étape.
- **FEAT-032-AC03** — En préparation, une carte montre « N / T min » (T : temps de préparation du restaurant) ; orange
  dès 80 % de T ; rouge et « En retard de N min » au-delà de T.
- **FEAT-032-AC04** — Son activé, une nouvelle commande sonne et le son revient jusqu'à ce qu'elle soit acceptée,
  refusée ou expirée, sur toutes les pages de la console ; il s'arrête aussi quand un autre appareil la traite.
- **FEAT-032-AC05** — « Son activé » ou « Son coupé » est toujours visible sur le tableau ; son coupé, une ligne le dit
  avec « Activer le son ».
- **FEAT-032-AC06** — Refuser demande une raison parmi « Plat épuisé », « Trop de commandes », « Fermeture bientôt »,
  « Autre » ; « Autre » exige un texte ; sans raison, le refus ne part pas ; la raison est envoyée au serveur.
- **FEAT-032-AC07** — L'interrupteur « Ouvert » / « En pause » est dans la barre du haut (téléphone, tablette) et dans
  l'encadré du restaurant (ordinateur) ; mettre en pause demande une confirmation ; rouvrir se fait d'un toucher.
- **FEAT-032-AC08** — Après 30 minutes de pause, la console propose de rouvrir ; « Rester en pause » repousse le rappel
  de 30 minutes.
- **FEAT-032-AC09** — Le menu montre, pour chaque plat, la photo, le nom, le prix, les options et « Disponible » ou
  « Épuisé » ; toucher un plat ouvre le panneau (à droite sur ordinateur, par le bas sur téléphone) avec tous ses
  champs ; « Enregistrer » envoie les changements.
- **FEAT-032-AC10** — Dans le panneau, un groupe d'options se crée et les règles d'un groupe (nom, un seul choix ou
  plusieurs, obligatoire, minimum, maximum) se modifient ; les options d'un groupe existant sont affichées sans être
  modifiables tant que le serveur ne le permet pas.
- **FEAT-032-AC11** — Horaires : plusieurs plages par jour, qu'on ajoute et qu'on retire ; « Copier sur tous les
  jours » ; un jour fermé n'a pas de plage ; une plage invalide est signalée sous elle et n'est pas enregistrée.
- **FEAT-032-AC12** — Relevé : « Disponible » et « En attente » en grandes tuiles avec leur explication, sans mots
  anglais ; « Commandes livrées » aujourd'hui et cette semaine.
- **FEAT-032-AC13** — Historique, Profil, Papiers, Support et les étapes d'inscription ont la même présentation ;
  l'historique est en cartes sous 600 px ; aucun émoji ne sert d'icône dans la console.
- **FEAT-032-AC14** — Aucune page plus large que la fenêtre aux 7 tailles d'essai ; tout se fait au clavier ; chaque
  bouton, onglet et interrupteur a un nom lu par un lecteur d'écran ; les formulaires suivent la règle des messages de
  FEAT-029.
- **FEAT-032-AC15** — Interfaces seulement : aucun fichier de `apps/api`, `apps/worker` ni `packages/core`, aucune
  migration.

## Dépendances et contraintes

- **Interfaces seulement** depuis le 2026-12-04, avec les routes d'aujourd'hui :
  - le tableau : `GET /orders` ; `POST /orders/:id/confirm`, `/ready`, `/reject` (raison facultative pour le serveur,
    1 à 500 caractères, gardée dans l'historique de la commande) ; le temps réel `restaurant:orders:{id}` ;
  - la pause : `PATCH /restaurants/:id` avec `status: 'paused'` ou `'active'`, qui demande le droit
    `restaurants:write` : le propriétaire l'a, l'équipe (`restaurant_staff`) ne l'a pas ;
  - le menu : `GET /restaurants/me/menu`, `PATCH /products/:id`, `PATCH /products/:id/availability`,
    `POST /products/:id/option-groups`, `PATCH /option-groups/:id`, les routes des catégories ;
  - les horaires : `PUT /restaurants/me/hours`, qui accepte déjà plusieurs plages par jour (21 au plus en tout) ;
  - le relevé : `GET /restaurants/me/balance` et `GET /orders?status=delivered`.
- **Le son** : un navigateur ne joue un son qu'après un geste de la personne (`primeSound` d'aujourd'hui). Pour sonner
  sur toutes les pages, l'écoute des commandes passe du tableau au cadre commun de la console.
- **Argent** : les montants restent des chaînes d'unités mineures, affichés avec `formatCurrency` ; la console
  n'additionne aucun montant (les comptes du relevé sont des nombres de commandes).
- **Travail du propriétaire du dépôt sur la même console**, branche `feat/connexion-integration`, fusionné dans `main`
  en 0.36.0 (PR #49, 2026-12-07) :
  - `1e9b297` — inscription en cinq étapes (`ApplicationSteps`, liens de retour des pages Horaires, Menu, Papiers) ;
  - `0c4f0f8` et `90eec3e` — l'envoi d'une photo de plat (route `POST /products/:id/photo`,
    `api.restaurant.products.uploadPhoto`) et la photo affichée dès l'envoi, sans recharger la page.
    Cette feature garde ces comportements : le panneau du plat envoie sa photo par `api.restaurant.products.uploadPhoto`.
- **Ce que l'API ne fait pas encore** (liste pour le propriétaire ; rien n'empêche cette feature) :
  1. changer, ajouter ou retirer une option dans un groupe d'options existant ;
  2. l'heure d'acceptation d'une commande dans la liste du tableau (le retard compte aujourd'hui depuis l'arrivée) ;
  3. les ventes par jour et la liste des versements dans le relevé ;
  4. une pause qui se lève toute seule après une durée choisie ;
  5. l'e-mail de bienvenue d'un restaurant, qui parle encore de quatre étapes (constat d'audit `API-04`).

## Questions ouvertes

Propositions faites avec les maquettes ; elles valent décision faute d'objection à la confirmation :

- **L'interrupteur et l'équipe** : le serveur refuse la pause à l'équipe. L'équipe voit l'état ; un toucher dit « Seul
  le propriétaire peut mettre le restaurant en pause ». Le rappel des 30 minutes ne s'affiche que pour le propriétaire.
- **La sonnerie** : le tintement d'aujourd'hui, rejoué toutes les 4 secondes tant qu'une commande attend.
- **Le haut du tableau** : « Bonjour, … » disparaît du tableau pour laisser la place aux commandes (une centaine de
  pixels sur téléphone).
- **« Commandes livrées »** se comptent par la date de la commande : la liste ne donne pas l'heure de livraison.
- **La photo du plat** : « Changer la photo » envoie le fichier par la route du propriétaire (sur `main` depuis la
  0.36.0) ; le panneau n'a plus de champ « URL de l'image », comme le logo et la couverture (FEAT-022-Q20).
- **Les étapes d'inscription** : hors périmètre au départ pour ne pas croiser le travail du propriétaire ; sa branche
  étant fusionnée, elles prennent la présentation de la console (icônes dessinées), sans changer leurs règles.
- **Les raisons du refus** : « Plat épuisé » ne marque pas le plat « Épuisé » au menu (la commande ne dit pas quel
  plat du menu est en cause) ; c'est à faire dans le menu.
- **Une plage de nuit** (« 18:00 à 02:00 ») n'est pas possible : le serveur garde des plages dans une même journée ;
  on écrit « 18:00 à 23:59 » puis « 00:00 à 02:00 » le jour suivant.

## Références visuelles

| ID             | Source                                  | Objet                           | Nature  | Écran / route / état                                                             | Viewport                        | Annotations                                                                                   | Critères                         | Autorité    |
| -------------- | --------------------------------------- | ------------------------------- | ------- | -------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------- | ----------- |
| FEAT-032-VIS01 | assets/commandes-actuel-telephone.png   | capture du 2026-12-07 (0.35.0)  | actuel  | console restaurant `/restaurant`, 2 nouvelles, 3 en préparation, 2 prêtes        | 390×2292 (mobile, page entière) | colonnes empilées ; « 🔈 Activer le son » ; « il y a 31 min » sans retard                     | FEAT-032-AC01, AC03, AC05        | contextuel  |
| FEAT-032-VIS02 | assets/commandes-actuel-ordinateur.png  | capture du 2026-12-07 (0.35.0)  | actuel  | console restaurant `/restaurant`                                                 | 1366×768 (ordinateur)           | numéro coupé sur deux lignes ; badge qui répète l'étape                                       | FEAT-032-AC02                    | contextuel  |
| FEAT-032-VIS03 | assets/refus-actuel.png                 | capture du 2026-12-07 (0.35.0)  | actuel  | console restaurant `/restaurant`, « Refuser » touché                             | 390×844 (mobile)                | zone de texte facultative                                                                     | FEAT-032-AC06                    | contextuel  |
| FEAT-032-VIS04 | assets/menu-actuel.png                  | captures du 2026-12-07 (0.35.0) | actuel  | `/restaurant/menu` ; la fenêtre « Modifier »                                     | 1366×768 (ordinateur)           | pas de photo ; « URL de l'image » ; options en lecture seule                                  | FEAT-032-AC09, AC10              | contextuel  |
| FEAT-032-VIS05 | assets/horaires-releve-actuel.png       | captures du 2026-12-07 (0.35.0) | actuel  | `/restaurant/hours` ; `/restaurant/wallet`                                       | 1366×768 (ordinateur)           | une plage par jour ; « (pending) », « (available) »                                           | FEAT-032-AC11, AC12              | contextuel  |
| FEAT-032-VIS06 | assets/commandes-attendu-telephone.png  | maquettes                       | attendu | `/restaurant` : onglet « Nouvelles » ; refuser avec une raison ; mettre en pause | 390×844 (mobile)                | onglets avec nombres ; interrupteur « Ouvert » ; quatre raisons ; confirmation de la pause    | FEAT-032-AC01, AC02, AC05 à AC07 | faisant-foi |
| FEAT-032-VIS07 | assets/commandes-attendu-tablette.png   | maquette                        | attendu | `/restaurant`, onglet « En préparation », son coupé                              | 820×1180 (tablette)             | cartes par deux ; « 31 / 25 min » rouge, « 21 / 25 min » orange ; « Son coupé »               | FEAT-032-AC01, AC03, AC05        | faisant-foi |
| FEAT-032-VIS08 | assets/commandes-attendu-ordinateur.png | maquettes                       | attendu | `/restaurant` ; le même, en pause depuis 30 min                                  | 1366×768 (ordinateur)           | quatre colonnes ; interrupteur dans l'encadré du restaurant ; rappel « Toujours en pause »    | FEAT-032-AC01 à AC03, AC07, AC08 | faisant-foi |
| FEAT-032-VIS09 | assets/menu-attendu-ordinateur.png      | maquettes                       | attendu | `/restaurant/menu`, « Poulet braisé » ouvert ; le panneau plus bas               | 1366×768 (ordinateur)           | photos ; panneau à droite ; options avec leur écart de prix                                   | FEAT-032-AC09, AC10              | faisant-foi |
| FEAT-032-VIS10 | assets/menu-attendu-telephone.png       | maquette                        | attendu | `/restaurant/menu`, « Poulet braisé » ouvert                                     | 390×844 (mobile)                | le panneau par le bas                                                                         | FEAT-032-AC09, AC10              | faisant-foi |
| FEAT-032-VIS11 | assets/horaires-attendu.png             | maquettes, valeurs d'exemple    | attendu | `/restaurant/hours`                                                              | 1366×768 ; 390×844              | deux plages par jour ; « Ajouter une plage » ; « Copier sur tous les jours » ; dimanche fermé | FEAT-032-AC11                    | faisant-foi |
| FEAT-032-VIS12 | assets/releve-attendu.png               | maquette                        | attendu | `/restaurant/wallet`                                                             | 1366×768 (ordinateur)           | deux grandes tuiles ; « Commandes livrées »                                                   | FEAT-032-AC12                    | faisant-foi |
