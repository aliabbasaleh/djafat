---
id: FEAT-042
title: Le suivi d'une commande, la barre « Commande en cours » et le bandeau hors connexion — phase 2 de la refonte, deuxième partie
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches R-10, R-11 (le bandeau seulement), R-13 et R-16 de `docs/REFONTE-CE-QUI-RESTE.md`.

Message d'origine (2026-12-19), en réponse à « What's next » : « 3. Me: FEAT-042, the next redesign piece. It covers:
order tracking without emoji (R-13); the « Commande en cours » bar (R-10); the offline banner (R-11); the home page and
the restaurant list with filters (R-14, R-15); the last emoji (R-16); the address and profile forms (R-17). It starts
with question rounds, as usual. » ; puis « merge it when green, then start FEAT-042 ».

Réponses du 2026-12-19 :
- Découpage : « Two features, order first (Recommended) » — celle-ci = R-10, R-11, R-13, R-16 ; la suivante = R-14,
  R-15, R-17.
- Hors connexion : « We do the banner only » — la file des nouveaux essais et le côté serveur de F-82 restent au
  propriétaire du dépôt.
- La barre « Commande en cours » : « Bottom on phone, under bar on PC (Recommended) ».
- Le suivi, sur téléphone : « Status first (Recommended) ».
- L'aide : « WhatsApp + call (Recommended) ».
- Plusieurs commandes en cours : « Latest + count (Recommended) ».
- Le bandeau : « Top, honest text (Recommended) ».
- Le document, avec cinq choix de l’agent (le titre de l’étape devient celui de la page ; l’aide dans tous les états ;
  « Voir le panier » au-dessus de la barre ; le bandeau aussi quand une demande échoue faute de réseau ; les « ✓ » en
  icônes, les textes partagés avec Expo inchangés) et la version 0.49.0 : « Yes, build directly (Recommended) ».
-->

# FEAT-042 — Le suivi d'une commande, la barre « Commande en cours » et le bandeau hors connexion

## Objectif utilisateur

Un client qui a commandé sait à tout moment où en est sa commande, d'un coup d'œil, depuis n'importe quelle page du
site ; il a son code de livraison sous les yeux quand le livreur arrive, et quelqu'un à qui écrire en cas de problème.
Quand le réseau tombe, le site le lui dit au lieu de sembler bloqué.

## Comportement attendu

**Le suivi d'une commande (`/commandes/[id]`, R-13)**

- **Le statut d'abord** : en haut de la page, « Commande DJ-4821 », puis l'étape en cours en grand, avec une icône
  dessinée (plus d'émoji), son titre et une phrase d'explication (« Le livreur est en route »…). Le titre de l'étape est
  le titre de la page. Dessous, la ligne des 5 étapes (Reçue, Acceptée, Prête, En route, Livrée), l'étape en cours
  marquée. Les 13 états d'une commande ont chacun leur icône et leur texte (à payer, reçue, acceptée, en préparation,
  prête, livreur en route vers le restaurant, commande récupérée, en route, livrée, annulée, refusée, expirée).
- **Le code de livraison bien visible** : dès que le livreur a la commande et jusqu'à la remise (ce que le serveur
  permet aujourd'hui), le code s'affiche juste sous l'étape en cours, en très grands chiffres espacés, avec « Donnez-le
  au livreur à son arrivée, et à personne d'autre. »
- **La carte** vient ensuite, quand elle a lieu d'être (comme aujourd'hui, à partir de « prête ») : le restaurant et la
  maison marqués par des repères dessinés (plus d'émoji), le livreur quand il roule, et l'estimation « Le livreur arrive
  dans environ 6 min » avec une icône. Elle se charge après le reste de la page.
- **L'aide** : « Un problème avec la commande ? » et deux boutons, « WhatsApp » (le message contient déjà le code de la
  commande) et « Appeler », vers les numéros de la page Contact. Elle reste sur la page dans tous les états, livrée ou
  annulée compris. Sans numéro configuré, elle ne s'affiche pas (comme sur la page Contact).
- Le reste de la page garde ce qu'il fait aujourd'hui (choisir le paiement, payer à la porte, annuler, les plats et le
  total, « Suivi en direct activé ») avec les icônes dessinées et le style de la refonte.

**La barre « Commande en cours » (R-10)**

- Un client connecté qui a au moins une commande en cours (de « paiement à choisir » à « en route ») voit une barre sur
  toutes les pages du site, sauf les pages de suivi d'une commande : sur téléphone, une barre fine au-dessus des onglets
  du bas ; sur ordinateur, une bande sous la barre du haut.
