---
id: FEAT-050
title: Le panneau d'une commande dit où elle va, comment elle est payée et ce qui lui est arrivé
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâche du plan de suivi : F-40. Rien côté serveur : le contrat est celui du propriétaire, `docs/40` (PR #89).

Le 2026-12-27, l'utilisateur transmet le message du propriétaire (le contrat est écrit, les écrans peuvent se brancher
dessus avec des données simulées), puis renvoie la question « Do you want me to start building the order panel with the
address and history now, on a new branch? », comprise comme un oui, et répond au tour de questions.

Réponses du 2026-12-27 (un tour de trois questions) :
- L'historique : « Folded, with the last step (Recommended) ».
- L'adresse : « Read, call and copy (Recommended) » — quartier, rue, repère, consignes ; le téléphone se touche ; un bouton
  « Copier l'adresse ».
- Le paiement : « Yes, read only (Recommended) » — payé ou non, comment, combien, les remboursements ; pas de bouton.
-->

# FEAT-050 — Le panneau d'une commande : adresse, paiement, historique

## Objectif utilisateur

Quand un client appelle, le support ouvre la commande et ne peut dire ni où elle doit aller, ni si elle est payée, ni ce
qui s'est passé depuis. Il doit le lire dans le panneau de la commande, et pouvoir appeler le destinataire ou envoyer
l'adresse à un livreur.

## Comportement attendu

- « Livraison » : l'adresse en lignes, le numéro du destinataire à toucher pour appeler, « Copier l'adresse ».
- « Paiement » : comment, combien, l'état en mots, les remboursements. À lire seulement.
- « Dernière étape » : la dernière étape et son heure ; « Voir l'historique » montre toutes les étapes, qui les a faites et
  pourquoi.
- Tant que le serveur n'a pas les deux routes du contrat, le panneau reste exactement celui d'aujourd'hui ; les trois
  parties paraissent d'elles-mêmes le jour où il les a.

## Périmètre et exclusions

La console admin (`apps/admin`) et deux appels de lecture dans `packages/sdk`. Hors périmètre :

- Rembourser depuis le panneau (F-34) : le bouton attend les réponses du propriétaire.
- Le livreur dans le panneau (F-38, B-20), chercher une commande (F-39, B-21), trier (R-22, B-98).
- Le transfert déclaré à la porte (`doorTransferClaim`) : pour le rapprochement des reçus (F-47).
- Les deux routes elles-mêmes (B-22) : le propriétaire.

## Critères d'acceptation

- **FEAT-050-AC01** — L'adresse se lit dans le panneau, le numéro s'appelle d'un toucher, l'adresse entière se copie.
- **FEAT-050-AC02** — Le paiement se lit : comment, combien, son état, les remboursements ; aucun bouton. Le support n'a pas
  la référence de l'opérateur.
- **FEAT-050-AC03** — La dernière étape est affichée ; l'historique entier s'ouvre et se referme ; aucun code du serveur ne
  paraît.
- **FEAT-050-AC04** — Avec un serveur sans les deux routes, le panneau est celui d'avant, sans message d'erreur ; une panne
  du paiement n'empêche pas de lire la commande.
- **FEAT-050-AC05** — Rien ne sort du panneau aux sept tailles, de 320 à 1920 px, avec les textes les plus longs.
- **FEAT-050-AC06** — Le plan dit que l'écran de F-40 est écrit et attend B-22, sans cocher la case, et la version est 0.57.0.

## Dépendances et contraintes

- Le contrat : `docs/40-contrats-console-equipe.md` §1, sur la branche `docs/admin-contracts-b21-b22-b98` (PR #89, pas
  fusionnée). S'il change, les types du SDK changent avec lui.
- `GET /orders/:id` (celui du client et de l'équipe) ne gagne rien : l'ancienne lecture reste le secours.

## Questions ouvertes

Aucune. Les choix techniques de l'agent sont dans `clarifications.md` (hypothèses).

## Références visuelles

Captures de l'état actuel (`main` 0.56.4, `288f2fa`) prises sur le banc d'essai le 2026-12-27. Pas de maquette de l'état
attendu : l'utilisateur a choisi sur des croquis, le reste est défini par les critères et les specs.

| ID             | Source                         | Objet                                    | Nature | Écran / route / état                       | Viewport | Annotations                                                 | Critères                                    | Autorité   |
| -------------- | ------------------------------ | ---------------------------------------- | ------ | ------------------------------------------ | -------- | ----------------------------------------------------------- | ------------------------------------------- | ---------- |
| FEAT-050-VIS01 | assets/actuel-panneau-1366.png | Le panneau d'une commande, un ordinateur | actuel | `/admin/orders`, une commande « Acceptée » | 1366×900 | ni adresse, ni paiement, ni historique ; deux heures en bas | FEAT-050-AC01, FEAT-050-AC02, FEAT-050-AC03 | contextuel |
| FEAT-050-VIS02 | assets/actuel-panneau-390.png  | Le panneau d'une commande, un téléphone  | actuel | `/admin/orders`, une commande « Acceptée » | 390×844  | le même contenu, depuis le bas de l'écran                   | FEAT-050-AC04, FEAT-050-AC05                | contextuel |
