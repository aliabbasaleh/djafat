---
id: FEAT-044
title: Les formulaires des adresses et du profil — la règle des erreurs de la connexion, l'adresse utile au livreur — phase 2 de la refonte, fin
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâche R-17 de `docs/REFONTE-CE-QUI-RESTE.md` : « Les formulaires des adresses (`/adresses`) et du profil
(`/profil`) avec la même règle des erreurs que la connexion (FEAT-029) : erreur dite en quittant le champ, résumé, ce
qui est tapé gardé. »

Messages d'origine (2026-12-20) : « Next on the redesign list are R-14 and R-15 (…) and R-17 (the address and profile
forms). » (FEAT-043 a pris R-14 et R-15) ; puis « merge it when green, then start R-17 ».

Réponses du 2026-12-20, premier tour :
- Champs obligatoires de l'adresse : « Quartier + repère or position (Recommended) ».
- Téléphone du destinataire : « Chad number, required » (l'agent recommandait « facultatif »).
- Ce qui est tapé : « Ask first (Recommended) ».
- `/profil` : « Yes, all of them (Recommended) » — les aides à la saisie de la connexion aussi.

Second tour :
- Le numéro d'une nouvelle adresse : « Prefill with my number (Recommended) ».
- Les adresses déjà enregistrées qui ne suivent pas la règle : « Mark « À compléter » (Recommended) ».
- « Supprimer » : « Ask first (Recommended) ».
- L'ampleur : « Light tidy-up (Recommended) ».

Choix de l'agent, à confirmer avec ce document : les textes des messages ; le repère compte seulement s'il est choisi
dans la liste ; la place des champs dans les deux blocs ; « (facultatif) » sur les champs facultatifs plutôt qu'une
marque sur les obligatoires ; une tâche B- au plan pour que le serveur applique aussi la règle ; version 0.51.0.

Le document, avec ces choix (et : le bouton retour du navigateur ne peut pas être arrêté, seulement « Annuler », les
liens du site et la fermeture de l'onglet) : « Yes, build directly (Recommended) » (2026-12-20).
-->

# FEAT-044 — Les formulaires des adresses et du profil

## Objectif utilisateur

Un client qui enregistre une adresse ne peut plus en laisser une où le livreur ne saurait pas où aller ni qui appeler ;
il apprend ce qui manque au moment où il quitte un champ, sans perdre ce qu'il a tapé. Dans « Mon profil », chaque
formulaire se comporte comme la connexion : mêmes messages, mêmes aides à la saisie.

## Comportement attendu

**Une adresse utile au livreur (`/adresses`)**

- Pour enregistrer une adresse, il faut :
  - le **quartier** ;
  - un **repère choisi dans la liste** proposée, **ou** la position du téléphone (« Utiliser ma position ») ; une adresse
    qui a déjà une position enregistrée la garde ;
  - le **téléphone du destinataire** : un numéro du Tchad (8 chiffres), groupé comme à l'inscription (« 66 12 34 56 »).
    Pour une nouvelle adresse, le champ commence avec le numéro du compte, que le client peut changer ; une adresse
    modifiée garde le sien.
- Le reste reste facultatif et le dit : le nom de l'adresse (« Domicile »), la rue, l'indication pour le portail,
  l'autre précision, la note vocale, les instructions.

**La règle des erreurs de la connexion (FEAT-029), sur les deux pages**

- Pendant la première saisie dans un champ, aucun message ; en le quittant, s'il est faux, son message s'affiche sous
  lui ; ensuite le message change ou disparaît à chaque touche. Un champ traversé sans y taper ne dit rien.
- À l'envoi, tout est vérifié ; s'il y a un problème, rien n'est envoyé et le focus va au premier champ faux. Le
  formulaire d'adresse (plus de 3 champs) montre en haut « 1 point à corriger » / « N points à corriger », chaque point
  menant à son champ.
- Une erreur du serveur liée à un champ va sous ce champ, une autre en haut, en français ; ce qui est tapé reste.

**Ce qui est tapé n'est pas perdu sans le vouloir**

- « Annuler », ou quitter la page par un lien du site, avec des changements non enregistrés dans le formulaire
  d'adresse : la question « Abandonner les modifications ? » (« Continuer la saisie » / « Abandonner »). Fermer ou
  recharger l'onglet : l'avertissement du navigateur. Rien n'est gardé dans le navigateur.

**La liste des adresses**

- Une adresse enregistrée avant cette règle et à qui il manque quelque chose porte « À compléter » et ce qui manque
  (« Manque : le quartier, un repère ou la position, le téléphone ») ; « Modifier » ouvre le formulaire avec ces
  champs déjà signalés. Elle reste utilisable pour commander, comme aujourd'hui.
- « Supprimer » demande d'abord « Supprimer cette adresse ? » (« Annuler » / « Supprimer »), avec la même boîte que le
  panier (par le bas sur téléphone).

**Le formulaire d'adresse, mis en ordre**

- En haut, le nom de l'adresse ; puis deux blocs : « Où » (quartier, rue, repère et la maison par rapport à lui,
  « Utiliser ma position ») et « Pour le livreur » (téléphone du destinataire, indication pour le portail, autre
  précision, note vocale, instructions). Les boutons et les champs font 48 px de haut.

**« Mon profil » (`/profil`)**

- Chaque formulaire de la page suit la règle : le nom, l'e-mail (sa forme vérifiée en quittant le champ, et la
  suggestion d'une faute de frappe d'aujourd'hui), le numéro, le mot de passe, « Devenir livreur » et « Inscrire mon
  restaurant ».
- Les aides de la connexion : les codes reçus par SMS et par e-mail en six cases ; le nouveau mot de passe avec ses
  règles cochées pendant la saisie, l'œil et « Majuscules activées » ; le numéro groupé.
- La place des cartes de la page ne change pas.

## Périmètre et exclusions

- Dans le périmètre : `apps/web` (`/adresses`, `/profil` et leurs morceaux) ; le kit `packages/ui` s'il faut y ajouter
  ou étendre un morceau ; la logique partagée de `packages/sdk` (les vérifications de l'adresse, à côté de celles de la
  connexion).
- Hors périmètre :
  - le serveur : il accepte toujours une adresse incomplète ; la règle ne vit que sur le site (une tâche B- au plan pour
    le propriétaire du dépôt) ;
  - le panier et la commande : une adresse « À compléter » s'y choisit comme aujourd'hui ;
  - l'application client Expo (phase 7, son propre formulaire d'adresse), les consoles, l'application livreur ;
  - une carte pour placer l'adresse, la vitesse de chargement (R-18).

