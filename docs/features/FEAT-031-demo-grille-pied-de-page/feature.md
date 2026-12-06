---
id: FEAT-031
title: Démo avec de vraies photos de plats, quatre restaurants par ligne, un pied de page de cinq liens
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir du message de l'utilisateur (en
anglais, dicté) du 2026-12-06, envoyé pendant la construction de FEAT-029 et
FEAT-030, avec une capture du pied de page de GitHub en exemple.

Message d'origine (extraits) :
- « from different nice pictures that you have. Even for the test of the
  restaurant that we have them, I think 4 of them, or even there are more, but
  just be with 4 of them, and use those images with nice food as typical
  example, and put them even in the database so that it will be like real. We
  are just still in development, so there is no problem even with deployment
  with some type 2 or 3 kind of food that they used to offer their categories,
  so that it will be like fully tested well. But from your side, just to add
  those pictures, information of the food and others. »
- « And as well, on the laptop, make the food to be like the restaurant that
  are visible, or the category to be like 4 of them to be on the same line, not
  2 and then 2 down. It's not nice. On the phone, it will be based on the size
  of the phone, whether they can be 2 or 3 or 4 is based on the size of the
  screen. »
- « And as well, for the footer of the page, I will give you an example of that
  footer that you are going to use. It's better to do not have many links down.
  The only links, it will be just for like confidentiality, term of use,
  accessibility, about us, and only contact us. I will show you how it will be
  like the one for the GitHub that we have. And as you see, no need for more
  information down in the footer, as we are going to use the same app in mobile
  app, so many footers, it will not be nice. Yeah, as later on we are going to
  use PWA with those Expo and others to be as mobile applications »
- « So without pushing and committing the one that you have to finish with
  that also all, and after finishing all, you are going to commit, push and
  merge as well as once. » — puis « continue ».

L'utilisateur a demandé de continuer sans nouvelle série de questions ; les
choix que son message ne tranche pas sont dans « Questions ouvertes », comme
propositions, et lui sont rapportés avec la livraison.
-->

# FEAT-031 — Démo avec de vraies photos, quatre restaurants par ligne, pied de page de cinq liens

## Objectif utilisateur

Que le site de démonstration ressemble au vrai service : des restaurants et des plats avec de belles photos et des
descriptions, quatre restaurants par ligne sur un ordinateur, et un pied de page court, qui conviendra aussi à
l'application sur téléphone.

Aujourd'hui (0.34.0, captures du 2026-12-06) :

- Les quatre restaurants visibles de la démonstration et leurs plats ont des images grises de `placehold.co` avec
  leur nom écrit dessus (`apps/api/prisma/seed.ts`) ; Snack Rapide n'a qu'un plat dans une catégorie.
