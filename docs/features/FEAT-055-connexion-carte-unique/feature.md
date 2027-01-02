---
id: FEAT-055
title: Une seule carte pour se connecter et s'inscrire, sur les quatre portails
status: ready
type: change
ui: yes
---

<!-- Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais, 2027-01-02), écrits pendant ses essais en local. -->

# FEAT-055 — La connexion et l'inscription

## Objectif utilisateur

Un client, un livreur, un restaurant ou un membre de l'équipe ouvre une page moderne et calme, qui porte la marque de DJAFAT et rien
d'autre, et trouve le même dessin d'un portail à l'autre.

## Demande de l'utilisateur

« the way the sign in used to appear to the users or sign up used to appear, they are not much well, like the design is not that well
modern and also smooth and so on. So, and even the image of the food, I have thinking the food is not necessary to put it there. It's
like advertising one food and leaving others food. As a company of delivery, usually we're supposed to put just on our own mark, and
maybe there will be a card well designed. It will be in the middle of the page, the well for those people for laptop, but for tablet and
phone, I think it will be just as nice as it is. So no need for that food. And make sure all the portal they will be having the similar
design for the sign in and sign up, exactly the same. »

Puis : « only the sign in and sign up pages ».

Après avoir essayé une maquette cliquable, il a choisi : le fond bleu marine avec la route orange, la carte seule sur la page du client,
et le bouton WhatsApp gardé en gris.

## Comportement attendu

1. La photo du plat disparaît des quatre portails.
2. Sur un ordinateur, une carte blanche au milieu de la page, sur le bleu marine de la marque, la route d'une livraison derrière elle.
3. Sur une tablette et un téléphone, la même carte, simple, sans la route.
4. Le même dessin partout : logo, nom du portail, « Se connecter | Créer un compte », champs, boutons.

## Critères d'acceptation

- **FEAT-055-AC01** — Aucune photo de plat sur la connexion ni l'inscription ; la marque de DJAFAT seule.
- **FEAT-055-AC02** — La carte est au milieu de la page sur un ordinateur ; elle reste simple sur une tablette et un téléphone.
- **FEAT-055-AC03** — Les quatre portails ont le même dessin, aux mêmes places et aux mêmes tailles.
- **FEAT-055-AC04** — La page du client ne montre que la carte ; le logo ramène à l'accueil.
- **FEAT-055-AC05** — Rien de ce que ces pages faisaient n'est perdu : codes, mot de passe oublié, étapes, messages, textes à lire.
- **FEAT-055-AC06** — De 320 à 1920 px, rien ne dépasse de l'écran.

## Périmètre et exclusions

Les pages de connexion et d'inscription de `apps/web`, `apps/admin`, `apps/restaurant` et `apps/courier`, et leurs étapes ;
`packages/ui`. Hors périmètre : les autres pages ; le serveur ; l'application client Expo (phase 7).

## Dépendances et contraintes

Remplace la mise en page de FEAT-029 (deux panneaux et une photo). La marque vient de `djafat/`, telle quelle. Chaque portail ne nomme
que lui-même (FEAT-045-Q36).

## Questions ouvertes

Aucune : `clarifications.md`.

## Références visuelles

Captures d'exécution : `assets/exec-*.png`.

| ID             | Source                                  | Objet                                 | Nature  | Écran / route / état     | Viewport | Annotations                                    | Critères                     | Autorité    |
| -------------- | --------------------------------------- | ------------------------------------- | ------- | ------------------------ | -------- | ---------------------------------------------- | ---------------------------- | ----------- |
| FEAT-055-VIS01 | assets/actuel-site-connexion.png        | La connexion du client                | actuel  | apps/web `/compte`       | 1470×835 | la photo, le menu du site                      | FEAT-055-AC01, FEAT-055-AC04 | contextuel  |
| FEAT-055-VIS02 | assets/actuel-livreur-inscription.png   | L'inscription du livreur              | actuel  | apps/courier `/signup`   | 1470×835 | la photo sur la moitié de la page              | FEAT-055-AC01, FEAT-055-AC03 | contextuel  |
| FEAT-055-VIS03 | assets/attendu-maquette-bleu-marine.png | La maquette choisie par l'utilisateur | attendu | connexion et inscription | 1440×900 | la carte au milieu, la route, le choix en haut | FEAT-055-AC02, FEAT-055-AC03 | faisant-foi |
