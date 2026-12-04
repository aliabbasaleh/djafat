---
id: FEAT-025
title: Refonte de l'interface, phase 0 — le logo et l'icône de djafat/ partout, les couleurs du logo, une vraie police et des icônes dessinées
status: in-progress
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur du
2026-11-29 (en anglais, dictés) et de ses réponses aux questions à choix du
même jour. C'est la phase 0 du plan de refonte UI/UX du même jour (les phases
sont dans docs/ROADMAP.md, « Phase 1 »). Confirmée par l'utilisateur le
2026-11-29, spécifiée puis implémentée (progress.md).

Lecture de la dictée : « JAFAT » désigne le dossier djafat/ ; « connection
icon », le bouton « Connexion » devenu « Compte » ; « card », le panier.

Messages d'origine :
« Now I want you to work on the UI, UX, the system supposed to be very modern,
professional, and use all the engineering UI UX principle that people can have
and how the system will be adapting to the above system resolution as
responsiveness, the screen, if it is phone or laptop, and even their size. As
well as use that in the folder called JAFAT, inside the main folder there is a
folder called JAFAT. There is a logo and icon. They are the new one, so you
have to update the system based on them also. So make a clear plan to make all
of that, as well as the navigation bar. You see there is only connection icon,
it's not even like count. It's not even nice, so you must find all the nice
possible items as even having in the top a small search, as well as the card.
If you have a card and you're adding, so all the scenarios you have to
investigate well and to make a clear plan so that we can follow it to the UI
UX from the landing page, sign in, sign up, as well as when you open the
portal. Based on all the portal as normal customers, deliverers, admin, also
restaurant, and everything. »

« And as you are working with UI UX, do not forget also about taking
consideration of input validation, some other circumstances. So you have to be
very smart, intelligent and understand all the needs requirement. »

« And for the logo and the icons, as we have them already, no need to create
another one. You can just call them from that folder and they will be
appearing as they are. No need to modify or to change anything about that icon
or logo. »

Réponses du 2026-11-29 aux questions posées après le plan :
- « Button colour » → « Navy text on logo orange » (cette phase, FEAT-025-Q03) ;
- « Phone header » → « Everything in the top bar » (phase 1) ;
- « Guest cart » → « Yes, sign in at checkout » (phases 1 et 2) ;
- « Payment step » → « On the checkout page » (phase 2).
Le plan annonçait deux choix par défaut « sauf objection » : la police Plus
Jakarta Sans et pas de thème sombre ; l'utilisateur a répondu « go »
(FEAT-025-Q04, Q05). Les décisions des phases 1 et 2 seront transcrites dans
leurs propres features.

Confirmation (2026-11-29) : « Yes, continue with specs » à la question « Does it
match what you want? », maquettes FEAT-025-VIS06 et VIS07 comprises ; « With
their screens » pour la police et les icônes des applications Expo
(FEAT-025-Q06).
-->

# FEAT-025 — Refonte de l'interface, phase 0 : logo, couleurs, police, icônes

## Objectif utilisateur

Clients, restaurateurs, livreurs et équipe DJAFAT voient partout la nouvelle identité : le logo et
l'icône du dossier `djafat/`, tels quels, et des couleurs tirées du logo, avec la même police et les
mêmes icônes sur tous les appareils. Le tout reste lisible sur un téléphone d'entrée de gamme en
plein soleil comme sur un ordinateur. Cette phase pose la base des suivantes du plan de refonte
(navigation, commande, connexion, consoles, application livreur).

## Comportement attendu

1. **Le logo.** `djafat/logo.png` remplace le mot « DJAFAT » écrit en texte :

   - dans l'en-tête de toutes les pages et dans le pied de page du site client ;
   - dans l'en-tête des pages connectées des consoles restaurant et admin, suivi de leur nom en
     texte (« Restaurant », « Admin ») ;
   - en haut de la page « Mon compte » du site, de l'écran de connexion des deux consoles et de
     l'écran de connexion de l'application livreur (suivi de « Livreur »).

   Dans un en-tête, le logo mène à l'accueil de son application.