## Critères d'acceptation

- **FEAT-044-AC01** — Une adresse ne s'enregistre qu'avec un quartier, un repère choisi dans la liste ou une position
  (prise par « Utiliser ma position » ou déjà enregistrée), et un numéro du Tchad pour le destinataire ; sinon rien
  n'est envoyé et chaque champ fautif dit pourquoi.
- **FEAT-044-AC02** — Le téléphone du destinataire se groupe pendant la saisie ; une nouvelle adresse commence avec le
  numéro du compte ; une adresse modifiée garde le sien.
- **FEAT-044-AC03** — Le formulaire d'adresse suit la règle de FEAT-029 : rien pendant la première saisie, le message en
  quittant un champ tapé, revérifié à chaque touche ensuite, tout vérifié à l'envoi avec le focus sur le premier
  problème et l'encadré « N points à corriger » en haut ; une erreur du serveur sous son champ ou en haut, en français ;
  ce qui est tapé reste après toute erreur.
- **FEAT-044-AC04** — Avec des changements non enregistrés, « Annuler » ou un lien du site posent « Abandonner les
  modifications ? » ; fermer ou recharger l'onglet montre l'avertissement du navigateur ; rien n'est gardé dans le
  navigateur.
- **FEAT-044-AC05** — Une adresse déjà enregistrée qui ne suit pas la règle porte « À compléter » et ce qui manque ;
  « Modifier » l'ouvre avec ces champs signalés ; elle reste utilisable au panier.
- **FEAT-044-AC06** — « Supprimer » demande « Supprimer cette adresse ? » ; « Annuler » ne change rien.
- **FEAT-044-AC07** — Le formulaire d'adresse montre le nom puis les blocs « Où » et « Pour le livreur » ; les champs
  facultatifs le disent ; champs et boutons de 48 px.
- **FEAT-044-AC08** — Dans « Mon profil », chaque formulaire suit la même règle ; les codes sont en six cases, le nouveau
  mot de passe coche ses règles, montre l'œil et « Majuscules activées », le numéro se groupe.
- **FEAT-044-AC09** — Aux 7 tailles d'essai (320 à 1920 px), `/adresses` (liste, formulaire, questions) et `/profil`
  restent dans l'écran ; accessibilité 100 et décalage de mise en page sous 0,1 là où `measure.mjs` mesure ; le parcours
  dans un navigateur (`pnpm test:e2e`) reste vert.

## Dépendances et contraintes

- Routes existantes seulement : les adresses (`GET`, `POST`, `PATCH`, `DELETE /v1/users/me/addresses`, la note
  vocale, la recherche des repères), le profil (`GET /auth/me` et les routes de « Mon profil » d'aujourd'hui).
- La règle des erreurs et ses messages existent déjà dans `packages/sdk` (`form-checks`, `account-form`) et le kit
  (`ErrorSummary`, `CodeInput`, `PasswordInput`) : ils sont réutilisés.
