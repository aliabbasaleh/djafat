---
id: FEAT-027
title: Navigation, partie 2 — le site client : barre du haut avec recherche, notifications et panier, quatre onglets, panier sans compte et « Mes commandes »
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en
anglais, dictés) et de ses réponses aux questions à choix. Seconde livraison de
la phase 1 du plan de refonte UI/UX du 2026-11-29 ; la première (FEAT-026, les
consoles et l'application livreur) est sur `main` depuis la 0.32.0.

Messages d'origine :
- 2026-11-29 (le plan) : « … as well as the navigation bar … Based on all the
  portal as normal customers, deliverers, admin, also restaurant, and
  everything. »
- 2026-12-04 : « just focus on frontends no need any backends because he is on
  backends and me only frontends » (« he » : le propriétaire du dépôt).
- 2026-12-05 : « what's next? », puis « yes go on » (commencer FEAT-027 par les
  questions).

Décisions du 2026-11-29 (plan) : panier sans compte, connexion au moment de
« Commander », fusion dans le panier du compte (D1) ; sur téléphone, tout dans
la barre du haut — logo, lieu, recherche, cloche, panier compté — et les onglets
Accueil · Restaurants · Commandes · Compte (D3) ; texte bleu marine sur l'orange
(D4).

Réponses du 2026-12-05 (toutes les options recommandées) :
- Recherche : « Suggestions as you type ».
- Cloche : « Panel of the latest ».
- Panier à la connexion : « Keep the new one ».
- « Mes commandes » : « Current first + Recommander ».
- Lieu : « Livrer à + quartier ».
- Téléphone : « Voir le panier » sur les pages d'un restaurant (« On restaurant pages »).
- Ordinateur : « One full bar ».
- Onglet Compte : « A Compte page ».

Confirmation (2026-12-05) : « yes build it », après les maquettes FEAT-027-VIS03 à VIS05 et les deux
propositions annoncées (le grand champ de recherche de l'accueil reste, avec les mêmes suggestions ;
« Recommander » chez un restaurant fermé remplit quand même le panier).
-->

# FEAT-027 — Navigation, partie 2 : le site client

## Objectif utilisateur

Un client de N'Djamena trouve vite un restaurant ou un plat, remplit son panier sans créer de compte,
suit ses commandes et voit ce qui leur arrive sans aller les chercher.

Aujourd'hui (0.32.0, constats mesurés le 2026-12-05 sur les constructions de production) :

- il faut se connecter avant d'ajouter un premier plat ;
- il n'y a pas de page « Mes commandes », seulement la page d'une commande ;
- les notifications que l'API garde pour chaque client ne s'affichent nulle part ;
- on ne cherche que depuis la page Restaurants, et l'API ne trouve pas un bout de nom de restaurant
  (« fat » ne trouve pas « Chez Fatimé », constat `API-03`) ;
- la barre du bas propose Panier, Adresses et Profil, mais pas les commandes ; le lieu dit toujours
  « N'Djamena ».

## Comportement attendu

### Téléphone et tablette droite (moins de 905 px)

1. **La barre du haut** montre, de gauche à droite :
   - le logo, qui ramène à l'accueil ;
   - « Livrer à » et le quartier de l'adresse par défaut (« Moursal ») — pour un visiteur, « N'Djamena » ;
   - la loupe ;
   - la cloche avec le nombre de notifications non lues — pour un client connecté seulement ;
   - le panier avec le nombre de plats qu'il contient.
2. **Les onglets du bas** : Accueil, Restaurants, Commandes, Compte.
3. **La recherche.** La loupe ouvre un champ par-dessus la page. Dès la deuxième lettre, il propose les
   restaurants et les catégories dont le nom contient ce qui est tapé, au début comme au milieu d'un mot,
   sans tenir compte des accents ni des majuscules : « piz » propose « Pizza N'Djam » et « Pizzas ». Une
   suggestion ouvre sa page. « Tous les résultats » et la touche Entrée ouvrent la page Restaurants avec
   les restaurants trouvés de la même façon.
4. **La cloche** ouvre un panneau avec les dernières notifications, de la plus récente à la plus ancienne :
   « Commande acceptée », « Commande livrée », « Commande annulée », « Commande expirée », « Paiement
   refusé », avec le restaurant, le numéro de la commande et l'heure. Les non lues sont marquées. En
   toucher une la marque lue et ouvre sa commande. En bas : « Voir mes commandes ».
5. **« Livrer à »** ouvre un panneau avec les adresses enregistrées : en choisir une la rend adresse par
   défaut. « Ajouter une adresse » et « Gérer mes adresses » mènent à la page des adresses.
6. **Le panier sans compte.**
   - Un visiteur ajoute des plats sans se connecter ; le panier vit dans son navigateur.
   - Un seul restaurant à la fois, comme aujourd'hui : un plat d'un autre restaurant demande s'il faut
     vider le panier.
   - À « Commander », il se connecte ou crée son compte, puis revient à son panier. Ce panier remplace
     celui que son compte avait enregistré (sur un autre appareil, par exemple), avec le message
     « Votre panier précédent a été remplacé ».
