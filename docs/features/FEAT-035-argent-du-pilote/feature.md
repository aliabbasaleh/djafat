---
id: FEAT-035
title: L'argent du pilote — reçus mobile money dans la Finance, espèces des livreurs dans l'admin et dans l'application
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Ce sont les trois premières tâches P0 du frontend dans `docs/PLAN-DE-SUIVI.md` : F-30 (reçus mobile money),
F-31 (espèces d'un livreur dans l'admin), F-51 (le livreur voit ses espèces).

Message d'origine (2026-12-13) : « Ok start with my first task as critical and so on then on that plan de Suivi you
have to make as done what is done and so on ».

Réponses du 2026-12-13 :
- Périmètre : « F-30 + F-31 + F-51 (Recommended) » — une feature, une pull request.
- Reçus : « A tab inside the Finance page » (plutôt qu'une page à part dans le menu).
- Rapprochement à la main d'un reçu et d'une commande : « Leave it out, ask backend (Recommended) ».
- Numéro où le livreur envoie ses espèces : « Explain, ask backend (Recommended) ».
- « Versement d'un livreur » : « Admins only, ask backend (Recommended) ».
- Espèces dans « Livreurs » : « Column + blocked badge (Recommended) ».
- Application livreur : « Home banner + Gains (Recommended) ».
- Prévenir avant le blocage : « Yes, from 80 % (Recommended) ».
- Confirmation de cette feature : « Yes, build directly (Recommended) » — pas de maquettes.
-->

# FEAT-035 — L'argent du pilote

## Objectif utilisateur

Pendant le pilote, l'argent passe par deux chemins sans API d'opérateur : les transferts mobile money que reçoit le
téléphone marchand de DJAFAT, et les espèces que les livreurs encaissent à la porte. L'équipe finance enregistre ce que
le téléphone marchand a reçu et voit ce qui n'a encore réglé aucune commande ; les admins savent combien d'espèces chaque
livreur a sur lui et enregistrent ce qu'il a renvoyé ; le livreur comprend combien il détient, quand il approche du
plafond, et pourquoi il ne reçoit plus d'offres quand il l'a atteint.

## Comportement attendu

- **Finance, onglet « Reçus mobile money »** : la page Finance a deux onglets, « Soldes » (son contenu d'aujourd'hui,
  inchangé) et « Reçus mobile money ». Ce second onglet liste les transferts reçus qui n'ont encore servi à rien, les plus
  récents d'abord : la date et l'heure de réception, l'opérateur, le montant, le numéro de transaction et le numéro qui a
  envoyé l'argent.
- **« Saisir un reçu »** ouvre un panneau (à droite sur ordinateur, par le bas sur téléphone) : l'opérateur, le numéro
  de transaction, le montant en FCFA, le numéro qui a envoyé (+235), la date et l'heure de réception (maintenant par
  défaut). Les erreurs se disent pendant la saisie. À l'enregistrement, DJAFAT essaie tout de suite de le rapprocher
  d'un paiement en attente : si une seule commande correspond, elle est payée et l'écran le dit ; sinon le reçu reste dans
  la liste.
- **« Versement d'un livreur »** (admins seulement) : sur un reçu, choisir le livreur qui a envoyé ses espèces, parmi
  ceux qui en ont sur eux (nom, numéro, montant détenu), puis confirmer. Le reçu quitte la liste et l'argent détenu par
  le livreur baisse ; s'il repasse sous le plafond, il reçoit de nouveau des offres.
- **Sans rapprochement à la main** : l'onglet explique que DJAFAT rapproche seul un reçu d'une commande quand une seule
  correspond, et que sinon le client retape son numéro de transaction sur la page de sa commande.
- **Livreurs (admin)** : une colonne « Espèces » — détenu / plafond (« 12 000 / 30 000 FCFA »), en orange dès 80 % du
  plafond — et un badge rouge « Bloqué » à côté de l'état quand le livreur ne reçoit plus d'offres. Sur téléphone, la
  même chose dans la carte de chaque livreur.
