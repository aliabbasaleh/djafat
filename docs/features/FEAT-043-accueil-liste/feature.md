---
id: FEAT-043
title: L'accueil et la liste des restaurants — confiance, « Recommander », filtres en haut — phase 2 de la refonte, troisième partie
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches R-14 et R-15 de `docs/REFONTE-CE-QUI-RESTE.md` ; R-17 (les formulaires des adresses et du profil) fera la
feature suivante.

Message d'origine (2026-12-20), après la fusion de FEAT-042 : « Next on the redesign list are R-14 and R-15 (the home
page and the restaurant list with filters) and R-17 (the address and profile forms). »

Réponses du 2026-12-20, premier tour :
- Découpage : « Home + list now, forms next (Recommended) » — celle-ci = R-14, R-15 ; la suivante = R-17.
- Les filtres : « Chips + « Trier » (Recommended) ».
- « Recommander » : « Refill the cart (Recommended) ».
- L'accueil : « Points up top, band at bottom (Recommended) ».

Second tour :
- Les catégories : « Search by name + ask backend (Recommended) » — le serveur n'a pas de filtre par catégorie d'un
  restaurant à l'autre (son `categoryId` ne vise qu'une rubrique du menu d'un seul restaurant) ; une nouvelle tâche B-
  pour le propriétaire du dépôt.
- Restaurant fermé : « Show it, say it's closed (Recommended) ».
- « Mes commandes » : « Yes, on each delivered order (Recommended) ».
- Combien : « The last delivered one (Recommended) ».

Choix de l'agent, à confirmer avec ce document : les trois textes de confiance ; un restaurant qui n'est plus sur le site ne propose pas « Recommander » ; « Trier » dit le tri
choisi ; une catégorie à la fois ; les puces de catégories de l'accueil gardent leur recherche par nom et arrivent sur la
liste avec la puce choisie ; version 0.50.0.

Le document, avec ces choix et la version 0.50.0 : « Yes, build directly (Recommended) » (2026-12-20).

Troisième tour, à l'étape d'accueil (2026-12-20) : l'agent avait manqué que « Recommander » existe déjà dans « Mes
commandes » (FEAT-027, SPEC-027-05 R3, R4) ; ses questions le présentaient comme nouveau. Réponses :
- Quelles commandes : « Keep all past orders (Recommended) » — « Mes commandes » le garde sur toute commande passée
  (livrée, annulée, refusée, expirée) ; la carte de l'accueil prend la dernière commande livrée.
- Panier qui a déjà des plats : « Keep today's question (Recommended) » — « Remplacer votre panier par cette commande ? »,
  sur l'accueil aussi (le choix de l'agent « ajouter au panier du même restaurant » est retiré).
- Restaurant fermé : « Same everywhere (Recommended) » — « Fermé pour le moment » à la place du bouton, sur l'accueil et
  dans « Mes commandes » (SPEC-027-05 R4 laissait le bouton).
- Correction sans question : si rien ne peut être remis, le panier reste tel qu'il était, même après « Remplacer »
  (aujourd'hui il est vidé avant).
-->

# FEAT-043 — L'accueil et la liste des restaurants

## Objectif utilisateur

Un client qui arrive sur DJAFAT comprend en un coup d'œil pourquoi commander ici (payer comme il veut, des livreurs du
quartier, le suivi en direct) ; un client qui a déjà commandé refait sa commande habituelle en un geste ; et sur la liste
des restaurants, il trouve vite celui qui est ouvert, bien noté ou rapide, sans remplir de formulaire.

## Comportement attendu

**L'accueil (`/`, R-14)**

- **Trois points de confiance**, juste sous la recherche, chacun avec une icône dessinée : « Payez à la livraison ou par
  mobile money », « Des livreurs de votre quartier », « Suivez votre commande en direct ». Sur téléphone, trois lignes
  courtes ; sur ordinateur, trois colonnes.
