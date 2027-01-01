---
id: FEAT-052
title: Des catégories avec leurs icônes, un accueil clair après l'inscription, l'application livreur à toutes les largeurs
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais, 2027-01-01), écrits pendant ses essais :
- la liste « Restaurant » et « Delivery » (l'adresse web d'une image, l'inscription, la page d'attente, l'application livreur en
  colonne de téléphone sur un ordinateur) ;
- ses quatre réponses au tour de questions, qui valent confirmation ;
- son message pendant la construction : un restaurant ne crée jamais de catégorie, la liste est dans le système, l'admin en ajoute.
-->

# FEAT-052 — Catégories, inscriptions, application livreur à toutes les largeurs

## Objectif utilisateur

Un restaurant qui s'inscrit range ses plats sans rien inventer ni coller une adresse web ; un restaurant ou un livreur sait, après
son inscription puis après l'envoi de son dossier, ce qui est fait et ce qui vient ; un livreur travaille aussi bien sur une
tablette ou un ordinateur que sur un téléphone.

## Comportement attendu

1. **Catégories.** Ajouter un plat propose une liste déroulante des catégories de DJAFAT, chacune avec son icône : « Pizzas »,
   « Boules et sauces », « Jus de fruits »… Le restaurant n'en crée pas. Le client les voit avec leur icône et filtre avec. S'il
   en manque une, le restaurant écrit à DJAFAT, et un admin l'ajoute avec son icône dans sa console.
2. **Après l'inscription**, une page d'accueil chaleureuse : le compte est créé, voici les trois étapes, « Compléter mon dossier ».
3. **Après l'envoi du dossier**, une page de remerciement : « En attente de validation », où en est la demande, et un e-mail de
   suivi. Elle revient à chaque connexion jusqu'à la décision.
4. **L'application livreur** remplit l'écran d'un téléphone, d'une tablette et d'un ordinateur, comme le site des clients.

## Périmètre et exclusions

Les catégories dans l'API, la base, le SDK, `web`, `restaurant` et `admin` ; l'accueil et la page d'attente dans `restaurant` et
`courier` ; l'e-mail de suivi dans l'API ; tous les écrans de `courier`. **La partie serveur est faite ici, à la demande de
l'utilisateur** (« We do both now ») : le propriétaire du backend n'a pas à la refaire.

Hors périmètre : les icônes des catégories dans l'application client (`apps/mobile`, qui reçoit déjà `icon`) ; l'envoi d'une image
comme icône (on choisit dans la bibliothèque) ; l'ordre des catégories de la liste ; les SMS.

## Critères d'acceptation

- **FEAT-052-AC01** — Pour ranger un plat, le restaurant choisit dans la liste de DJAFAT, chaque catégorie avec son icône ; il n'en
  crée pas et aucun formulaire ne demande l'adresse web d'une image.
- **FEAT-052-AC02** — Le client voit les catégories avec leur icône (accueil, liste, menu d'un restaurant) et filtre les restaurants
  avec ; la console admin les montre aussi.
- **FEAT-052-AC03** — Un admin ajoute une catégorie avec son icône, la renomme, change son icône, la masque et la propose de
  nouveau ; elle est proposée aux restaurants tout de suite.
- **FEAT-052-AC04** — Le compte créé, le restaurant et le livreur arrivent sur une page de bienvenue qui dit que le compte est créé,
  ce qui vient, et ouvre le dossier.
- **FEAT-052-AC05** — Le dossier envoyé, une page de remerciement le dit « En attente de validation » avec ses étapes ; elle est là à
  chaque connexion jusqu'à la décision de DJAFAT.
- **FEAT-052-AC06** — Un e-mail confirme que le dossier est arrivé et dit où en est la demande.
- **FEAT-052-AC07** — Chaque écran de l'application livreur remplit la fenêtre et s'y adapte, de 320 à 1920 px, sans rien qui dépasse
  et sans perdre ce qui est tapé quand la taille change.

## Dépendances et contraintes

Règles du README : le module `catalog` ne dépend pas de `orders` ni de `payments` ; aucun secret dans Git. Une catégorie n'est
jamais supprimée : des menus en dépendent. L'envoi d'un e-mail ne retarde ni n'annule jamais l'envoi du dossier. Deux migrations,
qui ajoutent seulement. Spécs déjà livrées qui changent : SPEC-022-05, SPEC-022-06, SPEC-026-04, SPEC-032-05, SPEC-043-04,
SPEC-046-01.

## Questions ouvertes

Aucune : `clarifications.md`.

## Références visuelles

Les écrans « attendus » ont été décrits par écrit par l'utilisateur ; il n'a pas donné de maquette. Les captures d'exécution sont
dans `assets/`.

| ID             | Source                                                                                          | Objet                                        | Nature | Écran / route / état           | Viewport | Annotations                              | Critères      | Autorité   |
| -------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------- | ------ | ------------------------------ | -------- | ---------------------------------------- | ------------- | ---------- |
| FEAT-052-VIS01 | ../FEAT-026-navigation-consoles/assets/exec-SPEC-026-04-SC09-courses-1366.png                   | L'application livreur, colonne de 480 px     | actuel | `/trips`                       | 1366×900 | la colonne au milieu d'une fenêtre large | FEAT-052-AC07 | contextuel |
| FEAT-052-VIS02 | ../FEAT-022-inscription-par-type-de-compte/assets/exec-SPEC-022-06-SC03-en-verification-390.png | Le dossier du livreur, envoyé                | actuel | `/onboarding`, en vérification | 390×844  | une ligne au-dessus de la liste          | FEAT-052-AC05 | contextuel |
| FEAT-052-VIS03 | ../FEAT-022-inscription-par-type-de-compte/assets/exec-SPEC-022-05-en-verification-1280.png     | Le dossier du restaurant, envoyé             | actuel | `/restaurant`, en vérification | 1280×800 | une ligne au-dessus des étapes           | FEAT-052-AC05 | contextuel |
| FEAT-052-VIS04 | ../FEAT-032-console-restaurant/assets/exec-menu-nouveau.png                                     | Un nouveau plat, la catégorie à écrire avant | actuel | `/restaurant/menu`             | 1366×900 | la catégorie, sans icône                 | FEAT-052-AC01 | contextuel |