- **Application livreur, Accueil** : quand il est bloqué, une bande en haut — « Vous ne recevez plus d'offres », ce qu'il
  détient et le plafond, « Envoyez ces espèces à DJAFAT par mobile money ; l'équipe les enregistre », et un lien vers
  Gains. Dès 80 % du plafond sans être bloqué, une ligne plus discrète : « Bientôt au plafond d'espèces : pensez à les
  envoyer à DJAFAT ».
- **Application livreur, Gains** : « Espèces sur vous », avec le montant, le plafond et une barre qui se remplit
  (orange dès 80 %, rouge une fois bloqué), et la même consigne d'envoi.

## Périmètre et exclusions

- Dans le périmètre : `apps/admin` (page Finance et ses deux onglets, page Livreurs), `apps/courier` (Accueil et Gains),
  `packages/sdk` (fonctions pour des routes qui existent déjà : `GET`/`POST /payments/mobile-money/receipts`,
  `POST /payments/mobile-money/receipts/:id/remit`, `GET /deliveries/couriers/:courierId/cash`,
  `GET /couriers/me/cash`), `packages/ui` et `packages/tokens` si un composant ou une icône manque ; dans
  `docs/PLAN-DE-SUIVI.md`, cocher F-30, F-31 et F-51 une fois fusionnées et vérifiées, et ajouter les besoins du serveur
  relevés ici.
- Hors périmètre : le serveur (`apps/api`, `apps/worker`, `packages/core`) ; le rapprochement à la main d'un reçu et
  d'une commande (le serveur demande le numéro interne du paiement, qu'aucun écran de l'équipe ne voit — besoin B-22) ;
  le numéro marchand affiché au livreur (aucune route ne le lui donne — nouveau besoin du serveur) ; « Versement d'un
  livreur » pour la finance (la liste des livreurs lui est fermée — nouveau besoin du serveur) ; les téléphones
  passerelles SMS (F-32) ; un versement d'espèces au bureau (hors FEAT-010).

## Critères d'acceptation

- **FEAT-035-AC01** — La page Finance a deux onglets, « Soldes » (contenu actuel inchangé) et « Reçus mobile money »,
  pour les mêmes personnes qu'aujourd'hui (finance et admins).
- **FEAT-035-AC02** — L'onglet « Reçus mobile money » liste les transferts pas encore utilisés, les plus récents
  d'abord, chacun avec sa date et son heure à N'Djamena, son opérateur en mots, son montant en FCFA, son numéro de
  transaction et le numéro qui a envoyé ; un état vide et un état d'erreur avec « Réessayer ».
