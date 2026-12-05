---
id: FEAT-026
title: Navigation, partie 1 — un vrai menu dans les consoles restaurant et admin et des onglets dans l'application livreur, sur téléphone, tablette et ordinateur
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en
anglais, dictés) et de ses réponses aux questions à choix. C'est la première
des deux livraisons de la phase 1 du plan de refonte UI/UX du 2026-11-29 (les
phases sont dans docs/ROADMAP.md) ; la seconde portera sur le site client.

Messages d'origine :
- 2026-11-29 (le plan) : « … adapting to the above system resolution as
  responsiveness, the screen, if it is phone or laptop, and even their size …
  make a clear plan to make all of that, as well as the navigation bar … Based
  on all the portal as normal customers, deliverers, admin, also restaurant,
  and everything. »
- 2026-12-04 : « Next phase, navigation ».
- 2026-12-04 : « just focus on frontends no need any backends because he is on
  backends and me only frontends » (« he » : le propriétaire du dépôt).

Réponse du 2026-12-04 à la question « In which order should they go online? » :
« Consoles first, then the site (Recommended) ».

Confirmation (2026-12-05) : « build it », après les maquettes de la page privée
« Menus for the consoles and the courier app » (les références FEAT-026-VIS03
à VIS06 de ce fichier).
-->

# FEAT-026 — Navigation, partie 1 : consoles et application livreur

## Objectif utilisateur

Un restaurateur gère son menu et ses horaires depuis son téléphone. L'équipe DJAFAT traite les
demandes et les remboursements depuis n'importe quel écran. Un livreur passe de ses courses à ses gains
sans revenir en arrière.

Aujourd'hui, c'est impossible sur un téléphone ou une tablette tenue droite : sous 905 px, les deux
consoles n'affichent que le logo et « Déconnexion » (constat `FE-12` de l'audit). La console admin est
aussi plus large que la fenêtre à 1024 et 1366 px, et l'application livreur n'a que deux liens en bas de
l'accueil.

## Comportement attendu

### Console restaurant

1. **Téléphone et tablette droite (moins de 905 px).**
   - En haut, une barre blanche : le logo, qui ramène aux commandes, le nom du restaurant et son état
     (« Ouvert », « Fermé », « En pause »…). Toucher l'état ouvre la page Profil, où se trouve le bouton
     « Fermer maintenant ».
   - En bas, quatre onglets avec une icône et un nom : Commandes, Menu, Historique, Plus.
   - « Plus » ouvre un panneau qui monte du bas : Horaires, Relevé, Profil, Papiers, Support, puis la
     personne connectée et « Déconnexion ».
2. **Tablette couchée (905 à 1239 px).** Une colonne étroite à gauche, avec une icône et un nom pour
   chacune des huit pages, l'état du restaurant et « Quitter ». Elle laisse sa largeur au tableau des
   commandes et à ses quatre colonnes.
3. **Ordinateur (1240 px et plus).** Un menu à gauche : le logo, le nom du restaurant et son état, les
   huit pages, la personne connectée et « Déconnexion ».
4. **Le nombre de nouvelles commandes** est affiché sur « Commandes », quelle que soit la page ouverte.
   Il change tout seul quand une commande arrive ou est acceptée.

### Console admin

5. **Moins de 905 px.** En haut, une barre avec un bouton de menu, le logo et « Admin ». Le bouton ouvre
   un panneau à gauche avec toutes les pages.
6. **905 px et plus.** Le même menu est toujours visible à gauche.
7. **Les pages sont rangées par métier** :

   - Tableau de bord ;
   - Opérations : Commande par téléphone, Commandes, Demandes, Livreurs, Restaurants ;
   - Clients : Utilisateurs ;
   - Finance : Finance, Remboursements, Versements livreurs ;
   - Réglages : Quartiers, Sécurité.

   Chacun voit les mêmes pages qu'aujourd'hui selon son rôle : le support en voit deux, la finance
   trois, un administrateur douze. Un groupe vide n'apparaît pas.

8. **Ce qui attend une décision est compté** sur Demandes, Remboursements et Versements livreurs.

