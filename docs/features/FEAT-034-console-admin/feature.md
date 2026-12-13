---
id: FEAT-034
title: Console admin — l'Accueil de ce qui attend, les commandes en onglets avec leur détail, les événements bloqués, toutes les pages à neuf
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Phase 6 du plan de refonte UI/UX du 2026-11-29 (« Admin console ») ; les phases 0 à 5 (FEAT-025 à FEAT-033) sont
sur `main` depuis la 0.39.1.

Message d'origine (2026-12-12) : l'utilisateur a recollé les points 3 et 4 de la réponse « what's next? » — « Phase 6:
the admin console (orders, users, refunds, payouts, settings) […] Small cleanups that can ride along with phase 6:
« Failed to fetch » still shows in English in some error messages (FE-15); a leftover from phase 4 (DOC-05: an old
spec and unused code); the Windows tests that sometimes time out (TEST-10). »

Réponses du 2026-12-12 :
- Pages : « All pages (Recommended) ».
- Accueil : « To-do + today's figures (Recommended) ».
- Appareils : « Computer first, phones too (Recommended) ».
- Commandes : « Status tabs + detail panel (Recommended) ».
- Utilisateurs : « Restyle only ».
- Remboursements et Versements : « Restyle the tables only ».
- Demandes à vérifier : « Restyle only ».
- Démarche : « Build directly (Recommended) » — pas de maquettes à confirmer ; captures d'exécution à la fin.
- Livreurs et Restaurants : « Restyle only (Recommended) ».
- Finance : « Restyle only ».
- Commande par téléphone : « Restyle only (Recommended) ».
- Événements bloqués : « Page + Accueil alert (Recommended) ».
-->

# FEAT-034 — Console admin

## Objectif utilisateur

L'équipe DJAFAT (admins, support, finance) voit en arrivant ce qui attend d'être traité et la journée en chiffres,
retrouve et comprend une commande sans quitter la liste, est prévenue quand le système n'arrive plus à envoyer ses
messages, et lit chaque page en français clair, sur un ordinateur comme sur un téléphone.

## Comportement attendu

- **Accueil** : « À traiter » — les demandes à vérifier, les remboursements à faire, les versements à envoyer, les
  commandes nouvelles et en livraison, chacun avec son nombre et un lien ; « Aujourd'hui » — les commandes du jour,
  livrées, annulées ou refusées, et le montant des commandes livrées, à l'heure de N'Djamena ; une ligne « Événements
  bloqués » seulement quand il y en a.
- **Commandes** : des onglets par étape avec leur nombre (À payer, Nouvelles, En préparation, Prêtes, En livraison,
  Livrées, Annulées, et Toutes) ; chaque commande avec son numéro, son restaurant, son état en français, son total et
  son heure ; le choix du restaurant par son nom. Une commande touchée s'ouvre dans un panneau (à droite sur ordinateur,
  par le bas sur téléphone) : les plats, les montants, le restaurant, le client, le livreur, les heures, et « Annuler la
  commande » avec une raison quand c'est permis.
- **Événements bloqués** : une page en lecture seule — ce que le système n'a pas réussi à envoyer, son objet, ses
  essais, sa dernière erreur, depuis quand.
- **Toutes les autres pages** (Utilisateurs, Restaurants, Livreurs, Demandes à vérifier, Remboursements, Versements,
  Finance, Commande par téléphone, Quartiers, Sécurité, Paramètres) : même contenu et mêmes actions qu'aujourd'hui,
  présentés à neuf — des mots français à la place des codes, les noms à la place des identifiants, des cartes au lieu
  des tableaux sur téléphone, aucun émoji servant d'icône.
- **Trois nettoyages** : une coupure réseau se dit en français dans toutes les applications (FE-15) ; la spec de la
  navigation des consoles mise à jour et le code mort de la console restaurant retiré (DOC-05) ; les deux tests de
  connexion lents sous Windows rendus rapides, sans rien affaiblir (TEST-10).

## Périmètre et exclusions

- Dans le périmètre : `apps/admin` (toutes ses pages), `packages/sdk` (le message d'une coupure réseau ; une fonction
  pour la liste des événements bloqués, route existante), `apps/restaurant` (code mort de DOC-05), `apps/web` (les deux
  tests de TEST-10), `packages/ui` et `packages/tokens` si un composant ou une icône manque.
- Hors périmètre : le serveur (`apps/api`, `apps/worker`, `packages/core`), les migrations ; une recherche de commande
  par numéro ou par date, l'adresse, le paiement et l'historique des états dans le panneau d'une commande (le serveur ne
  les donne pas encore — liste du propriétaire) ; réparer un événement bloqué (pas de route) ; les changements de
  comportement des pages refaites « à neuf ».

## Critères d'acceptation

- **FEAT-034-AC01** — L'Accueil montre « À traiter » (cinq lignes, chacune avec son nombre et un lien vers sa page) et
  « Aujourd'hui » (commandes du jour, livrées, annulées ou refusées, montant des commandes livrées, à l'heure de
  N'Djamena) ; la ligne « Événements bloqués » n'apparaît que quand il y en a.