- **FEAT-035-AC03** — « Saisir un reçu » enregistre un transfert (opérateur, numéro de transaction, montant, numéro de
  l'expéditeur, date et heure, maintenant par défaut) avec des erreurs dites pendant la saisie ; l'écran dit ensuite si
  une commande a été payée par ce reçu ou s'il reste dans la liste ; un numéro déjà enregistré pour cet opérateur, une
  date à venir ou un opérateur inactif sont refusés avec une phrase en français.
- **FEAT-035-AC04** — Un admin marque un reçu comme « Versement d'un livreur » en choisissant parmi les livreurs qui ont
  des espèces sur eux (nom, numéro, montant détenu) ; après confirmation le reçu quitte la liste et l'écran dit ce que le
  livreur détient encore ; un montant plus grand que ce qu'il détient ou un reçu déjà utilisé sont refusés en français.
  Un compte finance sans rôle admin ne voit pas ce bouton, et une phrase dit qui peut le faire.
- **FEAT-035-AC05** — L'onglet explique, sans rapprochement à la main, comment un reçu règle une commande : seul quand une
  seule commande correspond, sinon par le numéro que le client retape sur la page de sa commande.
- **FEAT-035-AC06** — La page Livreurs montre pour chaque livreur ses espèces, détenu / plafond, en orange dès 80 % du
  plafond, et un badge « Bloqué » quand il ne reçoit plus d'offres ; sur téléphone dans sa carte ; « — » quand le
  montant ne se lit pas.
- **FEAT-035-AC07** — Dans l'application livreur, l'Accueil montre une bande « Vous ne recevez plus d'offres » quand le
  livreur est bloqué (montant détenu, plafond, consigne d'envoi, lien vers Gains), une ligne « Bientôt au plafond » dès
  80 % du plafond, et rien en dessous ni quand le plafond est désactivé (0).
- **FEAT-035-AC08** — Gains montre « Espèces sur vous » : le montant, le plafond, une barre (orange dès 80 %, rouge une
  fois bloqué, lisible aussi en texte par un lecteur d'écran) et la consigne d'envoi ; relu à chaque ouverture de
  l'écran, comme le reste de Gains, et sur l'Accueil à chaque ouverture puis toutes les 60 secondes.
- **FEAT-035-AC09** — Les montants viennent du serveur et s'écrivent en FCFA avec espaces ; aucun émoji ; tous les mots
  en français ; utilisable de 360 px à l'ordinateur ; chaque nouvel appel passe par une fonction du SDK.

## Dépendances et contraintes

- Routes existantes, inchangées : reçus — `GET`, `POST /payments/mobile-money/receipts` et `POST …/:id/remit`, rôles
  `admin`, `super_admin`, `finance`, `support` (FEAT-009, FEAT-010) ; espèces d'un livreur —
  `GET /deliveries/couriers/:courierId/cash` (`admin`, `super_admin`, `finance`, `support`), `GET /couriers/me/cash`
  (`courier`) → `{ held, ceiling, blocked }` ; livreurs — `GET /admin/couriers` et les noms `GET /admin/users/:id`
  (`admin`, `super_admin`, `support` : pas la finance).
- Règles du README : l'argent reste en `bigint` d'unités mineures (chaînes côté SDK, jamais de nombre à virgule) ; seul
  le serveur écrit au grand livre (l'écran n'additionne rien qui serait enregistré) ; le serveur décide de chaque droit,
  l'écran ne fait que cacher ce qui serait refusé.
- Le plafond (`courier_cash_ceiling_minor`, 30 000 FCFA par défaut) et le blocage sont calculés par le serveur ; seul le
  seuil d'alerte de 80 % est calculé par l'écran.
- Les enregistrements de reçus ne demandent pas la double authentification (`RequireAuth` et rôle seulement).

## Questions ouvertes

Aucune bloquante : les huit réponses du 2026-12-13 tranchent le produit. Les hypothèses techniques sont dans
`clarifications.md`.

## Références visuelles

| ID             | Source                            | Objet              | Nature | Écran / route / état                 | Viewport | Annotations                                   | Critères                     | Autorité   |
| -------------- | --------------------------------- | ------------------ | ------ | ------------------------------------ | -------- | --------------------------------------------- | ---------------------------- | ---------- |
| FEAT-035-VIS01 | assets/finance-actuel.png         | Finance            | actuel | apps/admin `/admin/finance`          | 1366×900 | soldes et relevés, aucun reçu                 | FEAT-035-AC01, FEAT-035-AC02 | contextuel |
| FEAT-035-VIS02 | assets/livreurs-actuel.png        | Livreurs           | actuel | apps/admin `/admin/couriers`         | 1366×900 | nom, numéro, état ; pas d'espèces             | FEAT-035-AC06                | contextuel |
| FEAT-035-VIS03 | assets/livreur-accueil-actuel.png | Accueil du livreur | actuel | apps/courier Accueil, livreur bloqué | 390×844  | « En ligne » sans dire pourquoi rien n'arrive | FEAT-035-AC07                | contextuel |
| FEAT-035-VIS04 | assets/livreur-gains-actuel.png   | Gains du livreur   | actuel | apps/courier Gains, espèces détenues | 390×844  | « Espèces à remettre » sans plafond           | FEAT-035-AC08                | contextuel |

Pas de référence « attendu » : à la demande de l'utilisateur (« Yes, build directly », 2026-12-13), l'état attendu est
défini par les critères et les specs ; les captures d'exécution (`assets/exec-*.png`) sont montrées à la fin. Les captures
« actuel » viennent d'une copie de `main` (`0eb7736`) dans un environnement privé : un livreur qui détient 11 000 FCFA
pour un plafond de 8 000 FCFA, bloqué, à qui l'Accueil dit « En ligne — En attente de commandes ».
