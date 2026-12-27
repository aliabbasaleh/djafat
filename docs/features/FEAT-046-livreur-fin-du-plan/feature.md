---
id: FEAT-046
title: L'application livreur, fin du plan — s'inscrire dans l'application, l'écran allumé en ligne, sans réseau, les fichiers compressés, les largeurs vérifiées
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches du plan de suivi (`docs/PLAN-DE-SUIVI.md`) et de `docs/REFONTE-CE-QUI-RESTE.md` faisables avec les
routes d'aujourd'hui pour l'application livreur : F-86, R-20, F-81, R-25 (la partie de l'application livreur), la
bannière de F-82 pour l'application livreur et FEAT-045-Q21, laissée au portail livreur.

Message d'origine (2026-12-25) : « i want you to work on the frondend only, and focus on what we have in our plan de
suivi so that you don't make new things so that we can meet our deadlines, as we have four portals starts with one
finished well then the next one by one ». Ordre des portails : le site, l'application livreur, la console admin, la
console restaurant ; une feature et une pull request par portail ; « Questions, then build directly » — les réponses
valent confirmation de ce document (FEAT-045-Q01, Q02).

Message du 2026-12-25 (FEAT-045-Q25) : « The client side must be only for client side no need other portal
advertisement and the same for delivery and restaurant portal ».

Message du 2026-12-26 (FEAT-045-Q36) : « The delivery, restaurant and admin should have their own sign in, sign up on
the their restaurant.djafat, delivery.djafat etc. » — F-86 pour l'application livreur.

Message du 2026-12-26, le site fusionné (PR #82) : « Yes, remove them, then start the courier portal ».

Réponses du 2026-12-26 (un tour de questions) :
- F-86 : « A « Compte créé » screen first » — après le code, un écran « ✅ Compte livreur créé » et son bouton
  « Compléter mon dossier », puis le dossier (l'option recommandée menait directement au dossier). Commun aux deux
  options, et accepté : un nouveau compte remplit les deux étapes dans l'application (« Vous », puis le véhicule, le
  quartier, la date de naissance et les conditions), puis le code ; un compte qui existe sans être livreur reçoit à la
  connexion « Devenir livreur avec ce compte » (la seconde étape seule) au lieu du refus ; le formulaire du livreur
  sur le site part, et ses anciens liens ouvrent l'inscription du client sans un mot sur les livreurs.
- R-20 : « While working (Recommended) » — l'écran reste allumé de « En ligne » à « Hors ligne », pendant une offre et
  une course aussi ; il est rendu hors ligne ou à la déconnexion. La phrase de l'accueil devient « L'écran reste
  allumé tant que vous êtes en ligne : l'application sonne quand une course arrive. »
- Sans réseau : « Keep the screen + a banner (Recommended) » — le dernier écran et l'interrupteur restent ; un « En
  ligne » qui échoue dit pourquoi sous l'interrupteur. Une bannière sur chaque écran, comme celle du site (FEAT-042) :
  « Hors connexion : aucune course ne peut vous arriver. Vérifiez votre connexion. », puis « De nouveau en ligne »
  pendant 3 s ; vérifié toutes les 15 s ; rien n'est rejoué (la file des nouveaux essais de F-82 reste au
  propriétaire).
- Le reste : « F-81 only (Recommended) » — F-81 dans cette PR (les `.br` et `.zst` faits à la construction, servis par
  le banc ; la ligne du `Caddyfile` de la production va au propriétaire, B-96). F-80 (Expo 53 → 58) attend la fin de
  cette PR, avec F-50 et A-11.