2. **Tel quel, appelé depuis `djafat/`.** Le logo et l'icône gardent leur dessin, leurs couleurs et
   leurs proportions. Les deux fichiers ont un fond blanc : ils sont toujours posés sur du blanc,
   donc l'en-tête reste blanc et le pied de page du site passe sur fond blanc. Les applications
   lisent les fichiers de `djafat/`, et aucune copie retouchée n'entre dans le dépôt. Remplacer un
   fichier dans ce dossier change toutes les applications à leur prochaine construction. Pour la
   vitesse, le navigateur reçoit une version réduite du même dessin, à la taille où il est affiché
   (`logo.png` pèse 1,15 Mo).
3. **L'icône.** `djafat/icon.png` devient l'icône d'onglet du site client, des deux consoles et de
   l'application livreur dans le navigateur. C'est aussi l'icône et l'image de l'écran de démarrage
   (sur fond blanc) des applications Expo client et livreur. Les anciennes icônes « D »
   disparaissent du dépôt.
4. **Les couleurs du logo.** Les couleurs de l'interface :

   - orange `#FD6901` et bleu marine `#051C3C`, relevés dans les fichiers ;
   - orange foncé `#C44A00` pour du texte orange sur blanc ;
   - orange très clair `#FFF1E7` pour un élément choisi ;
   - des gris teintés de bleu pour les fonds, les textes secondaires et les bordures ;
   - des couleurs d'état (succès, avertissement, erreur, information) qui ne reprennent jamais
     l'orange de la marque.

   L'orange-rouge `#E8531B`, le vert `#0E7C66` et le fond crème disparaissent. La barre du
   navigateur mobile prend le blanc de l'en-tête.

5. **Boutons, liens et focus.** Les boutons principaux ont un texte bleu marine sur l'orange du
   logo. Les boutons secondaires sont bleu marine sur blanc, avec une bordure. Les liens sont orange
   foncé et soulignés. Le contour de focus est bleu marine et bien visible.
6. **Une lisibilité vérifiée.** Chaque texte atteint au moins 4,5:1 contre son fond. Chaque bordure
   de champ, icône seule ou contour de focus atteint au moins 3:1. Un test automatique le vérifie
   sur toutes les paires de couleurs définies. Les trois paires trop faibles d'aujourd'hui sont
   corrigées : le texte blanc des boutons sur `#E8531B` (3,69:1), le texte gris `#8A8078` (3,86:1)
   et la bordure des champs `#D2C6B4` (1,68:1).
7. **Une vraie police.** Le site client et les deux consoles affichent le texte en Plus Jakarta Sans,
   servie par l'application elle-même, sans que le texte saute pendant le chargement, accents
   français compris. Le texte courant passe de 15 à 16 px ; les prix, heures et codes ont des
   chiffres alignés.
8. **Des icônes dessinées.** Dans les composants communs (`@djafat/ui`) et la structure des pages
   des trois applications Next.js, les emoji qui servent d'icônes sont remplacés par des icônes SVG
   d'un seul jeu (Lucide). La structure des pages comprend l'en-tête, la barre d'onglets du bas, le
   pied de page et le bouton « Compte » ou du profil.

   - Une icône décorative est cachée aux lecteurs d'écran.
   - Une icône seule dans un bouton porte un nom accessible.
   - Les emoji des formules amicales restent (« Bonjour, Awa 👋 »).

   Les autres écrans changent leurs icônes avec leur phase, grâce au composant créé ici.

9. **Une galerie.** Une page, visible seulement en développement, montre :

   - les couleurs avec leur contraste ;
   - l'échelle de texte et les icônes ;
   - les boutons et les champs (normal, focus, erreur) ;
   - le logo à ses tailles.

   Elle sert aux vérifications visuelles des phases suivantes.

10. **Rien d'autre ne bouge.** Les pages, les menus, les textes et les parcours restent les mêmes :
    la navigation change en phase 1. Le logo ne rend aucune page plus large que la fenêtre.

