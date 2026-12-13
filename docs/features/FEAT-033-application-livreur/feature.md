---
id: FEAT-033
title: Application livreur — l'offre en plein écran qui sonne, la livraison étape par étape avec sa carte, et les écrans Gains, Courses et Profil refaits
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Phase 5 du plan de refonte UI/UX du 2026-11-29 (« Courier app ») ; les phases 0 à 4 (FEAT-025 à FEAT-032) sont
sur `main` depuis la 0.37.0, le travail du propriétaire du dépôt en 0.38.0.

Message d'origine (2026-12-12) : « Before going to the query app [courier app], can you sync so that I can have all the
latest push done by my friend […] and from that you can also continue with that phase 5. » Puis « then continue
building phase 5 ».

Réponses du 2026-12-12 :
- Écrans : « All screens (Recommended) ».
- Alerte d'une offre : « Ring + vibrate until answered (Recommended) ».
- Trouver le chemin : « A map inside the app ».
- Problème pendant une livraison : « Reason buttons + Autre (Recommended) ».
- Carte : « OpenStreetMap, free (Recommended) ».
- Itinéraire : « Map only » (pas de bouton vers Google Maps ou Waze).
- L'offre : « Full-screen card (Recommended) ».
- Les étapes : « One step at a time (Recommended) ».
- Gains et Courses : « Tiles + explained balance (Recommended) ».
- Accueil en attente : « Today + waiting (Recommended) ».
- Inscription et papiers : « Presentation only (Recommended) ».
- Démarche : « Build directly » — pas de maquettes à confirmer : spécifications et construction tout de suite,
  captures d'exécution montrées à la fin.
-->

# FEAT-033 — Application livreur

## Objectif utilisateur

Le livreur, téléphone en main sur sa moto, ne doit manquer aucune offre, voir d'un coup d'œil où aller et quoi faire à
chaque étape, signaler un problème en deux touchers, et comprendre ce qu'il a gagné et ce qu'il doit remettre.

## Comportement attendu

- **Accueil** : un grand interrupteur « En ligne » / « Hors ligne » ; en ligne, « En attente de commandes » et deux
  tuiles du jour (courses et gains) ; une livraison en cours passe toujours en premier avec « Reprendre la course ».
- **Une offre** prend tout l'écran : le restaurant et le quartier du client, les distances quand les positions sont
  connues, le gain, un compte à rebours en anneau, « Accepter » et « Refuser » ; « Nouveau client » le dit. Elle sonne et
  fait vibrer le téléphone toutes les quelques secondes jusqu'à la réponse ou la fin du temps — tant que l'application est
  ouverte.
- **La livraison** se fait une étape à la fois — aller au restaurant, récupérer la commande, aller chez le client,
  remettre avec le code — avec « Étape N sur 4 », une carte OpenStreetMap (le restaurant, le client, le livreur), le nom,
  l'adresse, l'indication pour le portail et la note vocale de l'arrêt en cours, un bouton pour appeler, et une seule
  grande action. Le code se tape dans quatre cases.
- **Un problème** se signale par une raison à toucher — client injoignable, adresse introuvable, autre (avec un
  texte) — puis une confirmation. Avant la récupération le serveur ne prend aucun échec : l'écran le dit et propose
  d'appeler le restaurant (FEAT-033-Q28).
- **Gains** : « Aujourd'hui » et « Cette semaine » (montant et nombre de courses), le solde expliqué (« À recevoir »,
  « Espèces à remettre »), « Retirer maintenant » vers Airtel Money, les versements. **Courses** : par jour, avec le total
  de chaque jour.
- **Profil, inscription, papiers** : même contenu, présentés avec des icônes dessinées ; plus aucun émoji ne sert
  d'icône dans l'application (le salut « 👋 » reste, règle de FEAT-025).

## Périmètre et exclusions

- Dans le périmètre : `apps/courier` (tous ses écrans, sa version web), les paquets partagés pour l'affichage
  (`packages/tokens` pour les icônes), et ce qu'il faut ajouter à l'application : un paquet audio d'Expo et la
  permission de vibrer.
- Hors périmètre : le serveur (`apps/api`, `apps/worker`, `packages/core`), les migrations ; les notifications quand
  l'application est fermée (elles demandent le serveur) ; un itinéraire guidé ; le montant en espèces à encaisser (le
  serveur ne l'envoie pas encore — liste du propriétaire).

## Critères d'acceptation

- **FEAT-033-AC01** — Accueil : l'interrupteur « En ligne » / « Hors ligne » change l'état ; en ligne sans course,
  « En attente de commandes » et les tuiles du jour ; une livraison en cours passe en premier avec « Reprendre la
  course ».
- **FEAT-033-AC02** — Une offre occupe tout l'écran avec le restaurant, le quartier du client, le gain, les distances
  connues, le temps qui reste en anneau et en chiffres, « Accepter » et « Refuser » ; « Nouveau client » quand c'est le
  cas.
- **FEAT-033-AC03** — Tant qu'une offre attend et que l'application est ouverte, le téléphone sonne et vibre toutes les
  4 s ; plus rien après la réponse ou la fin du temps.