Dans le périmètre sans question : R-25 pour les écrans de l'application livreur, avec FEAT-045-Q22 (la rangée des
codes par téléphone aux petites largeurs) ; FEAT-045-Q21 (garder l'interrupteur quand le réseau manque). L'application
n'invite à aucun autre portail : son seul lien, « Devenir livreur » vers le site, part avec F-86.

Choix de l'agent, à confirmer avec le rapport : les détails techniques de `clarifications.md` (hypothèses), les mots
exacts des nouveaux écrans, la version 0.53.0.
-->

# FEAT-046 — L'application livreur, fin du plan

## Objectif utilisateur

Finir le portail livreur (`apps/courier`, l'application et sa version web à `livreur.djafat.com`) avec les tâches du
plan que les routes d'aujourd'hui permettent, avant sa nouvelle construction et l'essai sur de vrais Android (F-50).
Un livreur s'inscrit dans l'application même, et un compte DJAFAT qui existe déjà y devient livreur, sans passer par
le site. En ligne, l'écran reste allumé pour que l'offre sonne. Quand le réseau manque, le livreur le sait et garde
son écran.
L'équipe sait, par des vérifications automatiques, qu'aucun écran de l'application ne sort de l'écran du téléphone, et
l'application web part déjà compressée.

## Comportement attendu

**S'inscrire dans l'application (F-86)**

- « Pas encore de compte ? Devenir livreur », sur la connexion, ouvre l'inscription de l'application, en deux étapes :
  « Vous » (nom complet, numéro de téléphone, e-mail, mot de passe et sa confirmation), puis « Votre activité »
  (véhicule, quartier où l'on travaille, date de naissance, conditions d'utilisation). « Créer mon compte » envoie un
  code à l'adresse e-mail ; le bon code crée le compte livreur et connecte l'application.
- Puis l'écran « ✅ Compte livreur créé » dit ce qui reste à faire (photo, pièce d'identité, permis, papiers du
  véhicule, Mobile Money ; DJAFAT vérifie, puis valide), avec un bouton « Compléter mon dossier » qui ouvre le dossier
  déjà là (« Avant votre première course »).
- Un compte DJAFAT qui existe sans être livreur et se connecte dans l'application (mot de passe, code par e-mail ou
  par téléphone) ne lit plus « Ce compte n’est pas enregistré comme livreur DJAFAT. » : l'application lui propose
  « Devenir livreur avec ce compte », avec la seconde étape seule. Si le compte n'a pas encore d'adresse e-mail
  confirmée (un compte créé par un code de téléphone), l'adresse et son code viennent d'abord, le nom aussi s'il n'y
  en a pas : DJAFAT écrit à cette adresse pour le dossier. Puis le même écran « ✅ Compte livreur créé » et le dossier.
  « Annuler » déconnecte ce compte et revient à la connexion ; rien n'est gardé sur le téléphone avant que le compte
  soit livreur.
- Les refus du serveur se lisent en français, à leur place : moins de 18 ans, un quartier inconnu, un numéro qui a
  déjà un compte (se connecter avec ce numéro, puis devenir livreur avec ce compte), un compte qui a été livreur (« Ce
  compte a déjà été livreur : contactez DJAFAT pour reprendre. »), un code faux ou expiré. Sans réseau, la phrase
  française, et rien de ce qui est tapé n'est perdu. Un double toucher n'envoie qu'une demande.
- Le site n'a plus de formulaire de livreur : `/compte?inscription=livreur` ouvre l'inscription du client, sans rien
  dire des livreurs, et `/profil?devenir=livreur` ouvre « Mon profil » comme d'habitude. Le formulaire du restaurant
  reste sur le site jusqu'à F-87 (la PR de la console restaurant).

**L'écran allumé en ligne (R-20)**

- L'écran du téléphone reste allumé tant que le livreur est en ligne, pendant une offre et une course aussi ; il
  redevient normal hors ligne et à la déconnexion. L'accueil en ligne dit « L'écran reste allumé tant que vous êtes en
  ligne : l'application sonne quand une course arrive. »
- Sur la version web, le navigateur garde l'écran allumé (Wake Lock) quand il le permet, et le reprend quand on
  revient sur l'onglet ; s'il refuse, rien ne casse et rien ne s'affiche de plus.

**Sans réseau (FEAT-045-Q21, la bannière de F-82)**

- Le réseau coupé, l'accueil garde son dernier écran et l'interrupteur. Un « En ligne » ou « Hors ligne » qui ne part
  pas le dit sous l'interrupteur, et l'interrupteur garde l'état qu'il montrait. L'écran « Connexion au serveur
  impossible. » et « Réessayer » ne reste que pour une application ouverte sans réseau, qui n'a encore rien lu.