## Périmètre et exclusions

- Dans le périmètre :
  - le site client, les consoles restaurant et admin et l'application livreur dans le navigateur :
    logo, icône d'onglet, couleurs ;
  - pour les trois applications Next.js, la police et les icônes des composants communs et de la
    structure des pages ;
  - les applications Expo client et livreur : icône, écran de démarrage et couleurs (jetons
    partagés) ;
  - les jetons de `packages/tokens`, le test de contraste, les composants du logo et des icônes dans
    `packages/ui`, la galerie.
- Hors périmètre :
  - les fichiers de `djafat/` eux-mêmes : aucune modification, aucune nouvelle version ;
  - la navigation (recherche, panier avec son compteur, notifications, onglets « Commandes » et
    « Compte », menus des consoles) : phase 1 ;
  - les parcours de commande (phase 2), la mise en page des écrans de connexion et le contrôle des
    saisies (phase 3), les écrans des consoles (phases 4 et 6) et ceux de l'application livreur
    (phase 5) ;
  - la police et les icônes des applications Expo : avec leurs écrans, en phase 5 pour le livreur et
    en phase 7 pour le client (FEAT-025-Q06) ;
  - l'image d'aperçu des liens partagés (WhatsApp, Facebook) et le logo dans les e-mails
    (FEAT-025-Q08) ;
  - le thème sombre (FEAT-025-Q05) et l'arabe (V2). Les nouvelles règles CSS utilisent pourtant déjà
    les propriétés logiques (début et fin plutôt que gauche et droite).

## Critères d'acceptation

- **FEAT-025-AC01** — Le logo `djafat/logo.png` s'affiche à la place du mot « DJAFAT » écrit en
  texte : en-tête de toutes les pages et pied de page du site client ; en-tête des pages connectées
  des consoles restaurant et admin, suivi de « Restaurant » ou « Admin » ; haut de la page « Mon
  compte », de l'écran de connexion des deux consoles et de celui de l'application livreur, suivi de
  « Livreur ». Dans un en-tête, il mène à l'accueil de son application, avec le nom accessible
  « DJAFAT — accueil ».
- **FEAT-025-AC02** — Le logo et l'icône ont le même dessin, les mêmes couleurs et les mêmes
  proportions que dans `djafat/`, toujours sur fond blanc. Le logo ne fait jamais moins de 24 px de
  haut et l'icône jamais moins de 16 px. Aucune copie du logo ni de l'icône n'est ajoutée au dépôt :
  les applications lisent les fichiers de `djafat/`, et remplacer un de ces fichiers change toutes
  les applications à leur prochaine construction.
- **FEAT-025-AC03** — `djafat/icon.png` est l'icône d'onglet du site client, des consoles restaurant
  et admin et de l'application livreur dans le navigateur. C'est l'icône et l'image de démarrage
  (fond blanc) des applications Expo client et livreur. Les fichiers
  `apps/web/src/app/icon.png`, `apps/admin/src/app/icon.png` et `apps/restaurant/src/app/icon.png`
  ne sont plus dans le dépôt.
- **FEAT-025-AC04** — Les couleurs de l'interface viennent du logo : orange `#FD6901`, bleu marine
  `#051C3C`, orange foncé `#C44A00` pour le texte orange sur blanc. `#E8531B` et `#0E7C66`
  n'apparaissent plus dans les applications, ni dans les jetons ni écrits en dur. La barre du
  navigateur mobile est blanche.
- **FEAT-025-AC05** — Les boutons principaux ont un texte bleu marine sur l'orange du logo
  (5,81:1). Les boutons secondaires sont bleu marine sur blanc, et les liens orange foncé. Un
  contour de focus bleu marine apparaît sur chaque élément atteint au clavier.
