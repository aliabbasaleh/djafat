---
id: FEAT-041
title: La page d'un restaurant, le plat et le panier — fin de la phase 2 de la refonte, première partie
status: draft
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches R-01 à R-09 et R-12 de `docs/REFONTE-CE-QUI-RESTE.md` (phase 2 du plan de la refonte du 29 nov., jamais
faite en dehors de la page de commande FEAT-028).

Messages d'origine (2026-12-19) : « outside those that i will test on the phone, i need from the plan, phases that we had
already if they are already all covered » ; puis « make small file … and we will follow it to make it done » ; puis
« yes start FEAT-041 ».

Réponses du 2026-12-19 :
- Le plat : « Panel over the menu (Recommended) ».
- Après « Ajouter » : « Stay, « Ajouté · Annuler » (Recommended) ».
- Le « + » : « « + » on every dish (Recommended) ».
- Catégories et recherche : « Tabs + search icon (Recommended) ».
- Ordinateur : « Low banner + cart column (Recommended) ».
- Bouton du panier sur ordinateur : « Click opens a mini-cart (Recommended) ».
- Minimum de commande : « Show and block (Recommended) ».
- Retirer un plat : « Ask first ».
- Restaurant fermé : « Browse only (Recommended) ».
- Panier d'un autre restaurant : « A window with two choices (Recommended) ».
- Maquettes : « Build directly (Recommended) ».
-->

# FEAT-041 — La page d'un restaurant, le plat et le panier

## Objectif utilisateur

Un client remplit son panier sans quitter le menu du restaurant : il trouve vite une catégorie ou un plat, ajoute d'un
geste, voit tout de suite ce que contient son panier et ce qui manque pour atteindre le minimum du restaurant — sur un
téléphone comme sur un ordinateur.

## Comportement attendu

**Page d'un restaurant**

- **Catégories (R-01)** : les catégories du menu deviennent une rangée d'onglets, collée sous la barre du haut pendant le
  défilement. L'onglet actif suit la section lue ; toucher un onglet descend à sa section.
- **Recherche dans le menu (R-02)** : une icône de loupe au bout de la rangée ouvre un champ ; les plats se filtrent
  pendant la frappe (nom et description, sans tenir compte des accents ni des majuscules). Aucun plat trouvé : « Aucun
  plat ne correspond » avec « Effacer ».
- **« + » sur chaque plat (R-03)** : un plat sans options s'ajoute d'un toucher, et le « + » devient un compteur
  « − 1 + » ; un plat avec options ouvre le plat pour choisir. Un plat indisponible n'a pas de « + » (« Indisponible »,
  comme aujourd'hui). Au plus 99 par plat.
- **Mise en page (R-04)** : sur téléphone, la couverture en 16:9 puis les informations du restaurant ; sur ordinateur, un
  bandeau bas avec les informations, le menu en deux colonnes de plats et, à partir de 1240 px de large, le panier dans
  une colonne collée à droite (ses plats avec « − 1 + », le sous-total, le minimum, « Commander »). Sous 905 px, la barre
  « Voir le panier » reste (FEAT-027).
