---
id: FEAT-036
title: Téléphones SMS — les téléphones marchands qui transmettent les SMS des opérateurs, et les SMS mis de côté
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâche F-32 (P1) de `docs/PLAN-DE-SUIVI.md`.

Message d'origine (2026-12-13) : « start F-32 ».

Réponses du 2026-12-13 :
- Place : « 3rd tab of Finance (Recommended) ».
- Téléphone silencieux : « Badge + line on Accueil (Recommended) ».
- Secret : « Show once, confirm before closing (Recommended) ».
- SMS mis de côté : « List + « Saisir un reçu » (Recommended) ».
- Confirmation : « Yes, build directly (Recommended) » — pas de maquettes.
-->

# FEAT-036 — Téléphones SMS

## Objectif utilisateur

Pendant le pilote, un téléphone marchand de DJAFAT transmet au serveur chaque SMS d'Airtel Money ou de Tigo Cash ; le
serveur en tire le transfert et paie la commande tout seul (FEAT-016). L'équipe finance et les admins enregistrent ces
téléphones, voient tout de suite quand l'un d'eux ne donne plus de nouvelles (les transferts ne se rapprochent alors plus
seuls), et traitent les SMS que le serveur a mis de côté au lieu de deviner.

## Comportement attendu

- **Finance, troisième onglet « Téléphones SMS »**, à côté de « Soldes » et « Reçus mobile money » : deux parties.
- **Téléphones** : chaque téléphone avec son nom, son opérateur, son dernier signe de vie (« il y a 2 min », « jamais ») et
  un badge — « Actif », « Silencieux » (rien reçu depuis 5 minutes, règle du serveur), « Désactivé ».
- **« Ajouter un téléphone »** : l'opérateur et un nom. Le serveur donne alors, une seule fois, l'identifiant et le secret
  du téléphone ; un panneau les montre avec l'adresse où envoyer les SMS et la façon de les signer, chacun avec
  « Copier », et « Notez-le maintenant : il ne sera plus affiché ». Le panneau ne se ferme qu'une fois « J'ai noté le
  secret » coché.
- **SMS mis de côté** : les SMS que le serveur n'a pas utilisés, les plus récents d'abord — l'heure, le téléphone, la
  raison en mots (« Expéditeur inconnu », « Message non compris », « Solde incohérent »), l'expéditeur et le texte entier.
  « Saisir un reçu » ouvre le formulaire de l'onglet « Reçus mobile money » avec l'opérateur et l'heure déjà remplis ;
  l'équipe recopie le numéro de transaction, le montant et le payeur depuis le texte (rien n'est deviné).
- **Accueil** : quand un téléphone actif est silencieux, une ligne « 1 téléphone SMS silencieux » avec « Voir », qui
  ouvre l'onglet, comme la ligne des événements bloqués ; pour la finance et les admins.

## Périmètre et exclusions

- Dans le périmètre : `apps/admin` (page Finance, Accueil), `packages/sdk` (fonctions pour les routes existantes
  `POST` et `GET /admin/sms-gateways`, `GET /admin/sms-gateways/review`), le formulaire de reçu de FEAT-035 (valeurs de
  départ) ; dans `docs/PLAN-DE-SUIVI.md`, cocher F-32 une fois fusionnée et vérifiée, et ajouter les besoins du serveur
  relevés ici.
- Hors périmètre : le serveur ; l'application passerelle du téléphone (une application Android existante, FEAT-016) ;
  désactiver un téléphone ou changer son secret (aucune route — nouveau besoin du serveur) ; marquer un SMS comme traité
  (aucune route — nouveau besoin du serveur) ; les modèles réels des SMS Airtel et Moov (FEAT-016).

## Critères d'acceptation

- **FEAT-036-AC01** — La page Finance a un troisième onglet « Téléphones SMS », pour les mêmes personnes (finance et
  admins) ; il s'ouvre aussi par un lien direct (depuis l'Accueil).
- **FEAT-036-AC02** — Chaque téléphone montre son nom, son opérateur en mots, son dernier signe de vie en mots et un badge
  « Actif », « Silencieux » ou « Désactivé » ; un état vide dit comment commencer.
- **FEAT-036-AC03** — « Ajouter un téléphone » (opérateur, nom ; erreurs dites pendant la saisie ; opérateur non configuré
  refusé en français) montre une seule fois l'identifiant, le secret, l'adresse d'envoi et la façon de signer, chacun
  avec « Copier » ; le panneau ne se ferme qu'après « J'ai noté le secret » ; le secret n'est gardé nulle part ensuite.
- **FEAT-036-AC04** — Les SMS mis de côté apparaissent les plus récents d'abord, avec l'heure à N'Djamena, le nom du
  téléphone, la raison en mots, l'expéditeur et le texte entier ; un état vide et un état d'erreur.
- **FEAT-036-AC05** — « Saisir un reçu » sur un SMS ouvre le formulaire de reçu avec l'opérateur du téléphone et l'heure du
  SMS remplis, les autres champs vides ; l'enregistrement se comporte comme dans « Reçus mobile money » (FEAT-035).
- **FEAT-036-AC06** — L'Accueil montre « N téléphone(s) SMS silencieux » avec « Voir » quand au moins un téléphone actif est
  silencieux, pour la finance et les admins ; rien sinon.
- **FEAT-036-AC07** — Tous les mots en français, aucun émoji, utilisable de 360 px à l'ordinateur, chaque appel par une
  fonction du SDK.

## Dépendances et contraintes

- Routes existantes, inchangées (`sms-ingest.controller.ts`, rôles `admin`, `super_admin`, `finance`) :
  `POST /admin/sms-gateways` `{ providerCode, label }` → `{ id, providerCode, label, secret }` (secret une seule fois,
  chiffré ensuite côté serveur) ; `GET /admin/sms-gateways` → `[{ id, providerCode, label, active, lastSeenAt, silent }]`
  (`silent` : rien depuis 5 min ou jamais) ; `GET /admin/sms-gateways/review` → 100 SMS au plus
  (`quarantined`, `unknown_sender`, `no_template`).
- Le téléphone envoie `POST /v1/payments/mobile-money/sms-gateways/:deviceId/messages`, corps JSON
  `{ seq, from, body, receivedAt }`, en-têtes `x-djafat-timestamp` (secondes Unix, 5 min d'écart au plus) et
  `x-djafat-signature` (HMAC-SHA256 en hexadécimal de « horodatage.corps » avec le secret).
- Le secret est une donnée sensible : affiché une fois, jamais écrit dans le navigateur (ni stockage, ni journal).

## Questions ouvertes

Aucune bloquante : les quatre réponses du 2026-12-13 tranchent le produit.

## Références visuelles

| ID             | Source                          | Objet   | Nature | Écran / route / état                      | Viewport | Annotations                      | Critères      | Autorité   |
| -------------- | ------------------------------- | ------- | ------ | ----------------------------------------- | -------- | -------------------------------- | ------------- | ---------- |
| FEAT-036-VIS01 | assets/finance-recus-actuel.png | Finance | actuel | apps/admin `/admin/finance`, onglet reçus | 1366×900 | deux onglets ; aucun téléphone   | FEAT-036-AC01 | contextuel |
| FEAT-036-VIS02 | assets/accueil-actuel.png       | Accueil | actuel | apps/admin `/admin`                       | 1366×900 | aucune ligne pour les téléphones | FEAT-036-AC06 | contextuel |