- Une bannière, en haut de chaque écran de l'application connectée, dit « Hors connexion : aucune course ne peut vous
  arriver. Vérifiez votre connexion. » dès qu'une demande reste sans réponse ou que le téléphone se dit hors ligne ;
  la connexion est vérifiée toutes les 15 s ; au retour, « De nouveau en ligne » pendant 3 s, puis plus rien. Rien
  n'est rejoué : le livreur refait lui-même ce qui n'est pas parti. La bannière du site (FEAT-042) ne change pas.

**L'application envoyée déjà compressée (F-81)**

- La construction de la version web écrit, à côté de chaque fichier qui y gagne, sa copie Brotli (`.br`) et sa copie
  zstd (`.zst`), compressées au plus fort. Le banc d'essai les sert telles quelles ; un navigateur qui accepte Brotli
  reçoit le fichier principal de l'application en Brotli, plus petit qu'aujourd'hui (382 Kio en zstd rapide, 293
  attendus en Brotli, mesurés par FEAT-040). La ligne du `Caddyfile` de la production va au propriétaire (B-96).

**Les largeurs vérifiées (R-25 pour l'application livreur, FEAT-045-Q22)**

- `pnpm test:e2e` vérifie qu'aucun texte, aucun bouton ni aucun champ des écrans de l'application livreur ne sort de
  l'écran ni de sa propre boîte, aux 7 tailles d'essai (320 à 1920 px) : la connexion (avec la rangée des codes par
  téléphone), les deux étapes de l'inscription, l'accueil, les courses, les gains, le profil et les papiers. Mesuré
  sur `main` le 2026-12-26 : aucun écran ne déborde, et à 320 px « WhatsApp » (81 px) et « Bientôt disponible » (99
  px) tiennent dans leur bouton de 140 px. Les écrans des deux consoles restent pour leurs portails ; R-25 est coché
  après eux.

## Périmètre et exclusions

- Dans le périmètre : `apps/courier` ; `apps/web` (le formulaire du livreur retiré, la vérification de la connexion
  partagée) ; `packages/sdk` (fonctions pour des routes qui existent déjà, ce que les applications partagent) ;
  `scripts/e2e/browser` (une spec des écrans de l'application livreur, la spec des coupures, le banc : la ligne
  `precompressed` de l'application livreur) ; la documentation (cette feature, le plan, la refonte, la feuille de
  route).
- Hors périmètre :
  - le serveur (`apps/api`, `apps/worker`, Prisma, `infra/`) : la ligne du `Caddyfile` de la production (B-96) et tout
    autre besoin vont au propriétaire, dans le plan ;
  - F-80 (Expo 53 → 58), après cette PR ; F-50 (la nouvelle construction de l'application et l'essai sur de vrais
    Android, par l'utilisateur, après cette PR — le module qui garde l'écran allumé y entre) ;
  - F-53, F-54, F-55, F-57, F-58 et F-59, qui attendent le serveur (B-10, B-11, B-12, A-13, B-14, B-15) ;
  - la file des nouveaux essais de F-82 et les états « en attente / confirmée / à vérifier » (au propriétaire) ;
  - le formulaire du restaurant sur le site (F-87, avec la console restaurant) et l'application client Expo
    (`apps/mobile`, après le pilote), qui pose encore « Quel compte voulez-vous créer ? » ;
  - les écrans des deux consoles dans la vérification des largeurs (avec leurs portails).

## Critères d'acceptation

- **FEAT-046-AC01** — « Pas encore de compte ? Devenir livreur » ouvre l'inscription de l'application en deux étapes
  (« Vous », puis « Votre activité »), puis le code reçu par e-mail ; le bon code crée le compte livreur, connecte
  l'application et montre « ✅ Compte livreur créé », dont « Compléter mon dossier » ouvre le dossier. Rien n'ouvre le
  site.
- **FEAT-046-AC02** — Un compte qui existe sans être livreur, connecté dans l'application par n'importe quel moyen,
  reçoit « Devenir livreur avec ce compte » au lieu du refus : la seconde étape seule (précédée de l'adresse e-mail et
  de son code, et du nom, quand le compte n'en a pas), puis « ✅ Compte livreur créé » et le dossier ; « Annuler » le
  déconnecte, et rien n'est gardé sur le téléphone avant que le compte soit livreur.
- **FEAT-046-AC03** — Les refus du serveur, le réseau coupé et le double toucher, à l'inscription comme pour un compte
  qui devient livreur, se disent en français à leur place, sans perdre ce qui est tapé, et une seule demande part à
  chaque fois.
- **FEAT-046-AC04** — Le site n'a plus de formulaire de livreur : `/compte?inscription=livreur` ouvre l'inscription du
  client et `/profil?devenir=livreur` « Mon profil » habituel, sans un mot sur les livreurs ; le formulaire du
  restaurant ne change pas.
- **FEAT-046-AC05** — L'écran reste allumé tant que le livreur est en ligne (offre et course comprises) et ne l'est
  plus hors ligne ou déconnecté ; l'accueil en ligne le dit. Sur la version web, le Wake Lock du navigateur est
  demandé, repris au retour sur l'onglet, et un refus ne casse rien.
- **FEAT-046-AC06** — Le réseau coupé, l'accueil garde son dernier écran et l'interrupteur ; un changement d'état qui
  ne part pas le dit sous l'interrupteur et l'interrupteur garde son état.
- **FEAT-046-AC07** — Le réseau coupé, chaque écran de l'application connectée montre « Hors connexion : aucune course
  ne peut vous arriver. Vérifiez votre connexion. » ; au retour, « De nouveau en ligne » pendant 3 s ; rien n'est
  rejoué, et la bannière du site ne change pas.
- **FEAT-046-AC08** — La construction de la version web écrit les copies `.br` et `.zst` des fichiers qui y gagnent ;
  le banc les sert, et le fichier principal de l'application arrive en Brotli, plus petit qu'avec la compression à la
  volée.
- **FEAT-046-AC09** — `pnpm test:e2e` vérifie, aux 7 tailles d'essai, qu'aucun texte ni aucune commande des écrans de
  l'application livreur ne sort de l'écran ni de sa boîte, la rangée des codes par téléphone à 320 px comprise.

## Dépendances et contraintes

- Frontend seulement, avec les routes d'aujourd'hui : `POST /v1/auth/register`, `POST /v1/auth/register/verify`,
  `POST /v1/auth/register/resend`, `GET /v1/geo/neighbourhoods`, `GET /v1/me`, `PATCH /v1/me`, `POST /v1/me/email`,
  `POST /v1/me/email/verify`, `POST /v1/me/roles/courier`, `POST /v1/auth/refresh`, `POST /v1/auth/logout`,
  `GET /v1/health`. Chaque appel passe par le SDK (`packages/sdk`), jamais directement.
- Règles du README : aucun secret dans Git ; la session d'un compte qui n'est pas encore livreur reste en mémoire,
  jamais dans le stockage du téléphone ; le serveur traite une seule demande « devenir livreur » à la fois par compte
  et refuse la seconde (`ROLE_ALREADY_HELD`) : l'application relit alors le compte avant de dire quoi que ce soit.
- Le module qui garde l'écran allumé (`expo-keep-awake`, la version du SDK 53) est natif : il entre dans la nouvelle
  construction de F-50.
- Specs touchées d'autres features, chacune avec une version de plus : SPEC-021-04 (le refus devient « Devenir livreur
  avec ce compte »), SPEC-022-01 (R6 : le lien de l'application livreur n'ouvre plus le site), SPEC-022-02
  (l'inscription du livreur, dans l'application), SPEC-022-08 (`/profil?devenir=livreur` n'ouvre plus de formulaire),
  SPEC-033-01 (la phrase de l'attente, l'accueil sans réseau), SPEC-045-01 (les liens qui ouvraient le formulaire du
  livreur sur le site), SPEC-045-05 (SC07 : l'accueil garde l'interrupteur), SPEC-029-04 et SPEC-044-05 (les deux
  étapes et le formulaire de « Mon profil », pour le restaurant seulement), SPEC-042-03 (la vérification de la
  connexion, partagée), et celles que la lecture du code ajoutera (`clarifications.md`).
- PR ouvertes du propriétaire : #78 change `scripts/e2e/browser/run.mjs` ailleurs que la configuration de
  l'application livreur ; #53, #58, #61, #65, #67 et #78 touchent `package.json` et `docs/ROADMAP.md` : notre 0.53.0
  se met après celles qui seront fusionnées avant.
- Banc d'essai : Docker, une base et un Redis à part, les fournisseurs factices de `run.mjs` (le `.env` de
  développement envoie de vrais e-mails) ; les codes des e-mails et des SMS lus dans Redis par les essais.

## Questions ouvertes

N/A — les quatre réponses du 2026-12-26 tranchent le périmètre ; les détails techniques sont des hypothèses de
l'agent, dans `clarifications.md`, à confirmer avec le rapport.

## Références visuelles

Captures de l'état actuel (`main` 0.52.1, `9473ae1`) prises sur le banc d'essai le 2026-12-26 (base neuve, données de
démonstration), avant tout changement. Pas de référence « attendu » : l'état attendu est défini par les réponses, les
critères et les specs, comme pour FEAT-041 à FEAT-045 ; les captures de la réalisation seront montrées à la fin.

| ID             | Source                                    | Objet                                  | Nature | Écran / route / état                                          | Viewport | Annotations                                                                                                                                     | Critères                     | Autorité   |
| -------------- | ----------------------------------------- | -------------------------------------- | ------ | ------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ---------- |
| FEAT-046-VIS01 | assets/actuel-connexion-390.png           | Connexion de l'application livreur     | actuel | `/login`, déconnecté                                          | 390×844  | « Pas encore de compte ? Devenir livreur » ouvre aujourd'hui le formulaire du site                                                              | FEAT-046-AC01                | contextuel |
| FEAT-046-VIS02 | assets/actuel-refus-390.png               | Le refus d'un compte client            | actuel | `/login`, code par SMS du compte client de démonstration      | 390×844  | « Ce compte n’est pas enregistré comme livreur DJAFAT. » : devient « Devenir livreur avec ce compte »                                           | FEAT-046-AC02                | contextuel |
| FEAT-046-VIS03 | assets/actuel-site-livreur-etape1-390.png | Le formulaire livreur du site, étape 1 | actuel | apps/web `/compte?inscription=livreur`                        | 390×844  | « Étape 1 sur 2 · Livreur », « Vous » : part du site ; l'application reprend ces champs                                                         | FEAT-046-AC01, FEAT-046-AC04 | contextuel |
| FEAT-046-VIS04 | assets/actuel-site-livreur-etape2-390.png | Le formulaire livreur du site, étape 2 | actuel | apps/web `/compte?inscription=livreur`, après « Continuer »   | 390×844  | « Votre activité » : véhicule, quartier, date de naissance, conditions ; part du site, l'application les reprend (sans sélecteur de date natif) | FEAT-046-AC01, FEAT-046-AC04 | contextuel |
| FEAT-046-VIS05 | assets/actuel-accueil-en-ligne-390.png    | Accueil en ligne                       | actuel | `/home`, livreur de démonstration en ligne                    | 390×844  | « Gardez l'application ouverte, écran allumé : … » : devient « L'écran reste allumé tant que vous êtes en ligne : … »                           | FEAT-046-AC05                | contextuel |
| FEAT-046-VIS06 | assets/actuel-accueil-coupure-390.png     | Accueil, le serveur injoignable        | actuel | `/home`, l'interrupteur touché, toute demande à l'API refusée | 390×844  | « Connexion au serveur impossible. » et « Réessayer » remplacent tout l'écran : l'écran et l'interrupteur resteront, la bannière en haut        | FEAT-046-AC06, FEAT-046-AC07 | contextuel |
| FEAT-046-VIS07 | assets/actuel-connexion-320.png           | Connexion à 320 px                     | actuel | `/login`, déconnecté                                          | 320×640  | la rangée « SMS » / « WhatsApp » tient (deux boutons de 140 px) : rien à corriger pour FEAT-045-Q22, la vérification le garde                   | FEAT-046-AC09                | contextuel |