- **FEAT-025-AC06** — Un test automatique calcule le contraste de chaque paire couleur de texte /
  fond définie dans les jetons (au moins 4,5:1), et de chaque bordure de champ, icône et contour de
  focus contre son fond (au moins 3:1). Il échoue si une paire passe sous son seuil. Il passe, y
  compris pour les trois paires trop faibles d'aujourd'hui (texte des boutons, texte gris, bordure
  des champs).
- **FEAT-025-AC07** — Le site client et les consoles restaurant et admin affichent leur texte en
  Plus Jakarta Sans. Le navigateur ne demande la police à aucun autre site, le texte ne saute pas
  pendant le chargement, et les accents français s'affichent dans cette police. Le texte courant
  fait 16 px, et les prix, heures et codes ont des chiffres alignés.
- **FEAT-025-AC08** — Dans `@djafat/ui` et dans la structure des pages des trois applications
  Next.js (en-tête, barre d'onglets, pied de page, bouton « Compte » ou du profil), aucun emoji ne
  sert d'icône. Une icône SVG d'un seul jeu le remplace, cachée aux lecteurs d'écran quand elle est
  décorative, avec un nom accessible quand elle est seule dans un bouton. Les emoji des formules
  amicales restent.
- **FEAT-025-AC09** — Une page de galerie, en développement, montre les couleurs avec leur
  contraste, l'échelle de texte, les icônes, les boutons, les champs (normal, focus, erreur) et le
  logo à ses tailles. Une construction de production répond 404 à son adresse.
- **FEAT-025-AC10** — Rien d'autre ne change : mêmes pages, mêmes menus, mêmes textes, mêmes
  parcours. Aux 7 tailles d'essai (320, 360, 390, 768, 1024, 1366 et 1920 px de large), le logo ne
  rend aucune page plus large que la fenêtre, et des captures avant/après de chaque écran modifié
  sont rangées dans `assets/`. Le débordement connu de la console admin à 1366 px vient de son menu
  et relève de la phase 1.

## Dépendances et contraintes

- **Consigne de l'utilisateur (2026-11-29)** : le logo et l'icône de `djafat/` sont utilisés tels
  quels, appelés depuis ce dossier ; aucun nouveau fichier, aucune retouche. Leur fond blanc impose
  des surfaces blanches.
- **Décisions** (`clarifications.md`) : texte bleu marine sur orange pour les boutons (Q03), Plus
  Jakarta Sans (Q04), pas de thème sombre (Q05).
- **Plan de refonte** publié le 2026-11-29 (lien privé dans l'en-tête de ce fichier) : les phases 1
  à 7 s'appuient sur celle-ci.
- **Documents de conception** :
  - `docs/10` : jetons, jeu d'icônes Lucide, contraste vérifié en CI, propriétés CSS logiques ;
  - `docs/21` (Bloc 3) : `tokens.json` évolue « par ajouts seulement ». Cette feature change des
    valeurs à dessein et garde les noms des jetons. Le test qui fige les valeurs du Bloc 2
    (`packages/tokens/src/tokens.spec.ts` : `#E8531B`, `#C43D0C`, `#F3EDE4`) suit les nouvelles
    valeurs, parce que l'exigence change.
- **Couleurs écrites en dur** à remplacer par les jetons :
  - `apps/web/src/app/layout.tsx` (`themeColor`) ;
  - `apps/web/src/app/globals.css` (valeurs de repli des liens et du focus) ;
  - la ligne d'itinéraire de `apps/web/src/components/LiveMap.tsx` ;
  - le marqueur du livreur dans `apps/web/src/components/courier-rider-icon.ts`.
- **Applications et paquets** : `packages/tokens`, `packages/ui`, `apps/web`, `apps/admin`,
  `apps/restaurant`, `apps/courier`, `apps/mobile` (icône et démarrage seulement).
- **Nouvelles dépendances** :
  - `lucide-react` (licence ISC) ;
  - la police Plus Jakarta Sans (licence SIL OFL 1.1), rangée dans le dépôt et servie par les
    applications. La construction ne dépend pas d'Internet, et le navigateur des visiteurs ne
    contacte pas Google (FEAT-025-Q13).
- **Règles du README** : aucune n'est concernée (pas d'argent, pas de grand livre, pas de secret,
  aucun service payant).
- **Vérification** : captures avant/après aux 7 tailles, un vrai téléphone Android pour l'icône
  (FEAT-025-Q07).

## Questions ouvertes

- **FEAT-025-Q07** — Le masque rond d'Android coupe-t-il le bord du « D » de l'icône ? À vérifier sur
  un vrai téléphone. Si c'est le cas, la décision revient à l'utilisateur, car le fichier n'est
  jamais retouché.

Les autres points sont tranchés ou pris comme hypothèses dans `clarifications.md`, dont la police
et les icônes des applications Expo (FEAT-025-Q06, tranchée le 2026-11-29).

## Références visuelles

| ID             | Source                                     | Objet                          | Nature  | Écran / route / état                                               | Viewport           | Annotations                                                                                                                                                                         | Critères                                          | Autorité    |
| -------------- | ------------------------------------------ | ------------------------------ | ------- | ------------------------------------------------------------------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------- |
| FEAT-025-VIS01 | assets/accueil-actuel-mobile.png           | capture du 2026-11-29 (0.30.3) | actuel  | apps/web `/`, visiteur                                             | 390×844 (mobile)   | « DJAFAT » écrit en texte orange-rouge, pastille « 📍 N'Djamena », onglets en emoji ; le rond « N » est le badge de développement de Next.js                                        | FEAT-025-AC01, AC04, AC08                         | contextuel  |
| FEAT-025-VIS02 | assets/accueil-actuel-desktop.png          | capture du 2026-11-29 (0.30.3) | actuel  | apps/web `/`, visiteur                                             | 1366×768 (desktop) | mot écrit en texte, texte blanc sur `#E8531B` (3,69:1), police du système                                                                                                           | FEAT-025-AC01, AC05, AC07                         | contextuel  |
| FEAT-025-VIS03 | assets/admin-actuel-desktop.png            | capture du 2026-11-29 (0.30.3) | actuel  | apps/admin `/admin`, admin connecté                                | 1366×768 (desktop) | « DJAFAT Admin » écrit en texte ; le menu qui déborde relève de la phase 1                                                                                                          | FEAT-025-AC01                                     | contextuel  |
| FEAT-025-VIS04 | assets/compte-actuel-mobile.png            | capture du 2026-11-29 (0.30.3) | actuel  | apps/web `/compte`, « Se connecter »                               | 390×844 (mobile)   | aucun logo au-dessus du formulaire, bordures de champ pâles (1,68:1), œil en emoji                                                                                                  | FEAT-025-AC01, AC06                               | contextuel  |
| FEAT-025-VIS05 | assets/livreur-connexion-actuel-mobile.png | capture du 2026-11-29 (0.30.3) | actuel  | apps/courier `/login` (navigateur)                                 | 390×844 (mobile)   | « DJAFAT Livreur » écrit en texte                                                                                                                                                   | FEAT-025-AC01                                     | contextuel  |
| FEAT-025-VIS06 | assets/fondations-attendu-mobile.png       | maquette                       | attendu | apps/web `/` ; en-têtes des consoles ; connexion livreur ; galerie | 390 (mobile)       | logo de `djafat/` sur blanc, couleurs du logo, Plus Jakarta Sans, icônes SVG, bouton bleu marine sur orange, focus bleu marine, champ en erreur ; mise en page d'aujourd'hui gardée | FEAT-025-AC01, AC02, AC04, AC05, AC07, AC08       | faisant-foi |
| FEAT-025-VIS07 | assets/fondations-attendu-desktop.png      | maquette                       | attendu | mêmes écrans                                                       | 1366 (desktop)     | mêmes points ; logo de 32 px de haut dans l'en-tête, nom de la console à droite du logo, icône d'onglet `djafat/icon.png`                                                           | FEAT-025-AC01, AC02, AC03, AC04, AC05, AC07, AC08 | faisant-foi |
