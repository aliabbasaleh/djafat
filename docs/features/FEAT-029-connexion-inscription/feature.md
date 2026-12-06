---
id: FEAT-029
title: Connexion et inscription — un même écran pour le site, les deux consoles et l'application livreur, les erreurs dites pendant la saisie
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en
anglais, dictés) et de ses réponses aux questions à choix. Phase 3 du plan de
refonte UI/UX du 2026-11-29 (« sign in/up + validation standard ») ; les phases
0 à 2 (FEAT-025 à FEAT-028) sont sur `main` depuis la 0.34.0.

Messages d'origine :
- 2026-12-04 : « just focus on frendends no need any backends because he is on
  backends and me only frontends » (« he » : le propriétaire du dépôt).
- 2026-12-06 : « Next: phase 3, sign-in, sign-up and form error messages. »
  … « And the sign up, even the one that we have them now, it's working well
  with the email. Even the backend is good, but you have to work on that phase,
  yeah, with the error messages. As well as the design, transition, and
  everything will be well after that. You also commit, push, and merge. »

Réponses du 2026-12-06 :
- Écrans : « All four, courier app too » (le site, les deux consoles et
  l'application livreur ; pas l'option recommandée « 3 web apps now »).
- Ordinateur : « Two panels with a food photo » (pas l'option recommandée « Two
  panels » sans photo).
- Photo : « Find a free stock photo » — l'agent cherche une photo sous licence
  libre et la montre avant de l'utiliser.
- Erreurs : « While filling in (Recommended) ».
- Transitions : « Gentle motion (Recommended) ».
- Aides : « Six code boxes, Password checklist, Phone typed in groups, Steps for
  long sign-ups » (les quatre).
- Ligne d'aide : « Yes, not on admin (Recommended) ».

Confirmation (2026-12-06), après les maquettes FEAT-029-VIS05 à VIS08 et les quatre photos
candidates : photo « 4 · Fish platter from above » ; « Yes, build both (Recommended) » — les deux
features (FEAT-029, FEAT-030) construites et livrées dans une seule pull request. Les propositions
de « Questions ouvertes » valent donc décision.
-->

# FEAT-029 — Connexion et inscription

## Objectif utilisateur

Un client, un livreur, un restaurateur ou un membre de l'équipe se connecte ou crée son compte sur un écran
soigné, le même partout, qui dit ce qui ne va pas pendant qu'il remplit le formulaire, et pas seulement
après l'envoi.

Aujourd'hui (0.34.0, captures du 2026-12-06 sur la construction de production, environnement privé) :

- **Site, `/compte`** : « Mon compte », les onglets « Se connecter » et « Créer un compte », puis une colonne
  étroite au milieu d'une page grise ; sur ordinateur, le formulaire flotte dans le vide.
- **Consoles admin et restaurant, `/login`** : une carte blanche centrée avec le logo et le nom de la console.
  **Application livreur** : le logo, « Livreur », le formulaire.
- **Les erreurs n'apparaissent qu'à l'envoi** : un livreur qui se trompe voit d'un coup jusqu'à huit
  messages rouges, sans icône, sous huit champs ; le message reste jusqu'à ce qu'il retape dans le champ.
- Le code reçu se tape dans un seul champ ; le mot de passe a un bouton « 👁 Afficher » (émoji) ; les types
  de compte portent des émojis (🍽️ 🛵 🏪). Les règles du mot de passe ne sont dites qu'en cas d'erreur.
- L'inscription d'un livreur est un seul long formulaire (nom, numéro, e-mail, mot de passe, confirmation,
  véhicule, quartier, date de naissance, conditions).
- Les règles et les messages existent déjà et sont partagés par le site, les consoles et les applications
  (`@djafat/sdk`, FEAT-020, FEAT-022, FEAT-024) : numéro du Tchad (+235), fixe refusé, numéro étranger,
  « Vouliez-vous dire … ? », nom, mot de passe. Ils ne changent pas.

## Comportement attendu

### Les quatre écrans de connexion

1. **Même mise en page** pour le site (`/compte`), la console restaurant (`/login`), la console admin
   (`/login`) et l'application livreur (son écran de connexion) :
   - **sur ordinateur** (dès 905 px), deux panneaux : à gauche une **photo d'un plat**, avec une phrase ; à
     droite, sur fond blanc, le titre de l'écran (« Mon compte », « Restaurant », « Admin », « Livreur ») et
     le formulaire. Sur le site, la barre du site reste au-dessus ; sur les consoles et l'application, le
     logo est en haut du panneau blanc ;
   - **sur téléphone et tablette**, le logo (ou la barre du site) au-dessus du formulaire, en pleine
     largeur, sans photo.
