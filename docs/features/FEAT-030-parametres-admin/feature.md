---
id: FEAT-030
title: « Paramètres » de la console admin — mobile money, papiers de la société, règles des commandes, contacts
status: done
type: new
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en
anglais, dictés) et de ses réponses aux questions à choix.

Messages d'origine :
- 2026-12-04 : « just focus on frendends no need any backends because he is on
  backends and me only frontends » (« he » : le propriétaire du dépôt).
- 2026-12-06 : « for the side of mobile money, I want you to work on the admin
  side. You see, on the admin side, you must have a place where it calls
  setting, whereby we can put some of the configurations like later when we
  have those Airtel, Tigo for the money providers, and also for that RCCM ID or
  certificate, NIF, NIF ID, and others. Yeah, those can be. » … « You also
  commit, push, and merge. »

Réponses du 2026-12-06 :
- RCCM et NIF : « DJAFAT's own papers (Recommended) » — ceux de la société
  DJAFAT, pas ceux des restaurants (déjà dans « Demandes », FEAT-022).
- Contenu : « Mobile money operators, DJAFAT company papers, Order and payment
  rules, Contacts shown to customers » (les quatre).
- L'API ne sait encore ni lire ni enregistrer un réglage : « Page + routes for
  the friend (Recommended) » — la page maintenant, les routes décrites pour le
  propriétaire du dépôt.
- Qui modifie : « Any admin, with the code » (pas l'option recommandée « Super
  admin + code ») — tout administrateur, chaque fois avec le code de la double
  authentification ; chaque modification est gardée.

Confirmation (2026-12-06), après les maquettes FEAT-030-VIS02 à VIS04 : « Yes, build both
(Recommended) » — construite et livrée avec FEAT-029 dans une seule pull request. Les propositions
de « Questions ouvertes » valent donc décision.
-->

# FEAT-030 — « Paramètres » de la console admin

## Objectif utilisateur

Un administrateur de DJAFAT règle depuis la console ce qui, aujourd'hui, demande de modifier un fichier sur le
serveur ou n'existe nulle part : les opérateurs de mobile money (Airtel Money, Tigo Cash, Moov Money) et le
numéro marchand où les clients paient, les papiers de la société DJAFAT (RCCM, NIF), les règles des commandes
et les contacts montrés aux clients.

Aujourd'hui (0.34.0, constats du 2026-12-06 dans le code et sur la construction de production, environnement
privé) :

- Le menu de la console a un groupe « Réglages » avec « Quartiers » et « Sécurité » ; aucune page de
  paramètres.
- Les **numéros marchands** sont dans le fichier du serveur (`MOBILE_MONEY_WALLETS` de `.env.prod`,
  `docs/39` §2) ; un opérateur absent de ce fichier n'est jamais proposé aux clients. Les opérateurs actifs,
  leurs frais et leurs plafonds sont dans la base (`payment_providers`, `payment_provider_configs`), sans
  écran.
- Les **règles des commandes** sont dans la base (`platform_settings`) : plafonds des espèces par palier de
  confiance (10 000, 25 000 et 60 000 FCFA, FEAT-015), délai pour payer une commande (15 minutes) ; sans
  écran.