### Application livreur

9. **Quatre onglets en bas** : Accueil, Courses, Gains, Profil.
   - Accueil : passer en ligne, recevoir une course (comme aujourd'hui).
   - Courses : les courses livrées, par jour. Elles sont aujourd'hui en bas de la page des gains.
   - Gains : la semaine, le montant à recevoir, le retrait, le numéro Mobile Money, les versements.
   - Profil : le nom, le numéro, « Mes papiers », le véhicule et « Déconnexion ».
10. **Une course ne se perd pas de vue.** Sur les trois autres onglets, une barre au-dessus des onglets
    montre une nouvelle course avec son compte à rebours (« Voir »), ou la livraison en cours
    (« Reprendre »). L'onglet Accueil porte un repère tant qu'une offre attend.
11. **Sans onglets** : la livraison en cours, les papiers et l'inscription à terminer gardent tout
    l'écran. Sur un ordinateur, l'application reste une colonne de la largeur d'un téléphone, au centre.

### Partout

12. **La page ouverte est toujours repérable**, par la forme et pas seulement par la couleur. Une page de
    détail (un utilisateur, une demande) garde son entrée de menu allumée.
13. **Au clavier et au lecteur d'écran**, tout est accessible : un lien « Aller au contenu » en premier,
    des panneaux qui se ferment avec Échap et rendent la main au bouton qui les a ouverts, des compteurs
    lus avec leur sens (« 3 demandes à vérifier »).

## Périmètre et exclusions

- Dans le périmètre :
  - la structure des pages connectées des consoles restaurant et admin (en-tête, menus, compteurs) ;
  - les onglets de l'application livreur, la séparation de Courses et de Gains, la page Profil ;
  - les composants communs de `@djafat/ui` que cela demande, et les icônes Lucide ajoutées au même jeu.
- Hors périmètre :
  - **tout le backend** : `apps/api`, `apps/worker`, la base de données et les contrats de l'API ne
    changent pas. Ce qui manque est listé plus bas pour le propriétaire ;
  - le site client (seconde livraison de la phase 1) et l'application client Expo (phase 7) ;
  - le contenu des pages : tableau des commandes en onglets, alerte sonore sur toutes les pages,
    bouton « En pause » dans le menu (phase 4) ; recherche générale et chiffres de la console admin
    (phase 6) ; écrans du livreur (phase 5) ;
  - les écrans de connexion (phase 3) ;
  - la cloche de notifications dans les consoles : l'API n'écrit des notifications que pour les clients.

## Critères d'acceptation

- **FEAT-026-AC01** — Console restaurant, de 320 à 904 px : la barre du haut montre le logo, qui mène aux
  commandes, le nom du restaurant et son état ; la barre du bas a les onglets Commandes, Menu, Historique
  et Plus. « Plus » ouvre Horaires, Relevé, Profil, Papiers, Support, le nom de la personne connectée et
  « Déconnexion ».
- **FEAT-026-AC02** — Console restaurant, de 905 à 1239 px : une colonne à gauche montre une icône et un
  nom pour les huit pages, l'état du restaurant et « Quitter », et le tableau des commandes garde ses
  quatre colonnes à 1024 px. À partir de 1240 px, le menu montre aussi le nom du restaurant et la
  personne connectée.
- **FEAT-026-AC03** — Console admin : de 320 à 904 px, le bouton de menu ouvre un panneau avec toutes les
  pages permises au compte ; à partir de 905 px, le même menu est toujours visible. Les pages sont
  rangées dans l'ordre et les groupes décrits plus haut.
- **FEAT-026-AC04** — Les droits ne changent pas : le support, la finance et les administrateurs voient
  les mêmes pages qu'avant, un groupe sans page permise n'apparaît pas, et une adresse interdite renvoie
  toujours vers la première page permise.
- **FEAT-026-AC05** — « Commandes » (restaurant) affiche le nombre de commandes nouvelles, à jour sans
  recharger la page quand une commande arrive, est acceptée ou refusée. Demandes, Remboursements et
  Versements livreurs (admin) affichent ce qui attend, à jour à chaque changement de page et au retour
  sur l'onglet du navigateur. Rien n'est affiché à zéro ; au-delà de 99, « 99+ ». Si le nombre ne peut pas
  être lu, le menu reste utilisable, sans nombre et sans message d'erreur.
- **FEAT-026-AC06** — Application livreur : les onglets Accueil, Courses, Gains et Profil sont visibles
  sur ces quatre écrans. Courses montre les courses livrées par jour avec leur gain ; Gains ne les répète
  pas ; Profil montre le nom, le numéro, « Mes papiers », le véhicule quand il est connu et
  « Déconnexion ». La livraison en cours, les papiers et l'inscription à terminer n'ont pas d'onglets.
- **FEAT-026-AC07** — Application livreur : sur Courses, Gains et Profil, une nouvelle course s'annonce
  au-dessus des onglets avec son compte à rebours et « Voir », et disparaît à zéro ; une livraison en
  cours s'annonce avec « Reprendre ». L'onglet Accueil porte un repère tant qu'une offre attend.
- **FEAT-026-AC08** — À chaque taille d'essai, chaque page du menu mène à toutes les autres pages permises
  en deux gestes au plus.
- **FEAT-026-AC09** — Aucune page des deux consoles ni de l'application livreur n'est plus large que la
  fenêtre à 320, 360, 390, 768, 1024, 1366 et 1920 px, y compris la console admin à 1024 et 1366 px. La fin
  de chaque page reste visible au-dessus de la barre du bas.
- **FEAT-026-AC10** — L'entrée de la page ouverte se distingue par un fond ou une marque et un texte gras,
  et elle est annoncée aux lecteurs d'écran (`aria-current`). Une page de détail allume l'entrée de sa
  liste.
- **FEAT-026-AC11** — Au clavier, le premier arrêt est « Aller au contenu ». Un panneau ouvert garde le
  focus, se ferme avec Échap, par son bouton, en touchant à côté ou en choisissant une page, et rend le
  focus au bouton qui l'a ouvert. Un compteur est lu avec son sens. Sur un écran tactile, chaque cible
  fait au moins 44 px.
- **FEAT-026-AC12** — Rien d'autre ne change : les mêmes pages, textes et parcours, hors le déplacement
  des courses du livreur et de « Déconnexion ». Aucun fichier de `apps/api`, `apps/worker`,
  `packages/core` ni aucune migration n'est modifié.

## Dépendances et contraintes

- **Consigne de l'utilisateur (2026-12-04)** : seulement les interfaces ; le propriétaire du dépôt
  s'occupe du backend.
- **Décisions déjà prises** : le plan de refonte du 2026-11-29 (une barre latérale sur ordinateur, des
  onglets ou un panneau sur téléphone, les groupes de la console admin, les quatre onglets du livreur), et
  les règles de FEAT-025 (logo et icône de `djafat/` tels quels, sur blanc ; couleurs du logo ; icônes
  Lucide ; contraste vérifié).
- **Données utilisées, toutes existantes** :
  - restaurant : `GET /restaurants/me` (nom, état), `GET /orders` et le salon temps réel
    `restaurant:orders:{id}` (nouvelles commandes) ;
  - admin : `GET /admin/applications` (`counts`), `GET /admin/refunds`,
    `GET /admin/payouts?status=requested` ;
  - livreur : `GET /couriers/me`, `/offers`, `/deliveries`, `/earnings`, `/application`, et le salon
    `courier:{id}`.
- **Applications et paquets** : `packages/ui`, `packages/tokens`, `apps/restaurant`, `apps/admin`,
  `apps/courier`.
- **Nouvelle dépendance** : `react-native-svg` dans `apps/courier`, pour dessiner les mêmes icônes que sur
  le web (livrée avec Expo SDK 53).
- **Règles du README** : aucune n'est concernée (pas d'argent écrit, pas de grand livre, pas de secret).