- Le lien « Ajouter une adresse » de la barre du site (`/adresses?ajout=1`, FEAT-027 ; « Livrer chez vous », 0.50.1)
  ouvre toujours le formulaire.
- Frontend seulement (le backend est la part du propriétaire du dépôt).
- Version : 0.51.0 à l'envoi (une nouvelle fonction).

## Questions ouvertes

Aucune bloquante : les huit réponses du 2026-12-20 tranchent. Hypothèses techniques dans `clarifications.md`.

## Références visuelles

Captures de `main` (0.50.1, `6504ef8`) sur le banc de test (base d'essai neuve, données de démonstration), le 20 déc.
2026, avec le client de démonstration. Pour la liste, une seconde adresse « Bureau » avec seulement un nom a été ajoutée
par l'API (le serveur l'accepte), puis supprimée après les captures. Le « Domicile » de démonstration a un quartier
(Klemat), une position (12,14 ; 15,062) et un numéro du Tchad, mais pas de repère choisi dans la liste.

| ID             | Source                                   | Objet                          | Nature | Écran / route / état                   | Viewport | Annotations                                                                                                                                                                                                                                        | Critères                                    | Autorité   |
| -------------- | ---------------------------------------- | ------------------------------ | ------ | -------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------- |
| FEAT-044-VIS01 | assets/actuel-adresses-390.png           | Liste des adresses, téléphone  | actuel | `/adresses`, deux adresses             | 390×844  | Domicile « Klemat, Rue 42, N'Djamena », « Repère : Près du rond-point Kondolé », « Par défaut » ; Bureau « Aucun détail de rue renseigné », sans marque ; « Supprimer » passe seul à la ligne ; il supprime sans rien demander                     | FEAT-044-AC05, FEAT-044-AC06, FEAT-044-AC09 | contextuel |
| FEAT-044-VIS02 | assets/actuel-adresses-1366.png          | Liste des adresses, ordinateur | actuel | `/adresses`, deux adresses             | 1366×768 | même liste, les trois boutons sur une ligne                                                                                                                                                                                                        | FEAT-044-AC05, FEAT-044-AC06                | contextuel |
| FEAT-044-VIS03 | assets/actuel-adresses-ajout-390.png     | Nouvelle adresse, téléphone    | actuel | `/adresses?ajout=1`, formulaire vide   | 390×844  | au-dessus de la liste, dans l'ordre : Nom, Téléphone du destinataire (+235, vide), Quartier, Rue, Repère proche, Indication pour le portail, « Utiliser ma position », Autre précision (facultatif), Note vocale, Instructions ; Ajouter / Annuler | FEAT-044-AC01, FEAT-044-AC02, FEAT-044-AC07 | contextuel |
| FEAT-044-VIS04 | assets/actuel-adresses-ajout-1366.png    | Nouvelle adresse, ordinateur   | actuel | `/adresses?ajout=1`, formulaire vide   | 1366×768 | même ordre, une colonne                                                                                                                                                                                                                            | FEAT-044-AC07                               | contextuel |
| FEAT-044-VIS05 | assets/actuel-adresses-modifier-390.png  | Modifier Domicile, téléphone   | actuel | `/adresses`, « Modifier » sur Domicile | 390×844  | téléphone brut « +23566000001 » (ni groupé ni préfixe) ; « Repère proche » vide (le repère de démonstration est un texte libre)                                                                                                                    | FEAT-044-AC02, FEAT-044-AC05                | contextuel |
| FEAT-044-VIS06 | assets/actuel-adresses-modifier-1366.png | Modifier Domicile, ordinateur  | actuel | `/adresses`, « Modifier » sur Domicile | 1366×768 | même chose sur ordinateur                                                                                                                                                                                                                          | FEAT-044-AC02                               | contextuel |
| FEAT-044-VIS07 | assets/actuel-profil-390.png             | « Mon profil », téléphone      | actuel | `/profil`, client sans e-mail          | 390×844  | TÉLÉPHONE « +23566000001 ✓ Confirmé » (brut) ; « Votre nom » + « Enregistrer le nom » ; E-MAIL « Ajouter un e-mail » + « Recevoir un code » ; TRAVAILLER AVEC DJAFAT ; MOT DE PASSE (il faut un e-mail) ; Se déconnecter                           | FEAT-044-AC08, FEAT-044-AC09                | contextuel |
| FEAT-044-VIS08 | assets/actuel-profil-1366.png            | « Mon profil », ordinateur     | actuel | `/profil`, client sans e-mail          | 1366×768 | mêmes cartes dans une colonne de 480 px ; leur place ne change pas (feature)                                                                                                                                                                       | FEAT-044-AC08                               | contextuel |

Pas de référence « attendu » : l'état attendu est défini par les réponses, les critères et les specs, comme pour
FEAT-041 à FEAT-043 ; les captures de la réalisation seront montrées à la fin, aux 7 tailles d'essai.