- Les **contacts** (WhatsApp des commandes 66 86 89 73, numéro d'appel) sont des réglages de construction du
  site (`DJAFAT_ORDER_NUMBER`, `DJAFAT_CALL_NUMBER`, FEAT-017).
- Les **papiers de la société DJAFAT** (RCCM, NIF) ne sont nulle part. Ceux des restaurants sont dans
  « Demandes » (FEAT-022).
- **L'API n'a aucune route** pour lire ou enregistrer ces réglages : aucune route `/admin/*` ne les touche, et
  rien n'écrit dans `platform_settings` ni `payment_provider_configs`.

## Comportement attendu

1. Le groupe « Réglages » du menu gagne **« Paramètres »**. La page a quatre parties, avec des raccourcis en
   haut : « Mobile money », « Société », « Commandes et paiement », « Contacts montrés aux clients ».
2. **Mobile money** : pour chaque opérateur que l'API connaît (Airtel Money, Tigo Cash, Moov Money) :
   proposé aux clients ou non, le numéro marchand (un numéro du Tchad, « +235 »), les frais (en %), le
   plafond par paiement (en FCFA), et « Clé API : configurée » ou « non configurée ». **Une clé API ne se
   saisit jamais et ne s'affiche jamais ici** : elle reste sur le serveur.
3. **Société** : raison sociale, adresse, téléphone, e-mail ; le numéro RCCM et son certificat ; le numéro NIF
   et son certificat. Un certificat est un PDF, une photo JPEG ou PNG, de 5 Mo au plus ; il s'ouvre par un lien
   de courte durée, comme les papiers des restaurants.
4. **Commandes et paiement** : le plafond des espèces de chaque palier (1, 2 et 3, en FCFA entiers) et le délai
   pour payer une commande (en minutes).
5. **Contacts montrés aux clients** : le numéro WhatsApp des commandes et de l'aide, le numéro d'appel,
   l'e-mail du support.
6. **Modifier** : chaque partie a son bouton « Modifier », qui ouvre son formulaire. « Enregistrer » vérifie
   les champs avec les règles d'aujourd'hui (numéro du Tchad, montant entier en FCFA, e-mail, avec les
   erreurs dites pendant la saisie comme FEAT-029), puis **demande le code de la double authentification**
   (« Confirmez avec votre code », qui existe déjà), puis enregistre. « Annuler » ne change rien.
7. **Numéro marchand** : avant d'enregistrer un nouveau numéro, la page avertit qu'il recevra l'argent de tous
   les clients qui paient avec cet opérateur, et rappelle l'ancien numéro.
8. **Historique** : chaque partie montre sa dernière modification (date, heure, qui). Chaque modification est
   gardée par le serveur : qui, quand, avant et après.
9. **Qui** : tout administrateur de la console (rôles « admin » et « super admin ») voit et modifie, chaque
   fois avec son code.
10. **Tant que le serveur n'a pas les routes** : la page montre ses quatre parties sans valeurs, sans pouvoir
    modifier, et dit « L'enregistrement arrive avec la prochaine version du serveur. En attendant, les
    réglages restent dans le fichier du serveur. ». Le jour où les routes existent, la page fonctionne sans
    autre changement.

## Périmètre et exclusions

- **Dans le périmètre** : la page « Paramètres » de la console admin (ses quatre parties, les formulaires, le
  code de la double authentification, l'historique affiché, l'état « pas encore sur le serveur ») ; les
  fonctions du SDK qui appellent les routes proposées ci-dessous ; la liste précise de ces routes pour le
  propriétaire du dépôt.
- **Hors périmètre** :
  - le backend : les routes, l'enregistrement, l'historique et l'usage des valeurs enregistrées par l'API sont
    pour le propriétaire du dépôt ;
  - la lecture de ces réglages par le site et les applications (contacts, opérateurs) : une fois les routes
    publiques en place ;
  - la saisie des clés API (le futur connecteur Airtel Money de la feuille de route) : elles restent sur le serveur ;
  - les quartiers et la double authentification, qui ont déjà leur page.

## Critères d'acceptation

- **FEAT-030-AC01** — Le groupe « Réglages » du menu de la console admin contient « Paramètres » ; la page a
  les parties « Mobile money », « Société », « Commandes et paiement » et « Contacts montrés aux clients »,
  avec leurs raccourcis.
- **FEAT-030-AC02** — Chaque opérateur montre s'il est proposé aux clients, son numéro marchand, ses frais, son
  plafond par paiement et « Clé API : configurée / non configurée » ; aucune clé n'est affichée ni saisie.
- **FEAT-030-AC03** — La partie « Société » montre et modifie la raison sociale, l'adresse, le téléphone,
  l'e-mail, les numéros RCCM et NIF, et reçoit leurs certificats (PDF, JPEG ou PNG, 5 Mo au plus), qui
  s'ouvrent par un lien de courte durée.
- **FEAT-030-AC04** — La partie « Commandes et paiement » montre et modifie les plafonds des espèces des
  paliers 1 à 3 (FCFA entiers) et le délai pour payer une commande (minutes).
- **FEAT-030-AC05** — La partie « Contacts » montre et modifie le WhatsApp des commandes et de l'aide, le
  numéro d'appel et l'e-mail du support.
- **FEAT-030-AC06** — « Enregistrer » vérifie les champs (erreurs pendant la saisie), demande le code de la
  double authentification, puis enregistre ; « Annuler » ne change rien ; un refus du serveur est dit sur
  son champ ou en haut du formulaire.
- **FEAT-030-AC07** — Changer un numéro marchand montre un avertissement avec l'ancien numéro avant
  d'enregistrer.
- **FEAT-030-AC08** — Chaque partie montre sa dernière modification (date, heure, qui).
- **FEAT-030-AC09** — Sans les routes sur le serveur, la page montre ses parties sans valeurs, sans
  modification possible, et le message « L'enregistrement arrive avec la prochaine version du serveur… ».
- **FEAT-030-AC10** — Aucune page plus large que la fenêtre aux 7 tailles d'essai ; tout se fait au
  clavier ; chaque champ et bouton a un nom lu par un lecteur d'écran.
- **FEAT-030-AC11** — Interfaces seulement : aucun fichier de `apps/api`, `apps/worker` ni `packages/core`,
  aucune migration ; les routes sont décrites pour le propriétaire du dépôt dans `docs/ROADMAP.md`.

Ajoutés le 2 janvier 2027, quand l'utilisateur a voulu enregistrer les contacts (« Introuvable »), et a demandé les
trois points ensemble, partie serveur comprise (SPEC-030-04) ; AC11 reste vrai pour la livraison du 6 décembre 2026 :

- **FEAT-030-AC12** — L'admin enregistre vraiment les contacts, avec son code ; l'historique garde qui, l'avant et
  l'après.
- **FEAT-030-AC13** — Le site, la console restaurant et l'application livreur montrent les contacts enregistrés, sans
  nouvelle construction ; un champ vide ou un serveur muet garde ceux de la configuration.

## Dépendances et contraintes

- **Interfaces seulement** depuis le 2026-12-04 : la page et le SDK appellent des routes qui n'existent pas
  encore ; elles sont proposées ici, marquées _nouveau_, et ajoutées à la liste du propriétaire.
- **Règles non négociables** (README) : montants en unités mineures, envoyés en chaînes (`"10000"`), comme
  ailleurs ; aucun secret dans le dépôt ni dans la page (les clés API restent sur le serveur) ; actions
  sensibles derrière la double authentification (`@RequireStepUp`, comme les remboursements et les rôles).
- **Routes proposées au propriétaire** (_nouveau_, toutes réservées aux rôles « admin » et « super admin » ;
  les modifications demandent la double authentification et sont gardées dans l'historique) :

  1. `GET /admin/settings` — les quatre parties et la dernière modification de chacune ;
  2. `PUT /admin/settings/mobile-money/:providerCode` — proposé ou non, numéro marchand, frais, plafond ;
  3. `PUT /admin/settings/company` — raison sociale, adresse, téléphone, e-mail, numéros RCCM et NIF ;
  4. `POST /admin/settings/company/documents/:kind` (`rccm`, `nif`) — un certificat, 5 Mo au plus, et
     `GET` sur la même route — un lien de courte durée ;
  5. `PUT /admin/settings/order-rules` — plafonds des espèces des paliers 1 à 3, délai pour payer ;
  6. `PUT /admin/settings/contacts` — WhatsApp, numéro d'appel, e-mail du support.

  Côté serveur, le propriétaire décide comment l'API utilise les valeurs enregistrées (par exemple le numéro
  marchand enregistré à la place de celui du fichier du serveur).

## Questions ouvertes

Propositions faites avec les maquettes ; elles valent décision faute d'objection à la confirmation :

- Les opérateurs affichés sont ceux que l'API connaît (Airtel Money, Tigo Cash, Moov Money) ; en ajouter un
  reste une affaire de serveur.
- La page porte l'adresse `/admin/settings`, comme les autres pages de la console (`/admin/security`).
- Les valeurs par défaut affichées tant que rien n'est enregistré sont celles que le serveur applique
  (10 000, 25 000, 60 000 FCFA ; 15 minutes) : c'est le serveur qui les envoie.

## Références visuelles

| ID             | Source                                          | Objet                          | Nature  | Écran / route / état                                          | Viewport                        | Annotations                                                                            | Critères                   | Autorité    |
| -------------- | ----------------------------------------------- | ------------------------------ | ------- | ------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------- | -------------------------- | ----------- |
| FEAT-030-VIS01 | assets/parametres-actuel-admin.png              | capture du 2026-12-06 (0.34.0) | actuel  | console admin, tableau de bord ; menu « Réglages »            | 1366×768 (ordinateur)           | « Réglages » : Quartiers, Sécurité ; pas de « Paramètres »                             | FEAT-030-AC01              | contextuel  |
| FEAT-030-VIS02 | assets/parametres-attendu-ordinateur.png        | maquette                       | attendu | `/admin/settings`, les quatre parties                         | 1366×1490 (ordinateur, entière) | valeurs d'essai de l'environnement privé ; « à renseigner » là où rien n'existe encore | FEAT-030-AC01 à AC05, AC08 | faisant-foi |
| FEAT-030-VIS03 | assets/parametres-attendu-modifier.png          | maquette                       | attendu | modifier Airtel Money : avertissement du numéro, puis le code | 1366×768 (ordinateur)           | ancien numéro rappelé ; code en six cases (FEAT-029)                                   | FEAT-030-AC06, AC07        | faisant-foi |
| FEAT-030-VIS04 | assets/parametres-attendu-attente-telephone.png | maquette                       | attendu | `/admin/settings` tant que le serveur n'a pas les routes      | 390×844 (mobile)                | parties sans valeurs ; message de l'attente                                            | FEAT-030-AC09, AC10        | faisant-foi |