### Pour le backend — liste pour le propriétaire

Rien de cette liste n'est nécessaire à cette feature ; chaque point rendrait les menus meilleurs.

1. Des notifications pour les restaurants (nouvelle commande) et pour l'équipe (nouvelle demande,
   remboursement refusé) : aujourd'hui, seuls les clients en reçoivent
   (`domain-event-notifications.listener.ts`).
2. Une route de comptage pour la console admin (demandes, remboursements, versements) : les menus lisent
   aujourd'hui trois listes entières pour en afficher le nombre.
3. Un salon temps réel pour l'équipe, que la console admin pourrait écouter, pour que ces nombres changent
   seuls.
4. Un contact de support DJAFAT dans la configuration publique, à montrer au livreur et au restaurant : la
   page Support dit encore « contactez votre interlocuteur DJAFAT habituel ».

Pour la seconde livraison, le site client :

5. La recherche pendant la frappe : `GET /restaurants?search=` ne trouve que des mots entiers. Vérifié sur le
   serveur le 2026-12-04 : « pou » et « poul » ne trouvent rien, « poulet » trouve deux restaurants (audit
   `API-03`). Des propositions de plats, et pas seulement de restaurants, aideraient aussi.
6. L'heure d'arrivée estimée d'une commande en route : l'API donne son état et des positions, pas de durée.
7. Le nom du restaurant dans `GET /orders/mine` : la liste ne donne que son identifiant.