7. **La barre « Voir le panier »**, au-dessus des onglets sur la page d'un restaurant et sur celle d'un plat,
   quand le panier a des plats : leur nombre et le total ; elle ouvre le panier.
8. **L'onglet Commandes** ouvre « Mes commandes » :
   - en haut, les commandes en cours, avec leur état et « Suivre », qui ouvre la page de suivi ;
   - puis les commandes passées, avec le restaurant, la date, les plats, le total et l'état ;
   - « Recommander » remet les mêmes plats dans le panier, s'ils sont encore proposés ; ceux qui ne le
     sont plus sont nommés.
9. **L'onglet Compte**, pour un client connecté : son nom et son numéro, puis « Mes adresses », « Mon
   profil », « Conditions d'utilisation » et « Déconnexion ». Pour un visiteur : la page de connexion et
   d'inscription d'aujourd'hui.

### Ordinateur (905 px et plus)

10. **Une seule barre en haut** : le logo, « Livrer à », les liens Restaurants et Mes commandes, le champ de
    recherche avec les mêmes suggestions, la cloche, le panier et le menu du compte (ses initiales : Mon
    profil, Mes adresses, Déconnexion). Pour un visiteur : « Compte » à la place du menu, sans cloche.
    Pas d'onglets en bas.

### Partout

11. Les pages ne changent pas, hormis leur navigation et le logo d'un restaurant, qui n'est plus étiré
    sur téléphone (constat `FE-13`). Le pied de page reste. Au clavier : « Aller au contenu » d'abord,
    les panneaux se ferment avec Échap et rendent la main au bouton qui les a ouverts. Les nombres sont lus
    avec leur sens (« 2 plats dans le panier », « 5 notifications non lues »).

## Périmètre et exclusions

- **Dans le périmètre** : la barre du haut et les onglets du site, la recherche avec suggestions, la
  cloche et son panneau, le choix de l'adresse, le panier sans compte et son passage au compte, la barre
  « Voir le panier », la page « Mes commandes » avec « Recommander », la page Compte, la correction `FE-13`
  ; les fonctions du SDK pour les routes de notifications qui existent déjà ; les textes français des cinq
  notifications.
- **Hors périmètre** :
  - tout changement du backend : les besoins sont dans la liste ci-dessous, pour le propriétaire du
    dépôt ;
  - la commande elle-même — paiement choisi avant « Commander », page de commande en une fois — : phase 2 ;
  - les notifications sur le téléphone (push), l'application client Expo (phase 7) ;
  - les consoles et l'application livreur (FEAT-026).

## Critères d'acceptation

- **FEAT-027-AC01** — De 320 à 904 px : la barre du haut (logo, « Livrer à » et le quartier ou
  « N'Djamena », loupe, cloche avec le nombre de non lues pour un client connecté, panier avec le nombre
  de plats) et les onglets Accueil, Restaurants, Commandes et Compte, l'onglet de la page ouverte signalé.
- **FEAT-027-AC02** — Dès la deuxième lettre, la recherche propose les restaurants et les catégories dont
  le nom contient le texte, sans tenir compte des accents ni des majuscules (« piz » : « Pizza N'Djam »,
  « Pizzas » ; « fat » : « Chez Fatimé ») ; une suggestion ouvre sa page ; « Tous les résultats » et Entrée
  ouvrent la page Restaurants avec ces restaurants et ceux que la recherche d'aujourd'hui trouve déjà (par
  un plat, par exemple).
- **FEAT-027-AC03** — La cloche ouvre les dernières notifications en français, avec le restaurant, le
  numéro de la commande et l'heure ; les non lues sont marquées et comptées ; en ouvrir une la marque lue
  et ouvre sa commande ; un visiteur n'a pas de cloche.
- **FEAT-027-AC04** — « Livrer à » montre le quartier de l'adresse par défaut ; choisir une autre adresse
  enregistrée la rend adresse par défaut ; « Ajouter une adresse » mène à la page des adresses ; un
  visiteur voit « N'Djamena ».
- **FEAT-027-AC05** — Un visiteur ajoute des plats sans se connecter, et le nombre du panier suit ; un plat
  d'un autre restaurant demande de vider le panier ; à « Commander », il se connecte puis revient à son
  panier, qui remplace le panier enregistré de son compte, avec le message « Votre panier précédent a été
  remplacé ».
- **FEAT-027-AC06** — Sur la page d'un restaurant ou d'un plat, quand le panier a des plats, la barre
  « Voir le panier » montre leur nombre et le total, et ouvre le panier.
- **FEAT-027-AC07** — « Mes commandes » montre d'abord les commandes en cours (état, « Suivre »), puis les
  passées (restaurant, date, plats, total, état) ; « Recommander » remet au panier les plats encore
  proposés et nomme les autres.
- **FEAT-027-AC08** — L'onglet Compte d'un client connecté montre son nom, son numéro, « Mes adresses »,
  « Mon profil », « Conditions d'utilisation » et « Déconnexion » ; celui d'un visiteur, la connexion et
  l'inscription d'aujourd'hui.