- Les émoji de ces deux pages (étoile de la note, repère de l'adresse, assiette sans photo, plat sans photo) deviennent
  des icônes dessinées.

**Le plat (R-05, R-06)**

- Toucher un plat ouvre un panneau par-dessus le menu : par le bas sur téléphone, au centre ou sur le côté sur ordinateur
  (le composant `AdaptiveDialog` du kit). Le menu reste derrière. L'adresse de la page change, si bien que le bouton
  retour du téléphone ferme le panneau ; un lien partagé vers le plat ouvre toujours sa page, comme aujourd'hui.
- « Ajouter » ferme le panneau et laisse le client sur le menu : le nombre du panier change, et un message « Ajouté ·
  Annuler » reste 5 secondes, lu par les lecteurs d'écran. « Annuler » retire ce qui vient d'être ajouté. La page du plat
  ouverte par un lien fait de même : elle reste sur place au lieu de mener au panier.

**Le panier**

- **Retirer un plat (R-07)** : une fenêtre demande d'abord « Retirer ce plat ? » (« Retirer », « Garder »). Le « − » d'un
  plat à 1 propose de le retirer, avec la même fenêtre. Partout : la page du panier, la colonne du panier, le mini-panier,
  le compteur d'un plat sur le menu.
- **Minimum du restaurant (R-08)** : sous le minimum, une barre de progression « Plus que 500 FCFA pour le minimum » et
  « Commander » grisé qui dit « Il manque 500 FCFA ». Le calcul porte sur le prix des plats, sans la livraison. Le serveur
  ne vérifie pas encore le minimum (audit `ORD-03`, B-61) : le site est seul à le faire en attendant.
- **Deuxième onglet (R-09)** : le nombre du panier est juste dans tous les onglets ouverts, et quand le client revient sur
  une page laissée de côté.
- **Mini-panier sur ordinateur (R-12)** : à partir de 905 px, un clic sur le bouton du panier de la barre du haut ouvre un
  petit panneau dessous : le restaurant, les plats avec « − 1 + », le sous-total, le minimum, « Commander ». Il s'ouvre au
  clic (pas au survol), au clavier et au toucher ; Échap ou un clic à côté le ferme. Sur téléphone, le bouton mène à la
  page du panier, comme aujourd'hui.

**Les cas particuliers**

- **Restaurant fermé ou en pause** : un bandeau en haut du menu, « Fermé pour le moment » ou « Fermé temporairement »,
  « Vous pouvez voir le menu » ; les « + » et « Ajouter » sont grisés. L'heure de réouverture n'est pas dite : les données
  publiques ne la donnent pas (besoin pour le propriétaire du dépôt).
- **Panier d'un autre restaurant** : une fenêtre « Commencer un nouveau panier ? — Votre panier contient des plats de
  Chez Fatimé. Le vider et commencer chez Le Sahel Grill ? » avec « Garder mon panier » et « Vider et ajouter ».
- Tout cela vaut pour le client connecté (panier du serveur) et pour le visiteur (panier du navigateur, FEAT-027).

## Périmètre et exclusions

- Dans le périmètre : `apps/web` (page d'un restaurant, page et panneau d'un plat, page du panier, barre du haut), le kit
  `packages/ui` pour ce qui manque (un message avec une action, un compteur « − 1 + », la rangée d'onglets collée si elle
  sert ailleurs), les icônes manquantes de `packages/tokens`.
- Hors périmètre :
  - tout changement du backend : l'heure de réouverture et la vérification du minimum par le serveur (B-61) restent au
    propriétaire du dépôt ;
  - la barre « Commande en cours », le bandeau « Hors connexion », le suivi d'une commande, l'accueil, la liste des
    restaurants, les autres émoji du site, les formulaires des adresses et du profil : la feature suivante (R-10, R-11, R-13 à R-17 de `docs/REFONTE-CE-QUI-RESTE.md`) ;
  - la page de commande elle-même (FEAT-028), sauf la fenêtre « Retirer ce plat ? » et le minimum ;
  - l'application client Expo (phase 7).

## Critères d'acceptation

- **FEAT-041-AC01** — Sur la page d'un restaurant, les onglets des catégories restent sous la barre du haut pendant le
  défilement, l'onglet actif suit la section lue et toucher un onglet mène à sa section ; au clavier aussi.
- **FEAT-041-AC02** — La recherche du menu filtre les plats pendant la frappe (accents et majuscules ignorés) et dit
  « Aucun plat ne correspond » avec « Effacer » quand rien ne correspond.
- **FEAT-041-AC03** — Un plat sans options s'ajoute d'un toucher sur « + », qui devient « − 1 + » avec la bonne
  quantité ; un plat avec options ouvre son panneau ; un plat indisponible n'a pas de « + ».
- **FEAT-041-AC04** — Toucher un plat ouvre son panneau par-dessus le menu (par le bas sous 905 px), le bouton retour le
  ferme, et l'adresse du plat ouverte directement montre sa page.
- **FEAT-041-AC05** — Après « Ajouter » ou « + », le client reste sur le menu, le nombre du panier change partout, et
  « Ajouté · Annuler » reste 5 s ; « Annuler » rend le panier d'avant.
- **FEAT-041-AC06** — Retirer un plat, ou passer de 1 à 0, demande « Retirer ce plat ? » ; « Garder » ne change rien.
- **FEAT-041-AC07** — Sous le minimum du restaurant, la barre dit ce qui manque et « Commander » est grisé avec
  « Il manque … » ; au minimum ou au-dessus, « Commander » marche comme aujourd'hui.
- **FEAT-041-AC08** — Un plat ajouté dans un onglet change le nombre du panier dans un autre onglet, au plus tard quand
  le client y revient.
- **FEAT-041-AC09** — À partir de 905 px, le bouton du panier ouvre le mini-panier au clic et au clavier ; Échap le
  ferme ; à partir de 1240 px, la page d'un restaurant montre la colonne du panier, collée pendant le défilement.
- **FEAT-041-AC10** — Restaurant fermé ou en pause : bandeau en haut, menu lisible, « + » et « Ajouter » grisés.
- **FEAT-041-AC11** — Ajouter chez un autre restaurant ouvre la fenêtre « Commencer un nouveau panier ? » ; « Garder mon
  panier » ne change rien, « Vider et ajouter » remplace le panier.
- **FEAT-041-AC12** — Aux 7 tailles d'essai (320 à 1920 px), aucune page plus large que l'écran ; plus aucun émoji sur
  la page d'un restaurant et sur celle d'un plat ; accessibilité 100 et décalage de mise en page sous 0,1 sur ces pages
  (`measure.mjs`) ; le parcours dans un navigateur (`pnpm test:e2e`) reste vert.

## Dépendances et contraintes

- Routes existantes seulement : le menu et le plat publics (`GET /restaurants/:slug/menu`, `GET /products/:id`), le
  panier (`/carts`), le panier du visiteur dans le navigateur (FEAT-027). Les lectures partagées de FEAT-039 servent à la
  colonne du panier et au mini-panier.
- Le panier d'un client connecté et celui d'un visiteur suivent les mêmes écrans ; le panier du visiteur passe au compte
  à la connexion, comme aujourd'hui.
- Version : 0.48.0 à l'envoi (une nouvelle fonction).

## Questions ouvertes

Aucune bloquante : les onze réponses du 2026-12-19 tranchent. Hypothèses techniques dans `clarifications.md`.

## Références visuelles

Captures de `main` (0.47.0) sur le banc de test (`pnpm test:e2e --serve`, base d'essai, données de démonstration), le
19 déc. 2026, en visiteur. En pleine page sur téléphone, la barre des onglets, fixe, apparaît au milieu de l'image.

| ID             | Source                                 | Objet                            | Nature | Écran / route / état                                  | Viewport | Annotations                                                                                 | Critères                                    | Autorité   |
| -------------- | -------------------------------------- | -------------------------------- | ------ | ----------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------- |
| FEAT-041-VIS01 | assets/restaurant-actuel-390.png       | Page d'un restaurant, téléphone  | actuel | `/restaurants/chez-fatime`, ouvert                    | 390×844  | catégories en simples titres, pas de « + », pas de recherche ; émoji ⭐ et 📍               | FEAT-041-AC01, FEAT-041-AC02, FEAT-041-AC03 | contextuel |
| FEAT-041-VIS02 | assets/restaurant-actuel-1366.png      | Page d'un restaurant, ordinateur | actuel | `/restaurants/chez-fatime`, ouvert                    | 1366×768 | la couverture remplit le premier écran ; le menu commence en bas ; pas de colonne du panier | FEAT-041-AC09, FEAT-041-AC12                | contextuel |
| FEAT-041-VIS03 | assets/plat-actuel-390.png             | Un plat, téléphone               | actuel | `/restaurants/chez-fatime/products/…`, Poulet braisé  | 390×844  | page à part, quitte le menu                                                                 | FEAT-041-AC04                               | contextuel |
| FEAT-041-VIS04 | assets/plat-actuel-1366.png            | Un plat, ordinateur              | actuel | `/restaurants/chez-fatime/products/…`, Poulet braisé  | 1366×768 | page à part, colonne étroite                                                                | FEAT-041-AC04                               | contextuel |
| FEAT-041-VIS05 | assets/panier-actuel-390.png           | Panier du visiteur, téléphone    | actuel | `/panier` juste après « Ajouter » sur Frites          | 390×844  | « Ajouter » mène ici ; « Retirer » sans question ; pas de minimum                           | FEAT-041-AC05, FEAT-041-AC06, FEAT-041-AC07 | contextuel |
| FEAT-041-VIS06 | assets/panier-actuel-1366.png          | Panier du visiteur, ordinateur   | actuel | `/panier` juste après « Ajouter » sur Frites          | 1366×768 | le bouton du panier de la barre mène à cette page                                           | FEAT-041-AC07, FEAT-041-AC09                | contextuel |
| FEAT-041-VIS07 | assets/restaurant-pause-actuel-390.png | Restaurant en pause, téléphone   | actuel | `/restaurants/snack-rapide`, « Fermé temporairement » | 390×844  | seul le badge le dit ; les plats s'ouvrent et s'ajoutent                                    | FEAT-041-AC10                               | contextuel |

Pas de référence « attendu » : à la demande de l'utilisateur (« Build directly »), l'état attendu est défini par les
croquis des questions, les critères et les specs ; les captures de la réalisation (`assets/exec-*.png`) seront montrées
à la fin, aux 7 tailles d'essai.