- **FEAT-034-AC02** — Commandes : des onglets par étape avec leur nombre ; chaque commande avec son numéro, son
  restaurant, son état en mots français, son total et son heure ; le restaurant se choisit par son nom.
- **FEAT-034-AC03** — Une commande s'ouvre dans un panneau avec ses plats, ses montants, son restaurant, son client, son
  livreur et ses heures ; « Annuler la commande » demande une raison et n'apparaît que quand l'annulation est permise.
- **FEAT-034-AC04** — La page « Événements bloqués » liste en lecture seule ce que le système n'a pas pu envoyer (objet,
  essais, dernière erreur, depuis quand), pour les admins.
- **FEAT-034-AC05** — Les autres pages gardent leur contenu et leurs actions, avec des mots français à la place des
  codes, les noms à la place des identifiants et des cartes sur téléphone ; aucun émoji ne sert d'icône.
- **FEAT-034-AC06** — Une coupure réseau affiche une phrase en français, jamais « Failed to fetch », dans toutes les
  applications (FE-15).
- **FEAT-034-AC07** — SPEC-026-02 décrit ce que la console restaurant fait depuis FEAT-032, et le code qu'elle n'utilise
  plus est retiré avec ses tests (DOC-05).
- **FEAT-034-AC08** — Les deux tests de connexion lents sous Windows passent bien sous la limite de temps, avec les
  mêmes vérifications (TEST-10).
- **FEAT-034-AC09** — Aucune page plus large que l'écran de 320 à 1366 px ; tout se fait au clavier ; chaque bouton et
  champ a un nom lu par un lecteur d'écran ; cibles de 44 px au moins sur téléphone.
- **FEAT-034-AC10** — Interfaces seulement : aucun fichier du serveur, aucune migration.

## Dépendances et contraintes

- Règles du README : l'argent reste en unités mineures (`BigInt`) — le montant du jour s'additionne en `BigInt`.
- Routes existantes seulement : `GET /admin/orders` (étape et restaurant seulement, 50 par page, les plus récentes
  d'abord), `GET /orders/:id` (l'équipe lit une commande), `POST /admin/orders/:id/cancel` (second facteur),
  `GET /admin/outbox/stuck`, et les routes des autres pages, inchangées.
- Les nombres de l'Accueil et des onglets se lisent par plusieurs appels (le total de chaque liste) ; une route unique
  des nombres reste sur la liste du propriétaire.

## Questions ouvertes

- Le panneau d'une commande ne peut pas montrer l'adresse, le paiement ni l'historique des états : le serveur ne les
  donne pas à l'équipe (liste du propriétaire).
- Pas de recherche par numéro de commande ni par date côté serveur (liste du propriétaire).

## Références visuelles

| ID             | Source                                       | Objet                      | Nature | Écran / route / état      | Viewport | Annotations                                       | Critères      | Autorité   |
| -------------- | -------------------------------------------- | -------------------------- | ------ | ------------------------- | -------- | ------------------------------------------------- | ------------- | ---------- |
| FEAT-034-VIS01 | assets/accueil-actuel-ordinateur.png         | Accueil                    | actuel | `/admin`                  | 1366×900 | cinq liens, aucun nombre                          | FEAT-034-AC01 | contextuel |
| FEAT-034-VIS02 | assets/commandes-actuel-ordinateur.png       | Commandes                  | actuel | `/admin/orders`           | 1366×900 | états en codes anglais, « ID restaurant » à taper | FEAT-034-AC02 | contextuel |
| FEAT-034-VIS03 | assets/commandes-actuel-telephone.png        | Commandes sur téléphone    | actuel | `/admin/orders`           | 390×844  | tableau coupé à droite                            | FEAT-034-AC09 | contextuel |
| FEAT-034-VIS04 | assets/utilisateurs-actuel-telephone.png     | Utilisateurs sur téléphone | actuel | `/admin/users`            | 390×844  | colonne d'état coupée                             | FEAT-034-AC05 | contextuel |
| FEAT-034-VIS05 | assets/livreurs-actuel-ordinateur.png        | Livreurs                   | actuel | `/admin/couriers`         | 1366×900 | identifiants bruts, « offline »                   | FEAT-034-AC05 | contextuel |
| FEAT-034-VIS06 | assets/finance-actuel-ordinateur.png         | Finance                    | actuel | `/admin/finance`          | 1366×900 | comptes en codes anglais (`DJAFAT_REVENUE`)       | FEAT-034-AC05 | contextuel |
| FEAT-034-VIS07 | assets/remboursements-actuel-ordinateur.png  | Remboursements             | actuel | `/admin/refunds`          | 1366×900 | « cash » pour le moyen de paiement                | FEAT-034-AC05 | contextuel |
| FEAT-034-VIS08 | assets/demande-livreur-actuel-ordinateur.png | Demande d'un livreur       | actuel | `/admin/applications/...` | 1366×900 | papiers en liens, informations en liste           | FEAT-034-AC05 | contextuel |

Pas de référence « attendu » : à la demande de l'utilisateur (« Build directly »), l'état attendu est défini par les
critères et les specs ; les captures d'exécution (`assets/exec-*.png`) sont montrées à la fin.
