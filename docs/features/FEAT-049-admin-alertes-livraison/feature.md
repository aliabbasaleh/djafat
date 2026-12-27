---
id: FEAT-049
title: La console admin prévient l'équipe — une commande sans livreur depuis 5 minutes, une livraison échouée
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâche du plan de suivi : la partie de F-45 que le plan met à part (« aucun livreur trouvé » et « livraison
échouée »), pas la cloche. Rien côté serveur : ni `apps/api`, ni `apps/worker`.

Messages du 2026-12-27 : « No, do not focus on the expo for the moment. […] Just the front end, the one for the web that
we have been using. Is there any missing or left some activities that I supposed to cover? », puis, à « Do you want me to
build the delivery alerts in the admin console? » : « Yes go on ».

Réponses du 2026-12-27 (un tour de quatre questions) :
- L'alerte « sans livreur » : « After 5 minutes (Recommended) » — la console la trouve elle-même, en regardant chaque
  minute les commandes « Prête » sans livreur, car le serveur n'envoie presque jamais son événement.
- La place : « Bar at the top of every page (Recommended) ».
- Le son : « Yes, with a mute button (Recommended) ».
- La fin d'une « livraison échouée » : « When someone clicks « Vu » (Recommended) » — elle reste même après un
  rechargement ; chacun vide sa propre liste. Une alerte « sans livreur » part d'elle-même.
-->

# FEAT-049 — Les alertes de la livraison dans la console admin

## Objectif utilisateur

Une commande que personne ne vient chercher, ou une livraison qui échoue, ne se voit nulle part aujourd'hui dans la
console : l'équipe l'apprend quand le client appelle. Les administrateurs et le support doivent le voir, et l'entendre,
sur n'importe quelle page, assez tôt pour appeler un livreur, le restaurant ou le client.

## Comportement attendu

- Une commande « Prête » depuis 5 minutes sans livreur qui l'ait acceptée lève une alerte. Elle part d'elle-même quand un
  livreur accepte ou que la commande est annulée.
- Une livraison déclarée échouée lève une alerte aussitôt. Elle reste, même après un rechargement de la page, jusqu'à ce
  que la personne touche « Vu » ; chacun a sa liste.
- Tant qu'il y a une alerte, une barre en haut de chaque page de la console le dit : combien, et la plus récente. « Voir »
  ouvre la liste ; de là, « Voir la commande » ouvre le panneau de la commande, celui de « Commandes ».
- Un son court à chaque nouvelle alerte. « Son activé » et « Son coupé », dans la barre et dans la liste, le règlent sur
  cet ordinateur.
- La finance ne voit pas ces alertes : le serveur ne lui ouvre ni les commandes ni ces événements.

## Périmètre et exclusions

La console admin (`apps/admin`) et un appel de lecture dans `packages/sdk`. Hors périmètre :

- La cloche et des notifications gardées par le serveur (le reste de F-45) ; les autres événements (paiement à vérifier).
- Relancer la recherche ou désigner un livreur (F-37), résoudre une livraison échouée après la récupération (F-84).
- Corriger le worker pour qu'il envoie « aucun livreur trouvé » : une tâche nouvelle du propriétaire (B-99).
- L'application livreur et l'application client.

## Critères d'acceptation

- **FEAT-049-AC01** — Une commande « Prête » depuis 5 minutes sans livreur lève une alerte ; elle part d'elle-même quand
  un livreur accepte ou que la commande est annulée.
- **FEAT-049-AC02** — Une livraison déclarée échouée lève une alerte aussitôt, qui reste jusqu'à « Vu », même après un
  rechargement.
- **FEAT-049-AC03** — La barre est en haut de chaque page de la console, dit combien et la plus récente, et ouvre la
  liste ; une alerte ouvre sa commande.
- **FEAT-049-AC04** — Un son par nouvelle alerte, que chacun peut couper et remettre sur son ordinateur.
- **FEAT-049-AC05** — Les administrateurs et le support seulement ; la finance n'a ni barre, ni son, ni demande au serveur
  pour cela.
- **FEAT-049-AC06** — Rien ne sort de l'écran aux sept tailles, de 320 à 1920 px, la barre et la liste comprises.
- **FEAT-049-AC07** — Le plan de suivi dit ce qui est fait de F-45, ce qui manque côté serveur, et la version est 0.56.0.

## Dépendances et contraintes

- Une commande reste « Prête » jusqu'à ce qu'un livreur accepte la course (`delivery.accepted`) ; une course seulement
  proposée ne change pas la commande.
- Une livraison ne peut être déclarée échouée qu'après la récupération, et sa commande reste alors « En route » (B-88) :
  l'alerte est le seul signe.
- Le serveur n'écrit `delivery.searching_no_courier` que depuis l'API, à la première recherche et après un refus ; les
  recherches suivantes sont celles du worker, qui ne l'écrit jamais (`WRK-03`, `docs_2/FINDINGS.md`). D'où la règle des
  5 minutes, tenue par la console.
- `delivery.failed` arrive en temps réel, sans rattrapage : une livraison échouée pendant qu'aucune page de la console
  n'est ouverte ne lève pas d'alerte (aucune route ne liste les livraisons).

## Questions ouvertes

Aucune. Les choix techniques de l'agent sont dans `clarifications.md` (hypothèses).

## Références visuelles

Captures de l'état actuel (`main` 0.55.2, `99a5b11`) prises sur le banc d'essai le 2026-12-27, une commande « Prête » sans
livreur dans la base : rien ne le dit. Pas de maquette de l'état attendu : l'utilisateur a choisi la place sur un croquis
(une barre en haut de chaque page), le reste est défini par les critères et les specs.

| ID             | Source                         | Objet                                    | Nature | Écran / route / état                         | Viewport | Annotations                                                       | Critères                     | Autorité   |
| -------------- | ------------------------------ | ---------------------------------------- | ------ | -------------------------------------------- | -------- | ----------------------------------------------------------------- | ---------------------------- | ---------- |
| FEAT-049-VIS01 | assets/actuel-accueil-1366.png | L'accueil, une commande sans livreur     | actuel | `/admin`, un administrateur de démonstration | 1366×900 | rien ne signale la commande ; la barre viendra au-dessus du titre | FEAT-049-AC01, FEAT-049-AC03 | contextuel |
| FEAT-049-VIS02 | assets/actuel-accueil-390.png  | L'accueil sur un téléphone, le même état | actuel | `/admin`, un administrateur de démonstration | 390×844  | rien ne signale la commande ; la barre viendra sous l'en-tête     | FEAT-049-AC01, FEAT-049-AC06 | contextuel |