## Questions ouvertes

Aucune au moment d'écrire : les choix de détail seront notés dans `clarifications.md`.

## Références visuelles

| ID             | Source                                   | Objet                          | Nature  | Écran / route / état                                                                 | Viewport              | Annotations                                                                                                                                                                             | Critères                        | Autorité    |
| -------------- | ---------------------------------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ----------- |
| FEAT-026-VIS01 | assets/navigation-actuel-telephone.png   | capture du 2026-12-04 (0.31.0) | actuel  | `/restaurant`, `/admin`, accueil du livreur, connectés                               | 390×844 (mobile)      | aucun menu dans les consoles ; deux liens en bas chez le livreur                                                                                                                        | FEAT-026-AC01, AC03, AC06       | contextuel  |
| FEAT-026-VIS02 | assets/navigation-actuel-admin-1366.png  | capture du 2026-12-04 (0.31.0) | actuel  | `/admin`, administrateur                                                             | 1366×768 (ordinateur) | la page fait 1427 px de large, « Déconnexion » est coupé                                                                                                                                | FEAT-026-AC03, AC09             | contextuel  |
| FEAT-026-VIS03 | assets/navigation-attendu-telephone.png  | maquette                       | attendu | restaurant (onglets, « Plus » ouvert) et admin (menu fermé, menu ouvert)             | 390×844 (mobile)      | dessinée sur les vrais écrans ; le contenu des pages reste celui d'aujourd'hui                                                                                                          | FEAT-026-AC01, AC03, AC05, AC10 | faisant-foi |
| FEAT-026-VIS04 | assets/navigation-attendu-tablette.png   | maquette                       | attendu | restaurant à 768 (`/restaurant/menu`) et 1024 px ; admin à 1024 px (`/admin/orders`) | 768×1024 et 1024×768  | colonne étroite avec des noms pour le restaurant, menu complet pour l'admin                                                                                                             | FEAT-026-AC01, AC02, AC03       | faisant-foi |
| FEAT-026-VIS05 | assets/navigation-attendu-ordinateur.png | maquette                       | attendu | restaurant et admin                                                                  | 1366×768 et 1366×650  | les douze pages de l'admin tiennent sans défiler dans 650 px de haut                                                                                                                    | FEAT-026-AC02, AC03, AC05       | faisant-foi |
| FEAT-026-VIS06 | assets/navigation-attendu-livreur.png    | maquette                       | attendu | Accueil, Courses, Gains, Profil                                                      | 390×844 (mobile)      | la barre bleu marine annonce une offre ou la livraison en cours ; les montants et les noms sont des exemples ; le contenu de Gains reste celui d'aujourd'hui, sans la liste des courses | FEAT-026-AC06, AC07             | faisant-foi |