- **FEAT-027-AC09** — Dès 905 px : une seule barre (logo, « Livrer à », Restaurants, Mes commandes,
  recherche avec suggestions, cloche, panier, menu du compte), sans onglets.
- **FEAT-027-AC10** — Aucune page du site n'est plus large que la fenêtre à 320, 360, 390, 768, 1024, 1366
  et 1920 px, et la fin de chaque page reste visible au-dessus des onglets et de la barre du panier.
- **FEAT-027-AC11** — « Aller au contenu » est le premier arrêt au clavier ; les panneaux gardent le focus,
  se ferment avec Échap et le rendent au bouton ; les nombres sont lus avec leur sens.
- **FEAT-027-AC12** — Interfaces seulement : aucun fichier de `apps/api`, `apps/worker`, `packages/core` ni
  migration ; le logo d'un restaurant n'est plus étiré sur téléphone (`FE-13`).

## Dépendances et contraintes

- **Interfaces seulement** (décision du 2026-12-04) : uniquement des routes qui existent — catalogue
  (`/restaurants`, `/categories`, menu d'un restaurant, plat), panier (`/carts`, `/carts/items` avec
  `replaceCart`), commandes (`/orders/mine`, `/orders/:id`), notifications (`/notifications`,
  `/notifications/unread-count`, `/notifications/:id/read` ; fonctions du SDK à ajouter), adresses
  (`/users/me/addresses`, adresse par défaut), connexion.
- **Argent** : affiché en unités mineures (`bigint`) comme partout ; le panier d'un visiteur ne garde que
  des choix, jamais un prix qui ferait foi — le serveur recalcule tout quand le panier passe au compte.
- **Ce que l'API ne fait pas encore** (liste pour le propriétaire, aucun n'empêche cette feature) :
  1. le nom du restaurant dans `GET /orders/mine` (en attendant : la liste publique des restaurants) ;
  2. les textes des notifications (l'API envoie des clés ; le site garde ses textes français) ;
  3. la recherche par début de mot (`API-03` ; en attendant : les suggestions dans le navigateur) ;
  4. « Recommander » et le passage d'un panier de visiteur en une seule demande chacun ;
  5. une notification quand le livreur part avec la commande.

## Questions ouvertes

Aucune. Les deux propositions faites avec les maquettes valent décision, faute d'objection à la
confirmation (2026-12-05) : le grand champ de recherche de l'accueil reste, avec les mêmes suggestions ;
« Recommander » chez un restaurant fermé remplit quand même le panier, qui dit déjà quand le restaurant
est fermé.

## Références visuelles

| ID             | Source                                         | Objet                                                   | Nature  | Écran / route / état                                                       | Viewport              | Annotations                                                                                  | Critères             | Autorité    |
| -------------- | ---------------------------------------------- | ------------------------------------------------------- | ------- | -------------------------------------------------------------------------- | --------------------- | -------------------------------------------------------------------------------------------- | -------------------- | ----------- |
| FEAT-027-VIS01 | assets/navigation-site-actuel-telephone.png    | capture du 2026-12-05 (0.32.0)                          | actuel  | `/` visiteur, `/` connectée, `/restaurants/chez-fatime`                    | 390×844 (mobile)      | cinq onglets sans « Commandes » ; « N'Djamena » fixe ; logo du restaurant étiré (`FE-13`)    | FEAT-027-AC01, AC12  | contextuel  |
| FEAT-027-VIS02 | assets/navigation-site-actuel-ordinateur.png   | capture du 2026-12-05 (0.32.0)                          | actuel  | `/` connectée                                                              | 1366×768 (ordinateur) | « Mes adresses », « Panier », le prénom ; pas de recherche dans la barre                     | FEAT-027-AC09        | contextuel  |
| FEAT-027-VIS03 | assets/navigation-site-attendu-telephone-1.png | maquette dessinée sur les vrais écrans, données réelles | attendu | accueil ; recherche « piz » ; panneau des notifications ; « Livrer à »     | 390×844 (mobile)      | cliente de l'environnement privé (5 notifications, 2 plats au panier, une adresse à Moursal) | FEAT-027-AC01 à AC04 | faisant-foi |
| FEAT-027-VIS04 | assets/navigation-site-attendu-telephone-2.png | maquette dessinée sur les vrais écrans, données réelles | attendu | restaurant avec « Voir le panier » ; « Mes commandes » ; Compte ; visiteur | 390×844 (mobile)      | une commande acceptée en cours, trois passées ; 2 plats pour 4 500 FCFA                      | FEAT-027-AC05 à AC08 | faisant-foi |
| FEAT-027-VIS05 | assets/navigation-site-attendu-ordinateur.png  | maquette dessinée sur les vrais écrans, données réelles | attendu | accueil ; recherche « piz » avec ses suggestions                           | 1366×768 (ordinateur) | une seule barre, sans onglets                                                                | FEAT-027-AC02, AC09  | faisant-foi |
