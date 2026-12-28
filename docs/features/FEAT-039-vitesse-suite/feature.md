---
id: FEAT-039
title: La vitesse, suite — lectures partagées sur le site, écran d'attente de la console, application livreur par écran
status: done
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches F-77, F-79 (P2) et F-76 (P2) de `docs/PLAN-DE-SUIVI.md` ; constat d'audit `FE-18`.

Message d'origine (2026-12-18) : la liste des trois tâches proposées par l'agent — « F-77: read the cart and addresses
only once per page. F-79: give the restaurant console an initial screen sent by the server, so it isn't blank for 9 s.
F-76: split the courier app per screen. »

Réponses du 2026-12-18 :
- Découpage : « One feature, one PR (Recommended) ».
- Console : « Neutral loading screen (Recommended) ».
- Application livreur : « On demand + quiet preload (Recommended) ».
- Lectures partagées : « Share simultaneous reads (Recommended) ».

Décision du 2026-12-18 après mesure (F-76 découpée par écran, puis avec les fichiers du premier écran demandés tout de
suite : même vitesse que le fichier unique, 97 % du poids étant les bibliothèques communes) : « Undo the split
(Recommended) ». L'application livreur reste un seul fichier ; la piste qui reste est au plan.
-->

# FEAT-039 — La vitesse, suite

## Objectif utilisateur

Sur un téléphone d'entrée de gamme en 3G lente, un client voit plus tôt le contenu de son panier, de sa commande et de son
compte ; un restaurateur voit tout de suite que sa console s'ouvre au lieu d'un écran blanc ; un livreur voit plus tôt le
premier écran de son application.

## Comportement attendu

- **F-77, le site** : les lectures du panier et des adresses demandées au même moment par une même page (le compteur de
  l'en-tête, la barre du panier, la puce « Livrer à », la page elle-même) partagent une seule demande au serveur ; sa
  réponse est reprise pendant quelques secondes. Après chaque changement (un plat ajouté, une adresse choisie), une
  nouvelle lecture a lieu, comme aujourd'hui : jamais un panier périmé.
- **F-79, la console restaurant** : dès la première réponse du serveur, la console affiche un écran d'attente neutre —
  le logo DJAFAT et des blocs gris à la place du contenu, sans menu ni donnée. Il est remplacé par la console dès que
  la session est vérifiée ; sans session, la page de connexion arrive, comme aujourd'hui.
- **F-76, l'application livreur (version web)** : un fichier par écran au lieu d'un seul pour toute l'application, les
  autres écrans téléchargés ensuite discrètement sur une bonne connexion — **gardé seulement si le premier écran arrive
  plus tôt**. Mesuré sans gain, retiré sur décision de l'utilisateur (18 déc.) : l'application reste un seul fichier.
- **Mesure** : chaque partie mesurée avant et après (`scripts/e2e/browser/measure.mjs`, `--real` et simulation), comme
  FEAT-038 ; le parcours dans un navigateur reste vert.

## Périmètre et exclusions

- Dans le périmètre : `apps/web` (lectures partagées), `apps/restaurant` (écran d'attente), `apps/courier` (découpage de
  la version web), le kit si un composant d'attente y a sa place, la mesure.
- Hors périmètre : le serveur (aucune route ; `Access-Control-Max-Age` reste B-83 pour le propriétaire) ; la console
  admin ; l'application livreur sur téléphone (Android/iOS : le découpage ne concerne que le web) ; le banc de mesure en
  HTTP/2 (F-78).

## Critères d'acceptation

- **FEAT-039-AC01** — Sur le panier, la commande et le compte, chaque lecture du panier et des adresses ne part qu'une
  fois au chargement de la page (compté dans la mesure) ; après l'ajout d'un plat ou le choix d'une adresse, la nouvelle
  valeur s'affiche partout, comme aujourd'hui.
- **FEAT-039-AC02** — La console restaurant affiche son écran d'attente (logo, blocs gris, aucun menu, aucune donnée)
  dès le premier affichage, servi par le serveur ; la console le remplace une fois la session vérifiée ; sans session,
  la page de connexion, comme aujourd'hui.
- **FEAT-039-AC03** — La version web de l'application livreur est mesurée découpée par écran ; le découpage n'est gardé
  que si le premier écran s'affiche plus tôt qu'avec le fichier unique, sinon il est retiré et la mesure dit pourquoi
  (décision du 18 déc. : retiré, l'application reste un seul fichier).
- **FEAT-039-AC04** — Mesures avant et après pour chaque partie, chiffres dans le rapport ; le parcours dans un
  navigateur passe ; accessibilité 100 et décalage de mise en page sous 0,1 sur les pages mesurées.

## Dépendances et contraintes

- La session est dans le navigateur (stockage local) : le serveur ne sait pas qui est connecté, d'où un écran d'attente
  neutre plutôt que la console elle-même.
- Le découpage par écran dépend de ce que permet Expo Router 5 (Expo 53) pour le web en production ; s'il ne le permet
  pas proprement, la feature le dit et propose une autre voie avant de la prendre.

## Questions ouvertes

Aucune bloquante : les quatre réponses du 2026-12-18 tranchent.

## Références visuelles

| ID             | Source                               | Objet                   | Nature | Écran / route / état                                                                    | Viewport | Annotations                                                                                            | Critères      | Autorité   |
| -------------- | ------------------------------------ | ----------------------- | ------ | --------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------ | ------------- | ---------- |
| FEAT-039-VIS01 | assets/console-avant-code-actuel.png | Console, avant son code | actuel | apps/restaurant `/restaurant`, HTML du serveur sans JavaScript (construction de `main`) | 390×844  | page vide : le fond seul, aucun texte ; c'est ce que voit un téléphone en 3G lente pendant environ 9 s | FEAT-039-AC02 | contextuel |

L'état attendu (logo et blocs gris, sans menu) n'a pas de maquette : l'utilisateur a choisi « Neutral loading screen »
sans dessin ; la capture de la réalisation sera comparée à la console chargée.