- Une commande : « Commande en cours · En route › » (l'étape du moment) ; la toucher ouvre son suivi. Une commande à
  payer dit « Paiement à choisir ».
- Deux commandes ou plus : « 2 commandes en cours › », qui ouvre la liste des commandes.
- Elle suit la commande en direct : l'étape change sans recharger la page. Elle disparaît une fois la commande livrée
  (ou annulée, refusée, expirée).
- Sur la page d'un restaurant, sur téléphone, la barre « Voir le panier » passe au-dessus d'elle.
- Un visiteur non connecté ne la voit jamais.

**Le bandeau hors connexion (R-11, le bandeau seulement)**

- Quand le téléphone perd le réseau, ou qu'une demande à DJAFAT échoue faute de réseau, une bande fine apparaît sous la
  barre du haut, sur toutes les pages : « Vous êtes hors connexion. Vérifiez votre réseau. »
- Quand la connexion revient : « De nouveau en ligne », en vert, pendant 3 secondes, puis la bande disparaît.
- Les lecteurs d'écran annoncent les deux messages. La bande ne cache rien de la page.
- Elle ne promet pas de nouvel essai automatique : la file des nouveaux essais (F-82) est la part du propriétaire du
  dépôt. Le reste du site se comporte comme aujourd'hui pendant la coupure.

**Les derniers émoji du site (R-16)**

- Les émoji qui servent encore d'icônes deviennent des icônes dessinées du kit : le suivi d'une commande, le paiement à
  la porte, la carte, la page introuvable, la page des adresses, la note vocale, la fin de l'inscription d'un livreur ou
  d'un restaurant, l'étape WhatsApp. Les coches « ✓ » écrites dans le texte (« ✓ vérifié », « Confirmé ✓ », « ✓ Repère
  choisi ») aussi.
- Les textes partagés avec l'application Expo (`packages/sdk`) ne changent pas : le site n'en affiche plus l'émoji.

## Périmètre et exclusions

- Dans le périmètre : `apps/web` (la page de suivi, la mise en page commune pour la barre et le bandeau, les composants
  qui portent encore des émoji) ; le kit `packages/ui` si un morceau sert ailleurs ; les icônes manquantes de
  `packages/tokens` (une toque, pas de réseau, un micro, un carré d'arrêt).
- Hors périmètre :
  - tout changement du backend : appeler le livreur (le client ne reçoit pas son numéro), son nom, l'heure d'arrivée
    calculée par le serveur (B-42), un canal en direct propre au client — à la liste du propriétaire du dépôt ;
  - la file des nouveaux essais, les états « en attente d'envoi » et le côté serveur de F-82 (le propriétaire) ;
  - l'accueil, la liste des restaurants et ses filtres, les formulaires des adresses et du profil : la feature suivante (R-14,
    R-15, R-17) — dans la page des adresses, FEAT-042 ne change que les émoji ;
  - l'application client Expo (phase 7), les consoles et l'application livreur (plus d'émoji).

## Critères d'acceptation

- **FEAT-042-AC01** — Sur `/commandes/[id]`, l'étape en cours vient en premier, avec une icône dessinée, son titre (le
  titre de la page) et son explication, puis la ligne des 5 étapes ; c'est vrai pour chacun des 13 états, sans un émoji.
- **FEAT-042-AC02** — Du moment où le livreur a la commande jusqu'à la remise, le code de livraison s'affiche juste sous
  l'étape en cours, lisible en entier à 320 px de large.
- **FEAT-042-AC03** — « Un problème avec la commande ? » propose WhatsApp (message avec le code de la commande) et
  « Appeler », dans tous les états ; rien ne s'affiche sans numéro configuré.
- **FEAT-042-AC04** — La carte montre le restaurant et la maison avec des repères dessinés et l'estimation d'arrivée avec
  une icône ; l'étape en cours s'affiche sans attendre la carte.
- **FEAT-042-AC05** — Un client connecté avec une commande en cours voit « Commande en cours · <étape> › » sur toutes les
  pages sauf le suivi (au-dessus des onglets sous 905 px, sous la barre du haut à partir de 905 px) ; la toucher ouvre le
  suivi de cette commande. Avec deux commandes ou plus, « N commandes en cours › » ouvre la liste des commandes.
- **FEAT-042-AC06** — L'étape de la barre change quand la commande avance, sans recharger la page ; la barre disparaît
  quand la commande est livrée, annulée, refusée ou expirée ; un visiteur, ou un client sans commande en cours, ne la
  voit pas.
- **FEAT-042-AC07** — Le réseau coupé (ou une demande à DJAFAT qui échoue faute de réseau) fait apparaître « Vous êtes
  hors connexion. Vérifiez votre réseau. » sous la barre du haut ; au retour, « De nouveau en ligne » 3 s, puis plus
  rien ; les deux sont annoncés aux lecteurs d'écran.
- **FEAT-042-AC08** — Plus aucun émoji servant d'icône dans les pages et les composants du site (`apps/web/src`), et un
  test le vérifie.
- **FEAT-042-AC09** — Aux 7 tailles d'essai (320 à 1920 px), la page de suivi, la barre et le bandeau restent dans
  l'écran ; accessibilité 100 et décalage de mise en page sous 0,1 là où `measure.mjs` mesure ; le parcours dans un
  navigateur (`pnpm test:e2e`) reste vert.

## Dépendances et contraintes

- Routes existantes seulement : la commande (`GET /orders/:id`), la liste des commandes du client
  (`GET /orders/mine`), la carte (`GET /deliveries/tracking/order/:id`), le code de livraison
  (`GET /deliveries/:id/code`), le direct par commande (`order:{id}`, qui ne sert qu'à dire « relis »).
- Aucun événement n'arrive aujourd'hui dans un canal propre au client : la barre lit la liste des commandes, puis suit la
  commande montrée par son canal à elle.
- Les numéros de l'aide sont ceux de la page Contact (`NEXT_PUBLIC_DJAFAT_ORDER_NUMBER`,
  `NEXT_PUBLIC_DJAFAT_CALL_NUMBER`).
- Version : 0.49.0 à l'envoi (une nouvelle fonction).

## Questions ouvertes

Aucune bloquante : les sept réponses du 2026-12-19 tranchent. Hypothèses techniques dans `clarifications.md`.

## Références visuelles

Captures de `main` (0.48.1) sur le banc de test (`pnpm test:e2e --serve`, base d'essai neuve, données de démonstration),
le 19 déc. 2026, avec le client de démonstration. Une commande en espèces chez Chez Fatimé, acceptée par le restaurant,
puis prise par le livreur (en route, code de livraison). En pleine page sur téléphone, la barre des onglets, fixe,
apparaît au milieu de l'image.

| ID             | Source                                | Objet                          | Nature | Écran / route / état                             | Viewport | Annotations                                                                                                          | Critères                                    | Autorité   |
| -------------- | ------------------------------------- | ------------------------------ | ------ | ------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------- |
| FEAT-042-VIS01 | assets/actuel-suivi-acceptee-390.png  | Suivi, acceptée, téléphone     | actuel | `/commandes/[id]`, `confirmed`                   | 390×844  | « Merci pour votre commande ! » en titre ; émoji 👨‍🍳 ; pas d'aide                                                     | FEAT-042-AC01, FEAT-042-AC03                | contextuel |
| FEAT-042-VIS02 | assets/actuel-suivi-acceptee-1366.png | Suivi, acceptée, ordinateur    | actuel | `/commandes/[id]`, `confirmed`                   | 1366×768 | même page dans une colonne de 640 px ; pas de barre « Commande en cours » ailleurs                                   | FEAT-042-AC01, FEAT-042-AC09                | contextuel |
| FEAT-042-VIS03 | assets/actuel-suivi-en-route-390.png  | Suivi, en route, téléphone     | actuel | `/commandes/[id]`, `on_the_way`, code 4 chiffres | 390×844  | code déjà sous l'étape ; émoji 🛵 dans l'étape et sous la carte, 🍽️ et 🏠 sur la carte                               | FEAT-042-AC01, FEAT-042-AC02, FEAT-042-AC04 | contextuel |
| FEAT-042-VIS04 | assets/actuel-suivi-en-route-1366.png | Suivi, en route, ordinateur    | actuel | `/commandes/[id]`, `on_the_way`                  | 1366×768 | « Le livreur arrive dans environ 1 min » avec 🛵 ; « Suivi en direct activé » en petit                               | FEAT-042-AC02, FEAT-042-AC04                | contextuel |
| FEAT-042-VIS05 | assets/actuel-commandes-390.png       | Liste des commandes, téléphone | actuel | `/commandes`, une commande en route              | 390×844  | la commande en cours n'est visible qu'ici : aucune barre sur les autres pages                                        | FEAT-042-AC05, FEAT-042-AC06                | contextuel |
| FEAT-042-VIS06 | assets/actuel-introuvable-390.png     | Page introuvable, téléphone    | actuel | une adresse qui n'existe pas                     | 390×844  | émoji 🍽️ au-dessus du titre                                                                                          | FEAT-042-AC08                               | contextuel |
| FEAT-042-VIS07 | assets/actuel-adresses-390.png        | Page des adresses, téléphone   | actuel | `/adresses`, une adresse                         | 390×844  | sans émoji dans la liste ; ils sont dans le formulaire (📍, 🎙, ✓) et sur une adresse avec indication ou note vocale | FEAT-042-AC08                               | contextuel |

Pas de référence « attendu » : comme pour FEAT-041 (« Build directly »), l'état attendu est défini par les croquis des
questions, les critères et les specs ; les captures de la réalisation (`assets/exec-*.png`) seront montrées à la fin, aux
7 tailles d'essai.