- L'accueil sépare « Ouverts maintenant » et « Fermés pour le moment » : sur un ordinateur, deux rangées à moitié
  vides (3 puis 1, ou 2 puis 2 selon l'heure) ; sur un téléphone, une seule colonne.
- Le pied de page a le logo, une phrase, trois colonnes de liens (dont trois « Bientôt ») et une ligne de droits.

## Comportement attendu

1. **Photos de démonstration** : les quatre restaurants visibles (Chez Fatimé, Le Sahel Grill, Pizza N'Djam, Snack
   Rapide) ont une photo de couverture et un logo tirés de vraies photos de plats, libres de droits ; chacun de leurs
   plats a sa photo. Elles sont enregistrées dans la base de démonstration (les données d'essai).
2. **Deux ou trois sortes de plats** par restaurant, avec leurs catégories : Chez Fatimé gagne le poisson braisé ;
   Snack Rapide gagne un shawarma et une catégorie « Boissons » (jus d'orange). Chaque plat a une description.
3. **La grille des restaurants** : quatre par ligne sur un ordinateur ; sur un téléphone ou une tablette, deux,
   trois ou quatre selon la largeur. À l'accueil, tous les restaurants dans une seule grille (les ouverts d'abord).
4. **Le pied de page** : cinq liens seulement, centrés, comme celui de GitHub — Confidentialité, Conditions
   d'utilisation, Accessibilité, À propos, Contact. Rien d'autre.
5. Chaque lien ouvre sa page.

## Périmètre et exclusions

- **Dans le périmètre** : les données de démonstration des quatre restaurants visibles (photos, plats,
  descriptions) ; la grille des restaurants (accueil et `/restaurants`) ; le pied de page du site ; les pages
  « Confidentialité », « Accessibilité », « À propos » et « Contact ».
- **Hors périmètre** : le restaurant suspendu des essais (`le-palace-ferme`, jamais visible) ; les photos réelles
  des restaurants, qu'ils envoient eux-mêmes (FEAT-022) ; les applications Expo et leur version PWA (plus tard) ;
  les consoles.

## Critères d'acceptation

- **FEAT-031-AC01** — Les quatre restaurants visibles de la démonstration et tous leurs plats ont une vraie photo
  libre de droits (aucune image `placehold.co`), affichée par le site.
- **FEAT-031-AC02** — Chacun de ces restaurants propose au moins deux plats, rangés dans leurs catégories, chacun
  avec sa description ; une base déjà remplie reçoit les photos et les nouveaux plats sans perdre une photo
  envoyée par un restaurant.
- **FEAT-031-AC03** — La grille des restaurants montre quatre restaurants par ligne dès 905 px, trois dès 600 px,
  deux dès 360 px ; l'accueil les met tous dans une seule grille, les ouverts d'abord, un restaurant fermé gardant
  son badge.
- **FEAT-031-AC04** — Le pied de page ne contient que cinq liens : Confidentialité, Conditions d'utilisation,
  Accessibilité, À propos, Contact.
- **FEAT-031-AC05** — Chacun des cinq liens ouvre sa page ; aucune page plus large que la fenêtre aux 7 tailles
  d'essai.

## Dépendances et contraintes

- **Données d'essai** : `apps/api/prisma/seed.ts` — des données seulement, à la demande de l'utilisateur (« put
  them even in the database ») ; aucune logique du serveur ne change. Le site affiche les photos par `next/image`,
  qui doit accepter leur hôte.
- **Licences** : photos du WordPress Photo Directory, licence CC0 (usage commercial permis, sans crédit
  obligatoire), servies par son CDN (`pd.w.org`), comme les images d'essai l'étaient par `placehold.co`.
- **Le pied de page** ne garde plus « Devenir livreur » et « Devenir restaurant » : la page « À propos » les donne.

## Questions ouvertes

Propositions de l'agent, rapportées à l'utilisateur avec la livraison :

- Les photos sont choisies par l'agent parmi des photos CC0 de plats proches de ceux de N'Djamena (poulet braisé,
  poisson braisé, brochettes, pizzas, shawarma, jus).
- Les textes de « Confidentialité », « Accessibilité », « À propos » et « Contact » sont provisoires, comme ceux des
  « Conditions d'utilisation » : à compléter par DJAFAT avant l'ouverture.
- Le pied de page reste clair, comme le reste du site (pas de thème sombre, décision D6).
- Sur les plus petits téléphones (moins de 360 px), une seule colonne.

## Références visuelles

| ID             | Source                               | Objet                                      | Nature      | Écran / route / état | Viewport              | Annotations                                                                           | Critères                  | Autorité   |
| -------------- | ------------------------------------ | ------------------------------------------ | ----------- | -------------------- | --------------------- | ------------------------------------------------------------------------------------- | ------------------------- | ---------- |
| FEAT-031-VIS01 | assets/accueil-actuel-ordinateur.png | capture du 2026-12-06 (0.34.0)             | actuel      | `/`, page entière    | 1366×768 (ordinateur) | images grises ; « Ouverts maintenant » 3, puis « Fermés » 1 ; pied de page à colonnes | FEAT-031-AC01, AC03, AC04 | contextuel |
| FEAT-031-VIS02 | assets/accueil-actuel-telephone.png  | capture du 2026-12-06 (0.34.0)             | actuel      | `/`, page entière    | 390×844 (mobile)      | une seule colonne                                                                     | FEAT-031-AC03             | contextuel |
| FEAT-031-VIS03 | assets/pied-de-page-inspiration.jpg  | capture envoyée par l'utilisateur (GitHub) | inspiration | pied de page         | téléphone             | des liens centrés, rien d'autre                                                       | FEAT-031-AC04             | contextuel |
