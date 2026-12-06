---
id: FEAT-028
title: Commande en une page — le panier devient la page de commande, le paiement choisi avant « Commander »
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en
anglais, dictés) et de ses réponses aux questions à choix. Phase 2 du plan de
refonte UI/UX du 2026-11-29 ; la phase 1 (FEAT-026, FEAT-027) est sur `main`
depuis la 0.33.0.

Messages d'origine :
- 2026-11-29 (le plan), décision D2 : le paiement choisi sur la page de
  commande, avant « Commander » — « oui ».
- 2026-12-04 : « just focus on frendends no need any backends because he is on
  backends and me only frontends » (« he » : le propriétaire du dépôt).
- 2026-12-06 : « phase 2, the ordering journey (choosing the payment before
  « Commander », a one-page checkout). »

Réponses du 2026-12-06 (toutes les options recommandées) :
- Page : « /panier is the checkout ».
- Mobile money : « Same page, right away ».
- Espèces refusées : « Offer mobile money, same page » (la vérification avant
  « Commander » va sur la liste du propriétaire).
- Adresse : « Default address + « Changer » ».
- Ordinateur : « Two columns, summary on the right ».
- Téléphone : « Bar fixed above the tabs ».
- Mémoire : « Yes, preselect the last one ».
- Délai passé : « « Recommander » puts them back ».
- Opérateurs (contrainte trouvée en lisant le code : avant qu'une commande
  existe, l'API ne dit pas quels opérateurs sont proposés) : « Cash or mobile
  money first ».

Confirmation (2026-12-06) : « build it », après les maquettes FEAT-028-VIS03 à VIS05
et les quatre propositions annoncées (voir « Questions ouvertes »), qui valent
donc décision faute d'objection. Les documents sont sur `main` depuis la 0.33.1
(PR 46).
-->

# FEAT-028 — Commande en une page

## Objectif utilisateur

Un client choisit où livrer et comment payer sur la page de son panier, voit le total, puis commande en
une fois ; s'il paie par mobile money, il paie tout de suite, sur la même page.

Aujourd'hui (0.33.0, constats mesurés le 2026-12-06 sur la construction de production, environnement
privé avec Airtel Money et Tigo Cash actifs) :

- `/panier` montre les plats, le total et toutes les adresses à cocher, puis « Commander » ; pour un client
  connecté, il ne nomme pas le restaurant.
- « Commander » crée la commande, « à payer », et ouvre sa page. Celle-ci dit « Merci pour votre
  commande ! » avant tout paiement, puis « Choisissez comment payer » : la commande ne part au restaurant
  qu'une fois le paiement choisi.
- Le mobile money y est : les instructions (« Envoyez 5 000 FCFA au +235 60 00 00 10 (DJAFAT) avec Airtel
  Money, puis indiquez le numéro de transaction reçu par SMS »), le numéro de transaction, le numéro qui a
  payé, « J'ai payé ». Rien ne dit qu'une commande non payée expire après 15 minutes.
- Les moyens de paiement portent des émojis (💵, 📱) ; le reste du site a des icônes dessinées (FEAT-025).
- Les espèces ne sont pas proposées à tous les clients ni pour tous les montants (FEAT-015) : l'API ne le
  dit que pour une commande qui existe déjà.

## Comportement attendu

### La page du panier, pour un client connecté

1. **`/panier` est la page de commande.** De haut en bas :
   - le restaurant ;
   - les plats, avec leur quantité, « Retirer » et « Vider le panier », comme aujourd'hui ;
   - **« Livrer à »** : l'adresse par défaut (« Maison · Moursal ») et son repère (« Près du marché ») ;
     « Changer » ouvre le même panneau que « Livrer à » dans la barre du haut ;
   - **« Paiement »** : « Espèces à la livraison » ou « Mobile money » (« Airtel Money, Tigo Cash — vous
     payez tout de suite, au numéro DJAFAT ») ;
   - **« Récapitulatif »** : sous-total, frais de livraison, total ;
   - **« Commander »**.
2. **Sur téléphone**, le total et « Commander » sont dans une barre fixe au-dessus des onglets ; la page
   défile au-dessus. **Sur ordinateur**, deux colonnes : les plats, « Livrer à » et « Paiement » à gauche ;
   à droite, le récapitulatif et « Commander », qui restent en vue pendant le défilement.
3. **Le moyen de paiement choisi la dernière fois** est déjà coché. La première fois : les espèces, si elles
   sont proposées.

### Après « Commander »