- **« Recommander »** : un client connecté dont une commande a déjà été livrée voit, sous les points de confiance, une
  carte « Votre dernière commande » : le nom du restaurant, ce qu'elle contenait (« 2 × Poulet braisé, 1 × Jus de
  bissap ») et un bouton « Recommander ». Si ce restaurant est fermé en ce moment, la carte reste, avec « Fermé pour le
  moment » à la place du bouton. Un visiteur non connecté, un client sans commande livrée, ou dont le restaurant n'est
  plus sur le site, ne voit pas cette carte.
- **La bande « Devenir livreur · Inscrire mon restaurant »**, en bas de la page au-dessus du pied de page, mène aux
  inscriptions qui existent déjà dans « Mon compte ».
- Le reste de l'accueil ne change pas (le titre, la recherche, les catégories, les restaurants, « Voir tous les
  restaurants »).

**« Recommander » (l'accueil et « Mes commandes »)**

- Toucher « Recommander » remet dans le panier les plats de cette commande, avec les mêmes quantités et les mêmes
  options, aux prix d'aujourd'hui, puis ouvre le panier.
- Si le panier contient déjà des plats, la question qui existe déjà dans « Mes commandes » vient d'abord : « Remplacer
  votre panier par cette commande ? » ; « Annuler » ne change rien.
- Un plat ou une option qui n'est plus proposé est laissé de côté, et le client le lit en arrivant au panier, comme
  aujourd'hui (« Plus proposés : Jus de bissap »). Si plus rien n'est proposé, le panier reste tel qu'il était (même
  après « Remplacer ») et un message le dit sur place.
- Restaurant fermé en ce moment : « Fermé pour le moment » à la place du bouton ; restaurant qui n'est plus sur le
  site : pas de bouton.
- « Mes commandes » garde « Recommander » sur chaque commande passée (livrée, annulée, refusée, expirée), comme
  aujourd'hui (FEAT-027), avec ces règles.

**La liste des restaurants (`/restaurants`, R-15)**

- Le formulaire de filtres (la case « ouvert maintenant » et la liste de tri) laisse la place à une rangée de puces,
  collée sous la barre du haut quand on fait défiler : « Ouvert maintenant », « Trier », puis les catégories. Sur
  téléphone, la rangée défile de côté.
- « Ouvert maintenant » s'active et se désactive d'un toucher.
- « Trier » dit le tri choisi (« Trier : Mieux notés ») ; il ouvre, sur téléphone, une fenêtre qui monte du bas, et sur
  ordinateur, un petit menu : Recommandés (par défaut), Mieux notés, Plus rapides, Nom (A → Z). Le choix s'applique tout
  de suite et ferme la fenêtre.
- Une puce de catégorie cherche ce nom, comme les catégories de l'accueil aujourd'hui : elle remplace le texte tapé dans
  la recherche, se combine avec « Ouvert maintenant » et « Trier », et se retire d'un nouveau toucher. Une catégorie à la
  fois. Les catégories de l'accueil arrivent sur la liste avec leur puce choisie.
