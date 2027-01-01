---
id: FEAT-051
title: Finir ce qui manque au frontend avant les essais de l'utilisateur
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir de deux messages de l'utilisateur (en anglais, 2027-01-01). Il reprend la
liste du dernier compte rendu (tâches du plan et constats de l'audit encore ouverts côté frontend) et demande :
- de tout construire, dans l'ordre de la liste, le plus vite possible ;
- « Do not do a deep test on them, just a small test so that we can know they pass » : des essais légers ;
- que ce qui attend le propriétaire du backend reste comme c'est ;
- de pouvoir ensuite essayer lui-même l'application, point par point.
AC11 vient d'une demande du même jour : « yes, add that line under both buttons », après la question sur l'acceptation des conditions.
-->

# FEAT-051 — Finir le frontend avant les essais

## Objectif utilisateur

L'utilisateur va essayer lui-même les portails, point par point. Tout ce qui est déjà connu comme manquant côté frontend, et
que le serveur permet, doit être là avant.

## Comportement attendu

Dans l'ordre demandé :

1. Le livreur voit l'argent à prendre chez le client (F-53).
2. Le panier dit en français ce qui empêche de commander (audit FE-20).
3. Le livreur et le restaurant ont un numéro où joindre DJAFAT (audit FE-22).
4. Le restaurant est prévenu d'une commande annulée et a sa cloche (F-21, audit FE-21).
5. Le client sait que le livreur est parti (F-11).
6. La note vocale se lit dans l'application Android ; la console admin ne montre plus d'anglais (audit FE-23) ; la page Finance
   et les pages introuvables disent la bonne chose.
7. La finance saisit le relevé d'un opérateur (F-35) ; l'équipe a sa cloche (F-45).

## Périmètre et exclusions

Les applications `web`, `restaurant`, `admin`, `courier` (et le message d'erreur du panier de `mobile`), `packages/ui` et
`packages/sdk`. Hors périmètre : tout ce qui attend le serveur (F-38, F-40, F-34, F-47, F-22, F-33, F-84 et les autres
« Attend B-xx »), les essais sur de vrais téléphones (F-01, F-20, F-50), ce qui vient après le pilote (F-56, F-60, F-80).

## Critères d'acceptation

- **FEAT-051-AC01** — Le livreur lit le montant en espèces à prendre avant de donner la commande, ou pourquoi il n'y a rien à
  prendre.
- **FEAT-051-AC02** — L'application livreur et la page Support du restaurant donnent WhatsApp et l'appel vers DJAFAT.
- **FEAT-051-AC03** — Le panier nomme le plat ou le restaurant en cause, en français, et propose quoi faire.
- **FEAT-051-AC04** — Une commande annulée est dite au restaurant, à l'écran et par un son, jusqu'à « Vu » ; la cloche garde les
  nouvelles du jour.
- **FEAT-051-AC05** — Le client lit une fois que le livreur est parti avec sa commande, sur n'importe quelle page du site.
- **FEAT-051-AC06** — Aucune phrase anglaise du serveur n'est affichée à l'équipe.
- **FEAT-051-AC07** — La note vocale du client se joue dans l'application Android, ou l'écran dit quoi faire.
- **FEAT-051-AC08** — Un relevé d'opérateur se saisit dans Finance, une seule fois, avec son écart ; la page dit où se paient les
  livreurs.
- **FEAT-051-AC09** — L'équipe a une cloche, qui dit aussi un paiement à vérifier et ouvre la commande.
- **FEAT-051-AC10** — Une adresse inconnue du site ne parle plus d'un restaurant.
- **FEAT-051-AC11** — Sous « Créer mon compte » et sous « Commander », le site et l'application client disent que continuer vaut
  acceptation des conditions, et donnent les deux textes à lire (F-89).

## Dépendances et contraintes

- Aucun changement du serveur : les routes et les événements existent (B-10 depuis la 0.58.0). Le temps réel seulement, sans
  notification gardée, est l'arbitrage du CTO (B-27, B-30, B-46).
- En production, le numéro d'appel n'est donné qu'au site : B-104, pour le propriétaire.

## Questions ouvertes

Aucune. Les choix de l'agent sont dans `clarifications.md` (hypothèses).

## Références visuelles

| ID             | Source                                                         | Objet                                  | Nature | Écran / route / état  | Viewport | Annotations                           | Critères      | Autorité   |
| -------------- | -------------------------------------------------------------- | -------------------------------------- | ------ | --------------------- | -------- | ------------------------------------- | ------------- | ---------- |
| FEAT-051-VIS01 | ../FEAT-048-resto-fin-du-plan/assets/exec-historique-1366.png  | La console restaurant, sans cloche     | actuel | `/restaurant/history` | 1366×900 | ni cloche ni annonce d'une annulation | FEAT-051-AC04 | contextuel |
| FEAT-051-VIS02 | ../FEAT-049-admin-alertes-livraison/assets/exec-barre-1366.png | La console admin, la barre des alertes | actuel | `/admin`, une alerte  | 1366×900 | la barre, sans cloche                 | FEAT-051-AC09 | contextuel |