4. **Espèces.** La commande est créée et payée en espèces ; elle part au restaurant ; sa page s'ouvre
   (« Merci pour votre commande ! »).
5. **Mobile money.** La commande est créée ; la même page devient « Payez votre commande » :
   - le temps qui reste pour payer, d'après les 15 minutes de la commande (« Il reste 14:52 pour payer ») ;
   - le choix de l'opérateur, parmi ceux que l'API propose pour cette commande (« Airtel Money »,
     « Tigo Cash ») ;
   - les instructions, le numéro de transaction, le numéro qui a payé (celui du compte, modifiable) ;
   - « J'ai payé ». Payée : la page de la commande s'ouvre. Pas encore reçue par DJAFAT : la page dit que la
     vérification est en cours et que la commande partira dès réception.
6. **Espèces refusées.** Si les espèces ne sont pas permises pour ce client et ce montant, la même page dit
   « Le paiement à la livraison n'est pas possible pour cette commande » et propose le mobile money ; la
   commande attend, dans ses 15 minutes.
7. **Délai passé.** Si les 15 minutes passent sans paiement, la page dit « Le délai de paiement est passé » ;
   « Recommander » remet les mêmes plats dans le panier (comme dans « Mes commandes ») ; « Voir les
   restaurants ».

### Ailleurs

8. **Une commande « à payer » laissée en route** garde son paiement sur sa page, comme aujourd'hui, avec
   des icônes dessinées à la place des émojis.
9. **Le panier d'un visiteur** ne change pas (FEAT-027) : le paiement se choisit sur `/panier` une fois
   connecté.

## Périmètre et exclusions

- **Dans le périmètre** : `/panier` comme page de commande pour un client connecté (restaurant, plats,
  « Livrer à », « Paiement », récapitulatif, « Commander ») ; la barre fixe du téléphone et les deux
  colonnes de l'ordinateur ; le moyen mémorisé ; l'étape du mobile money sur la même page, avec le temps qui
  reste ; les espèces refusées et le délai passé ; les icônes dessinées des moyens de paiement, ici et sur la
  page d'une commande.
- **Hors périmètre** :
  - tout changement du backend : les besoins sont dans la liste ci-dessous, pour le propriétaire du dépôt ;
  - le paiement à la porte (`DoorPayment`), la carte bancaire, les pourboires, l'heure de livraison choisie ;
  - une note pour le livreur ;
  - le suivi de la commande après le paiement (une phase plus tard) ;
  - le panier d'un visiteur (FEAT-027, inchangé).

## Critères d'acceptation

- **FEAT-028-AC01** — `/panier` d'un client connecté montre le restaurant, les plats, « Livrer à » (adresse
  par défaut, repère, « Changer »), « Paiement » (« Espèces à la livraison », « Mobile money »), le
  récapitulatif et « Commander » ; plus de liste d'adresses à cocher.
- **FEAT-028-AC02** — Sous 905 px, le total et « Commander » sont dans une barre fixe au-dessus des onglets,
  et la fin de la page reste visible au-dessus ; dès 905 px, deux colonnes, le récapitulatif à droite
  restant en vue.
- **FEAT-028-AC03** — Le moyen choisi la dernière fois est coché ; la première fois, les espèces si elles
  sont proposées.
- **FEAT-028-AC04** — Espèces : « Commander » crée la commande, la paie en espèces, et ouvre sa page ; elle
  part au restaurant.
- **FEAT-028-AC05** — Mobile money : « Commander » crée la commande ; la même page montre le temps qui reste,
  le choix de l'opérateur, les instructions, le numéro de transaction et le numéro qui a payé ; « J'ai
  payé » fait vérifier le transfert ; payée, la page de la commande s'ouvre ; en attente, la page le dit.
- **FEAT-028-AC06** — Espèces refusées : la même page le dit et propose le mobile money ; la commande attend.
- **FEAT-028-AC07** — Délai passé : « Le délai de paiement est passé », « Recommander » remet les mêmes plats
  au panier, « Voir les restaurants ».
- **FEAT-028-AC08** — Une commande « à payer » garde son paiement sur sa page, avec des icônes dessinées.
- **FEAT-028-AC09** — Aucune page plus large que la fenêtre aux 7 tailles d'essai ; tout se choisit et se
  valide au clavier ; chaque choix a un nom lu par un lecteur d'écran.
- **FEAT-028-AC10** — Interfaces seulement : aucun fichier de `apps/api`, `apps/worker` ni `packages/core`,
  aucune migration.

## Dépendances et contraintes