- Les puces choisies se voient (et sont annoncées comme choisies aux lecteurs d'écran). La recherche reste au-dessus de
  la rangée.
- Tout est dans l'adresse de la page, comme aujourd'hui : le bouton retour, le partage d'un lien et les pages suivantes
  gardent les filtres.
- Quand rien ne correspond : « Aucun restaurant ne correspond » et un bouton « Retirer les filtres ».

## Périmètre et exclusions

- Dans le périmètre : `apps/web` (l'accueil, la liste des restaurants, « Mes commandes », le panier pour le message des
  plats laissés de côté) ; le kit `packages/ui` si un morceau sert ailleurs (une fenêtre qui monte du bas, une puce) ;
  des icônes manquantes de `packages/tokens`.
- Hors périmètre :
  - les formulaires des adresses et du profil (R-17) : la feature suivante ;
  - tout changement du backend : un vrai filtre par catégorie d'un restaurant à l'autre (nouvelle tâche B- au plan),
    l'heure de réouverture d'un restaurant fermé (B-84), la distance ou le quartier des restaurants ;
  - la vitesse de chargement (R-18), mesurée après cette feature ;
  - l'application client Expo (phase 7), les consoles, l'application livreur.

## Critères d'acceptation

- **FEAT-043-AC01** — L'accueil montre, sous la recherche, les trois points de confiance avec leurs icônes dessinées ;
  en trois lignes sous 905 px, en trois colonnes à partir de 905 px.
- **FEAT-043-AC02** — Un client connecté dont une commande a été livrée voit « Votre dernière commande » (restaurant,
  plats et quantités, « Recommander ») ; restaurant fermé : « Fermé pour le moment » sans bouton ; un visiteur, un client
  sans commande livrée, ou une commande d'un restaurant qui n'est plus sur le site : pas de carte.
- **FEAT-043-AC03** — « Recommander » remet les plats, quantités et options de la commande dans le panier, puis ouvre le
  panier ; un panier qui a déjà des plats fait d'abord poser « Remplacer votre panier par cette commande ? », et
  « Annuler » ne change rien.
- **FEAT-043-AC04** — Un plat ou une option qui n'est plus proposé est laissé de côté et nommé au panier ; si rien n'est
  proposé, le panier reste tel qu'il était (même après « Remplacer ») et un message le dit.
- **FEAT-043-AC05** — Dans « Mes commandes », chaque commande passée garde « Recommander » avec les mêmes règles :
  restaurant fermé, « Fermé pour le moment » sans bouton ; restaurant qui n'est plus sur le site, pas de bouton.
- **FEAT-043-AC06** — L'accueil se termine par la bande « Devenir livreur · Inscrire mon restaurant », qui mène aux
  inscriptions de « Mon compte ».
- **FEAT-043-AC07** — Sur `/restaurants`, la rangée « Ouvert maintenant », « Trier », catégories remplace le formulaire
  et reste collée sous la barre du haut au défilement ; les puces choisies se voient et sont annoncées comme choisies.
- **FEAT-043-AC08** — « Trier » ouvre une fenêtre par le bas sous 905 px et un menu à partir de 905 px, avec
  Recommandés, Mieux notés, Plus rapides, Nom (A → Z) ; le choix s'applique tout de suite, et la puce dit le tri choisi.
- **FEAT-043-AC09** — Une puce de catégorie cherche ce nom, se combine avec « Ouvert maintenant » et « Trier », se retire
  d'un nouveau toucher ; les filtres vivent dans l'adresse (retour, lien partagé, pages suivantes) ; sans résultat,
  « Retirer les filtres ».
- **FEAT-043-AC10** — Aux 7 tailles d'essai (320 à 1920 px), l'accueil, la liste et « Mes commandes » restent dans
  l'écran ; accessibilité 100 et décalage de mise en page sous 0,1 là où `measure.mjs` mesure ; le parcours dans un
  navigateur (`pnpm test:e2e`) reste vert.

## Dépendances et contraintes

- Routes existantes seulement : la liste des restaurants (`GET /restaurants`, avec `openNow`, `sort` = `recommended`,
  `rating`, `delivery_time`, `name`, `search`), les catégories (`GET /categories`, des noms regroupés d'un restaurant à
  l'autre), les commandes du client (`GET /orders/mine`, puis `GET /orders/:id`, qui garde l'identifiant de chaque plat
  et de chaque option), le panier (`POST /carts/items` avec `selectedOptionIds` et `replaceCart`).
- Le nom et l'état du restaurant d'une commande viennent de la liste publique des restaurants, comme dans « Mes
  commandes » aujourd'hui.
- Les inscriptions livreur et restaurant : `/compte?inscription=livreur`, `/compte?inscription=restaurant`.
- Frontend seulement (le backend est la part du propriétaire du dépôt).
- Version : 0.50.0 à l'envoi (une nouvelle fonction).

## Questions ouvertes

Aucune bloquante : les huit réponses du 2026-12-20 tranchent. Hypothèses techniques dans `clarifications.md`.

## Références visuelles

Captures de `main` (0.49.0) sur le banc de test (`run.mjs --serve`, base d'essai neuve, données de démonstration), le
20 déc. 2026 : une commande en espèces chez Chez Fatimé (2 × Frites, 1 × Jus de bissap) menée jusqu'à « Livrée » par
l'API, puis les pages en visiteur et avec le client de démonstration. Seul Chez Fatimé est ouvert. En pleine page sur
téléphone, la barre des onglets, fixe, apparaît au milieu de l'image.

| ID             | Source                                  | Objet                         | Nature | Écran / route / état               | Viewport | Annotations                                                                                                                                     | Critères                                    | Autorité   |
| -------------- | --------------------------------------- | ----------------------------- | ------ | ---------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------- |
| FEAT-043-VIS01 | assets/actuel-accueil-visiteur-390.png  | Accueil, visiteur, téléphone  | actuel | `/`, non connecté                  | 390×844  | titre, recherche, « Catégories » (puces), « Restaurants » en 2 colonnes, « Voir tous les restaurants » ; pas de points de confiance ni de bande | FEAT-043-AC01, FEAT-043-AC06                | contextuel |
| FEAT-043-VIS02 | assets/actuel-accueil-visiteur-1366.png | Accueil, visiteur, ordinateur | actuel | `/`, non connecté                  | 1366×768 | mêmes blocs, restaurants en 4 colonnes                                                                                                          | FEAT-043-AC01, FEAT-043-AC06                | contextuel |
| FEAT-043-VIS03 | assets/actuel-accueil-client-390.png    | Accueil, client, téléphone    | actuel | `/`, connecté, une commande livrée | 390×844  | « Bonjour, Client Test » (le « 👋 » du kit, gardé par SPEC-025-04) au-dessus du titre ; rien sur la dernière commande                           | FEAT-043-AC02                               | contextuel |
| FEAT-043-VIS04 | assets/actuel-accueil-client-1366.png   | Accueil, client, ordinateur   | actuel | `/`, connecté, une commande livrée | 1366×768 | même chose sur ordinateur                                                                                                                       | FEAT-043-AC02                               | contextuel |
| FEAT-043-VIS05 | assets/actuel-liste-390.png             | Liste, téléphone              | actuel | `/restaurants`, sans filtre        | 390×844  | recherche, case « Ouvert maintenant », liste « Trier par » (Recommandés) ; « 4 restaurants · 1 ouvert sur cette page »                          | FEAT-043-AC07, FEAT-043-AC08, FEAT-043-AC09 | contextuel |
| FEAT-043-VIS06 | assets/actuel-liste-1366.png            | Liste, ordinateur             | actuel | `/restaurants`, sans filtre        | 1366×768 | même formulaire, la liste de tri sur toute la largeur ; pas de catégories sur la liste                                                          | FEAT-043-AC07, FEAT-043-AC08                | contextuel |
| FEAT-043-VIS07 | assets/actuel-liste-ouverts-390.png     | Liste, ouverts, téléphone     | actuel | `/restaurants?openNow=true`        | 390×844  | case cochée ; un restaurant                                                                                                                     | FEAT-043-AC07, FEAT-043-AC09                | contextuel |
| FEAT-043-VIS08 | assets/actuel-commandes-390.png         | « Mes commandes », téléphone  | actuel | `/commandes`, une commande livrée  | 390×844  | « Passées » : Chez Fatimé, « Livrée », « 2× Frites, 1× Jus de bissap », total, « Recommander » (FEAT-027)                                       | FEAT-043-AC03, FEAT-043-AC05                | contextuel |
| FEAT-043-VIS09 | assets/actuel-commandes-1366.png        | « Mes commandes », ordinateur | actuel | `/commandes`, une commande livrée  | 1366×768 | même carte dans une colonne de 720 px                                                                                                           | FEAT-043-AC05                               | contextuel |

Pas de référence « attendu » : comme pour FEAT-041 et FEAT-042, l'état attendu est défini par les croquis des questions,
les critères et les specs ; les captures de la réalisation seront montrées à la fin, aux 7 tailles d'essai.