- **FEAT-033-AC04** — La livraison montre une étape à la fois, « Étape N sur 4 », la carte avec les points connus, et
  l'action de l'étape ; l'arrêt en cours se voit avec son nom, son adresse, son téléphone (appel), l'indication pour le
  portail et la note vocale.
- **FEAT-033-AC05** — À la dernière étape, le code se tape dans quatre cases ; un code faux le dit, sans quitter l'étape.
- **FEAT-033-AC06** — « Signaler un problème » : une raison est obligatoire (« Autre » demande un texte), puis une
  confirmation, avant que la livraison soit déclarée en échec ; avant la récupération, l'écran dit que l'échec n'est
  pas encore possible et propose d'appeler le restaurant.
- **FEAT-033-AC07** — Gains : « Aujourd'hui », « Cette semaine », le solde expliqué, « Retirer maintenant » et les
  versements ; Courses : par jour avec le nombre et le total du jour.
- **FEAT-033-AC08** — Profil, étapes d'inscription et papiers : même contenu, présenté avec des icônes dessinées.
- **FEAT-033-AC09** — Aucun émoji ne sert d'icône dans l'application ; aucune page de la version web plus large que
  l'écran de 320 à 768 px ; chaque bouton et champ a un nom lu par un lecteur d'écran ; cibles de 44 px au moins.
- **FEAT-033-AC10** — Interfaces seulement : aucun fichier du serveur, aucune migration.

## Dépendances et contraintes

- Règles du README : l'argent reste en unités mineures (`bigint`, chaînes) — un total du jour s'additionne en `BigInt`,
  jamais en nombre à virgule ; idempotence des actions de livraison (`newIdempotencyKey`, déjà en place).
- Routes existantes seulement : `GET /couriers/me`, `/offers`, `/deliveries`, `/earnings`, les versements,
  `POST /deliveries/:id/accept|reject|pickup|deliver|fail`, la note vocale.
- Expo SDK 53 : `expo-audio` ~0.4.9 (version d'Expo). Android : la permission `VIBRATE`. La carte : les tuiles
  posées par l'application elle-même, sans paquet de carte (FEAT-033-Q16).
- La carte OpenStreetMap : tuiles d'`tile.openstreetmap.org` avec l'attribution « © OpenStreetMap », comme la page
  « Emplacement » de la console restaurant.

## Questions ouvertes

- Le montant en espèces à encaisser chez le client n'est pas dans la course (`DeliveryContext`) : à demander au
  propriétaire ; rien ne s'affiche en attendant.
- L'arrivée au restaurant et chez le client n'a pas d'état sur le serveur : les étapes 1 et 3 passent à la suivante par
  « Je suis au restaurant » / « Je suis arrivé », gardé sur le téléphone.

## Références visuelles

| ID             | Source                                 | Objet                         | Nature | Écran / route / état               | Viewport | Annotations                                  | Critères      | Autorité   |
| -------------- | -------------------------------------- | ----------------------------- | ------ | ---------------------------------- | -------- | -------------------------------------------- | ------------- | ---------- |
| FEAT-033-VIS01 | assets/accueil-actuel-hors-ligne.png   | Accueil hors ligne            | actuel | `/home`, hors ligne                | 390×844  | salutation avec émoji, un bouton             | FEAT-033-AC01 | contextuel |
| FEAT-033-VIS02 | assets/accueil-actuel-en-ligne.png     | Accueil en ligne              | actuel | `/home`, en ligne, sans course     | 390×844  | « En attente d'une course… », rien d'autre   | FEAT-033-AC01 | contextuel |
| FEAT-033-VIS03 | assets/offre-actuel.png                | Une offre                     | actuel | `/home`, une offre                 | 390×844  | carte, compte à rebours en badge, aucun son  | FEAT-033-AC02 | contextuel |
| FEAT-033-VIS04 | assets/livraison-actuel-restaurant.png | Livraison, vers le restaurant | actuel | `/delivery`, avant la récupération | 390×844  | pas de carte, téléphone en texte             | FEAT-033-AC04 | contextuel |
| FEAT-033-VIS05 | assets/livraison-actuel-client.png     | Livraison, vers le client     | actuel | `/delivery`, après la récupération | 390×844  | code en champ texte, problème en texte libre | FEAT-033-AC05 | contextuel |
| FEAT-033-VIS06 | assets/gains-actuel.png                | Gains                         | actuel | `/earnings`                        | 390×844  | « – 30 000 FCFA » sans explication           | FEAT-033-AC07 | contextuel |
| FEAT-033-VIS07 | assets/courses-actuel.png              | Courses                       | actuel | `/trips`                           | 390×844  | par jour, sans total                         | FEAT-033-AC07 | contextuel |
| FEAT-033-VIS08 | assets/profil-actuel.png               | Profil                        | actuel | `/profile`                         | 390×844  | —                                            | FEAT-033-AC08 | contextuel |

Pas de référence « attendu » : à la demande de l'utilisateur (« Build directly »), l'état attendu est défini par les
critères et les specs ; les captures d'exécution (`assets/exec-*.png`) sont montrées à la fin.