- **Interfaces seulement** depuis le 2026-12-04 : routes existantes (`POST /orders` avec sa clé
  d'idempotence, `GET /payments/methods-for-order/:orderId`, `POST /payments` avec sa clé,
  `POST /payments/:id/mobile-money/claim`, `GET /orders/:id` et son `expiresAt`, `POST /carts/quote`,
  les adresses).
- **Règles du paiement inchangées** (README, « Règles non négociables ») : les montants viennent du serveur
  (devis, commande), en unités mineures ; idempotence des créations ; espèces selon la confiance du client
  (FEAT-015) ; transferts vérifiés contre ce que DJAFAT a reçu, jamais une capture (FEAT-009).
- **Ce que l'API ne fait pas encore** (liste pour le propriétaire, aucun n'empêche cette feature) :
  1. la liste des moyens de paiement d'un restaurant avant la commande (`GET /config/payment-methods`
     demande la ville, que les données publiques d'un restaurant ne donnent pas) — pour nommer les opérateurs
     avant « Commander » ;
  2. savoir avant la commande si les espèces sont permises pour ce client et ce montant (FEAT-015) ;
  3. la commande et son paiement en une seule demande, pour qu'un paiement refusé ne laisse pas une commande
     « à payer » ;
  4. une note pour le livreur sur la commande.
- **Environnement d'essai** : la base de démonstration n'active que les espèces et le moyen de test ; pour
  essayer le mobile money, il faut des numéros marchands (`MOBILE_MONEY_WALLETS`) et les fournisseurs
  Airtel Money et Tigo Cash actifs.

## Questions ouvertes

Aucune. Les quatre propositions faites avec les maquettes valent décision, faute d'objection à la
confirmation (2026-12-06) :

- Pendant l'étape du mobile money, « Choisir un autre moyen de paiement » montre les moyens de cette
  commande, espèces comprises si elles sont permises.
- Si l'API ne propose aucun mobile money pour la commande, la page le dit et propose les espèces si elles
  sont permises (l'inverse des espèces refusées).
- Le panneau « Pas de connexion Internet ? » (commande par WhatsApp ou SMS, FEAT-017) reprend le moyen de
  paiement choisi au-dessus.
- Un transfert reçu après le délai suit les règles d'aujourd'hui (FEAT-009), inchangées.

## Références visuelles

| ID             | Source                                  | Objet                                                   | Nature  | Écran / route / état                                                     | Viewport              | Annotations                                                                                     | Critères             | Autorité    |
| -------------- | --------------------------------------- | ------------------------------------------------------- | ------- | ------------------------------------------------------------------------ | --------------------- | ----------------------------------------------------------------------------------------------- | -------------------- | ----------- |
| FEAT-028-VIS01 | assets/commande-actuel-telephone.png    | capture du 2026-12-06 (0.33.0)                          | actuel  | `/panier` ; après « Commander » ; mobile money                           | 390×844 (mobile)      | « Merci pour votre commande ! » avant tout paiement ; émojis ; pas de temps qui reste           | FEAT-028-AC01, AC05  | contextuel  |
| FEAT-028-VIS02 | assets/commande-actuel-ordinateur.png   | capture du 2026-12-06 (0.33.0)                          | actuel  | `/panier`                                                                | 1366×768 (ordinateur) | une colonne ; toutes les adresses à cocher ; restaurant non nommé                               | FEAT-028-AC01, AC02  | contextuel  |
| FEAT-028-VIS03 | assets/commande-attendu-telephone-1.png | maquette dessinée sur les vrais écrans, données réelles | attendu | `/panier` (haut, puis paiement) ; mobile money juste après « Commander » | 390×844 (mobile)      | cliente de l'environnement privé (2 plats, 5 000 FCFA avec la livraison, une adresse à Moursal) | FEAT-028-AC01 à AC05 | faisant-foi |
| FEAT-028-VIS04 | assets/commande-attendu-telephone-2.png | maquette dessinée sur les vrais écrans, données réelles | attendu | espèces refusées ; délai passé                                           | 390×844 (mobile)      | le panier de la barre est vide après « Commander »                                              | FEAT-028-AC06, AC07  | faisant-foi |
| FEAT-028-VIS05 | assets/commande-attendu-ordinateur.png  | maquette dessinée sur les vrais écrans, données réelles | attendu | `/panier`, mobile money choisi                                           | 1366×768 (ordinateur) | deux colonnes ; récapitulatif à droite                                                          | FEAT-028-AC01, AC02  | faisant-foi |