2. **La photo** : un plat, sous une licence libre qui permet un usage commercial, choisie par l'utilisateur
   parmi celles que l'agent lui montre ; la même sur les quatre écrans.
3. **Ligne d'aide** sous le formulaire : « Besoin d'aide ? Écrivez-nous sur WhatsApp » et le numéro de
   DJAFAT (66 86 89 73 aujourd'hui), qui ouvre WhatsApp. Sur le site, la console restaurant et
   l'application livreur ; **pas sur la console admin**.
4. **Plus d'émojis** sur ces écrans : le bouton du mot de passe et les types de compte prennent des icônes
   dessinées (FEAT-025).

### Les erreurs, pendant la saisie

5. Pas de message pendant la première saisie d'un champ. Un champ est vérifié **quand on le quitte**. Une
   fois un message affiché, le champ est revérifié **à chaque touche** : le message disparaît dès que c'est
   corrigé.
6. À l'envoi, tout est vérifié et le focus va au premier problème. Un formulaire de **plus de 3 champs**
   montre aussi, en haut, la liste des problèmes (« 2 points à corriger »), chacun un lien vers son champ.
7. Chaque message est sous son champ, avec une **icône et du texte** (jamais la couleur seule), lié au champ
   et lu par un lecteur d'écran. Les messages sont ceux d'aujourd'hui ; une erreur du serveur va sur son
   champ, comme aujourd'hui.

### Les aides à la saisie

8. **Code à 6 chiffres** : six cases, avec un seul champ derrière (le téléphone propose le code reçu, le
   collage marche). Le code part tout seul au sixième chiffre ; « Vérifier » reste. « Renvoyer le code »
   attend 60 s avec le temps affiché (comme aujourd'hui) ; « Modifier l'adresse » (ou « Modifier le
   numéro ») revient au champ. Le code de la double authentification de la console admin (« Confirmez avec
   votre code ») prend les mêmes cases.
9. **Mot de passe** : un œil dessiné pour l'afficher ; pour un nouveau mot de passe, les règles se cochent
   en vert pendant la saisie ; un avertissement quand les majuscules sont verrouillées ; la confirmation est
   vérifiée en quittant son champ.
10. **Numéro de téléphone** : « +235 » devant (comme aujourd'hui), les chiffres groupés pendant la saisie
    (« 66 12 34 56 »), le clavier numérique sur téléphone ; un numéro collé avec « +235 » ou « 00235 » est
    accepté. Les numéros étrangers suivent FEAT-024.

### L'inscription

11. « Quel compte voulez-vous créer ? » : trois cartes avec une icône dessinée — Client, Livreur, Restaurant.
12. **Livreur et restaurant : en trois étapes**, « Étape 1 sur 3 » (le type), « Étape 2 sur 3 » (vous : nom,
    numéro, e-mail, mot de passe), « Étape 3 sur 3 » (votre véhicule, votre quartier, votre date de
    naissance et les conditions ; ou votre restaurant, son quartier et les conditions). En revenant en
    arrière, ce qui a été saisi reste. Le client garde son formulaire d'une page après le choix du type.
13. Puis, comme aujourd'hui : le code reçu par e-mail, l'étape WhatsApp d'un numéro étranger, et pour un
    livreur ou un restaurant l'écran « Et maintenant ? ».

### Les transitions

14. Chaque étape (mot de passe, code, fin ; étapes de l'inscription) arrive en glissant, en 0,2 s ; les
    messages apparaissent en fondu ; le bouton montre qu'il attend ; une coche verte quand le compte est
    créé. Rien ne bouge quand l'appareil demande moins d'animations.

## Périmètre et exclusions

- **Dans le périmètre** :
  - le site, `/compte` : « Se connecter » (e-mail et mot de passe, code par e-mail, WhatsApp ou SMS, nouvel
    appareil, mot de passe oublié) et « Créer un compte » (client, livreur, restaurant, code, étape WhatsApp,
    « Et maintenant ? ») ;
  - les écrans `/login` des consoles admin et restaurant, toutes leurs vues ;
  - l'écran de connexion de l'application livreur, toutes ses vues ;
  - le code de la double authentification de la console admin ;
  - les aides (cases du code, mot de passe, numéro) et la règle des erreurs, pour ces formulaires ;
  - la photo et la ligne d'aide.
- **Hors périmètre** :
  - tout changement du backend : les besoins sont dans la liste ci-dessous, pour le propriétaire du dépôt ;
  - l'application client Expo (phase 7) ;
  - les autres formulaires (adresses, profil, menu, papiers, courses, console admin), qui prendront la même
    règle dans leur phase ;
  - l'inscription dans l'application livreur : elle reste sur le site (FEAT-022) ;
  - de nouveaux moyens de connexion ; l'arabe ; le thème sombre.

## Critères d'acceptation

- **FEAT-029-AC01** — Les quatre écrans de connexion ont la même mise en page : dès 905 px, la photo à gauche
  et le formulaire à droite sur fond blanc ; sous 905 px, le logo (ou la barre du site) au-dessus du
  formulaire en pleine largeur, sans photo.
- **FEAT-029-AC02** — La ligne d'aide, avec le numéro WhatsApp de DJAFAT, est sous le formulaire du site, de
  la console restaurant et de l'application livreur, et ouvre WhatsApp ; elle n'est pas sur la console
  admin ; sans numéro configuré, elle n'apparaît pas.
- **FEAT-029-AC03** — Aucun émoji sur ces écrans : le bouton du mot de passe et les types de compte ont des
  icônes dessinées.
- **FEAT-029-AC04** — Aucun message pendant la première saisie d'un champ ; un message apparaît quand on
  quitte un champ mal rempli ; il disparaît à la touche qui corrige le champ.
- **FEAT-029-AC05** — À l'envoi, tout est vérifié et le focus va au premier problème ; un formulaire de plus
  de 3 champs montre en haut la liste des problèmes, chacun un lien vers son champ.
- **FEAT-029-AC06** — Chaque message est sous son champ, avec une icône et du texte, lié au champ et lu par
  un lecteur d'écran ; les messages restent ceux d'aujourd'hui ; une erreur du serveur va sur son champ.
- **FEAT-029-AC07** — Le code se saisit dans six cases portées par un seul champ (remplissage automatique,
  collage) ; il part au sixième chiffre ; « Renvoyer le code » montre le temps qui reste ; « Modifier
  l'adresse » revient au champ ; la double authentification de la console admin prend les mêmes cases.
- **FEAT-029-AC08** — Pour un nouveau mot de passe, les règles se cochent pendant la saisie ; un
  avertissement dit que les majuscules sont verrouillées ; la confirmation est vérifiée en quittant son
  champ ; un œil dessiné affiche le mot de passe.
- **FEAT-029-AC09** — Le numéro se groupe pendant la saisie (« 66 12 34 56 ») ; le clavier numérique
  s'ouvre sur téléphone ; un numéro collé avec « +235 » ou « 00235 » est accepté.
- **FEAT-029-AC10** — Trois cartes avec icône pour le type de compte ; l'inscription d'un livreur ou d'un
  restaurant en trois étapes, « Étape N sur 3 » ; ce qui a été saisi reste en revenant en arrière.
- **FEAT-029-AC11** — Les étapes arrivent en glissant (0,2 s), les messages en fondu, une coche verte quand
  le compte est créé ; aucune animation quand l'appareil en demande moins.
- **FEAT-029-AC12** — Aucune page plus large que la fenêtre aux 7 tailles d'essai ; tout se remplit et
  s'envoie au clavier ; chaque champ, case et bouton a un nom lu par un lecteur d'écran.
- **FEAT-029-AC13** — Interfaces seulement : aucun fichier de `apps/api`, `apps/worker` ni `packages/core`,
  aucune migration.

## Dépendances et contraintes

- **Interfaces seulement** depuis le 2026-12-04 : les routes `/auth/*` d'aujourd'hui, inchangées.
- **Règles partagées** : celles de `@djafat/sdk` (numéro, e-mail, nom, mot de passe) et leurs messages ne
  changent pas ; seuls le moment où ils s'affichent et leur présentation changent. Le serveur vérifie
  toujours de son côté.
- **L'application livreur** est une application Expo (React Native) : mêmes règles, ses propres composants.
- **Le numéro de la ligne d'aide** vient du réglage `NEXT_PUBLIC_DJAFAT_ORDER_NUMBER` du site (FEAT-017) ;
  la console restaurant et l'application livreur le reçoivent à leur construction (`infra/deploy`, réglage
  de déploiement, pas de backend). Quand la page « Paramètres » de l'admin saura le donner (FEAT-030), il
  pourra venir de là.
- **La photo** : sa licence permet un usage commercial sans achat ; elle est gardée dans le dépôt avec sa
  source et sa licence.
- **Ce que l'API ne fait pas encore** (liste pour le propriétaire, aucun n'empêche cette feature) :
  1. le temps d'attente dans les refus « trop de demandes » et « trop de tentatives » (aujourd'hui l'écran
     dit un temps fixe : « Réessayez dans 15 minutes ») ;
  2. le nombre d'essais qui restent après un code faux.

## Questions ouvertes

Propositions faites avec les maquettes ; elles valent décision faute d'objection à la confirmation :

- La photo : la n° 4, choisie le 2026-12-06 parmi les quatre montrées (FEAT-029-Q01).
- En revenant de l'étape 3 à l'étape 2, les mots de passe restent dans la page (rien n'est enregistré
  ailleurs). Revenir au choix du type garde aussi tout, comme aujourd'hui (FEAT-029-Q09).
- Sur téléphone, le bouton principal suit le formulaire ; le navigateur fait défiler le champ en cours
  au-dessus du clavier.

## Références visuelles

| ID             | Source                                          | Objet                           | Nature  | Écran / route / état                                                          | Viewport                        | Annotations                                                                                       | Critères                          | Autorité    |
| -------------- | ----------------------------------------------- | ------------------------------- | ------- | ----------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------- | ----------- |
| FEAT-029-VIS01 | assets/connexion-actuel-ordinateur.png          | capture du 2026-12-06 (0.34.0)  | actuel  | site `/compte`, « Se connecter »                                              | 1366×768 (ordinateur)           | une colonne étroite au milieu d'une page grise ; « 👁 Afficher »                                  | FEAT-029-AC01, AC03               | contextuel  |
| FEAT-029-VIS02 | assets/connexion-actuel-telephone.png           | capture du 2026-12-06 (0.34.0)  | actuel  | site `/compte`, « Se connecter »                                              | 390×844 (mobile)                | pas de ligne d'aide                                                                               | FEAT-029-AC01, AC02               | contextuel  |
| FEAT-029-VIS03 | assets/inscription-actuel-erreurs-telephone.png | capture du 2026-12-06 (0.34.0)  | actuel  | site, inscription d'un livreur après « Créer mon compte », champs mal remplis | 390×1535 (mobile, page entière) | huit messages rouges d'un coup, sans icône ; un seul long formulaire                              | FEAT-029-AC04 à AC06, AC10        | contextuel  |
| FEAT-029-VIS04 | assets/consoles-actuel.png                      | captures du 2026-12-06 (0.34.0) | actuel  | console admin `/login` ; console restaurant `/login` ; application livreur    | 1366×768 ; 390×844 ; 390×844    | carte centrée ; pas de photo ; « 👁 Afficher »                                                    | FEAT-029-AC01                     | contextuel  |
| FEAT-029-VIS05 | assets/connexion-attendu-ordinateur.png         | maquette, photo choisie (n° 4)  | attendu | site `/compte`, « Se connecter »                                              | 1366×768 (ordinateur)           | photo n° 4 choisie par l'utilisateur ; ligne d'aide en bas                                        | FEAT-029-AC01 à AC03              | faisant-foi |
| FEAT-029-VIS06 | assets/connexion-attendu-telephone.png          | maquettes                       | attendu | site : « Se connecter » ; « Créer un compte », étape 1 ; le code              | 390×844 (mobile)                | trois cartes avec icône ; six cases ; « Renvoyer le code dans 0:42 »                              | FEAT-029-AC01 à AC03, AC07, AC10  | faisant-foi |
| FEAT-029-VIS07 | assets/inscription-attendu-erreurs.png          | maquettes                       | attendu | site, livreur : étape 2 pendant la saisie ; étape 3 à l'envoi                 | 390×1010 ; 390×900 (mobile)     | message avec icône sous le champ quitté ; liste des règles ; majuscules ; « 2 points à corriger » | FEAT-029-AC04 à AC06, AC08 à AC10 | faisant-foi |
| FEAT-029-VIS08 | assets/consoles-attendu.png                     | maquettes                       | attendu | console admin `/login` ; console restaurant `/login` ; application livreur    | 1366×768 ; 390×844 ; 390×844    | admin sans ligne d'aide                                                                           | FEAT-029-AC01 à AC03              | faisant-foi |
