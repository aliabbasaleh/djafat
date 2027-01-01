---
id: FEAT-053
title: Des pages d'information claires, chaque portail avec les siennes
status: ready
type: change
ui: yes
---

<!-- Feature transcrite par l'agent à partir du message de l'utilisateur (en anglais, 2027-01-01), écrit pendant ses essais. -->

# FEAT-053 — Les pages d'information, portail par portail

## Objectif utilisateur

Un client, un livreur ou un restaurant trouve chez lui, et nulle part ailleurs, ce qu'il doit savoir avant d'accepter les conditions
ou d'appeler DJAFAT. Chaque page a son sujet et ne répète pas les autres.

## Demande de l'utilisateur

« Those four pages still not well set and design, refer with other professional and modern system, how they set it and which necessary
information to put in which page. Make sure they will not be some duplicated information and each page must serve its own, make sure
also they differ in term of information from client, delivery and restaurant page, all must have what they need on their portal only.
And remove also those tags in the page: "Texte provisoire, à valider par DJAFAT avant l'ouverture du service." » — avec la liste :
Confidentialité, Conditions d'utilisation, Accessibilité, À propos, Contact.

Puis, en français, pendant la réalisation (2027-01-01, message dicté, résumé) : sur « Contact », garder les trois cartes du haut, en
ajouter une pour l'adresse « N'Djamena, Tchad » avec un petit dessin de carte, retirer les textes du bas ; sur « À propos », retirer la
photo, commencer par ce qu'est DJAFAT et pourquoi il existe, puis mission, vision et valeurs, en cartes, et rien d'autre ; les cinq pages
ont le même dessin et le même style.

Puis, en voyant le résultat : pas de liste des cinq pages à gauche, le pied de page suffit ; sur « Contact », pas de dessin de carte, le
nom de la ville seul ; des pages petites et simples, où l'on défile peu sur un téléphone.

## Comportement attendu

1. **Site** : les cinq pages, refaites, ne parlent qu'aux clients.
2. **Application livreur** et **console restaurant** : chacune a ses conditions et sa page de confidentialité ; l'inscription ouvre
   celles du portail, plus celles du site.
3. **Une information, une page** : les autres y mènent par un lien.
4. La mention « Texte provisoire » disparaît, avec les phrases « sera publié ici avant l'ouverture ».

## Ce que font les autres services (lu le 2027-01-01)

| Service                               | Ce qu'on en retient                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Deliveroo (`/privacy`, `/about-us`)   | Un texte par public ; un sommaire numéroté ; une phrase qui dit l'essentiel sous chaque titre ; la date ; « À propos » raconte, puis dit qui fait quoi |
| Deliveroo marchands, Uber Eats, Glovo | Des conditions séparées pour les restaurants et pour les livreurs : papiers, argent, positions, règles de la course                                    |
| CNIL (information par niveaux)        | D'abord l'usage, le responsable et les droits ; le détail ensuite ; deux ou trois niveaux au plus                                                      |
| W3C (déclaration d'accessibilité)     | L'engagement, la norme visée, les limites connues, comment on vérifie, à qui écrire                                                                    |

## Critères d'acceptation

- **FEAT-053-AC01** — Les cinq pages du site ne parlent qu'aux clients, chacune de son sujet ; une information n'est écrite que sur
  une page.
- **FEAT-053-AC02** — « Conditions » et « Confidentialité » se parcourent : un sommaire qui s'ouvre au-dessus du texte ; la règle d'abord, en une phrase, puis le détail.
- **FEAT-053-AC03** — Le livreur lit ses conditions et sa page de confidentialité dans son application, avant et après son
  inscription.
- **FEAT-053-AC04** — Le restaurant lit les siennes dans sa console, avant et après son inscription ; « Support » dit quoi faire selon
  le cas.
- **FEAT-053-AC05** — Aucune page ne porte « Texte provisoire » ni ne promet un texte « avant l'ouverture ».
- **FEAT-053-AC06** — De 320 à 1920 px, rien ne dépasse de l'écran.
- **FEAT-053-AC07** — Les cinq pages du site ont le même dessin ; « Contact » n'a que quatre cartes, « À propos » que DJAFAT, sa raison
  d'être, sa mission, sa vision et ses valeurs.

## Périmètre et exclusions

`apps/web`, `apps/courier`, `apps/restaurant`, `packages/ui`. Hors périmètre : la console admin (équipe interne) ; l'application client
Expo, qui ouvre les pages du site ; la relecture par un juriste (F-03, A-08), toujours à faire.

## Dépendances et contraintes

Après FEAT-052 (les écrans du livreur à toutes les largeurs, la liste des catégories) ; rien côté serveur. Ne dire que ce que le
service fait. La marque vient de `djafat/`, utilisée telle quelle.

## Questions ouvertes

Aucune : `clarifications.md`.

## Références visuelles

Pas de maquette : la demande laisse la mise en page à l'agent. Les captures d'exécution sont dans `assets/`.

| ID             | Image                                                                      | Écran                   | État   | Données | Taille  | Ce qu'il faut voir                                     | Critère                      | Autorité   |
| -------------- | -------------------------------------------------------------------------- | ----------------------- | ------ | ------- | ------- | ------------------------------------------------------ | ---------------------------- | ---------- |
| FEAT-053-VIS01 | ../FEAT-051-finir-le-front-avant-les-essais/assets/exec-conditions-390.png | Le site, « Conditions » | actuel | aucune  | 390×844 | la mention provisoire, « L'essentiel » avant le texte  | FEAT-053-AC02, FEAT-053-AC05 | contextuel |
| FEAT-053-VIS02 | ../FEAT-051-finir-le-front-avant-les-essais/assets/exec-contact-390.png    | Le site, « Contact »    | actuel | aucune  | 390×844 | les coordonnées à la suite, sans dire laquelle prendre | FEAT-053-AC01                | contextuel |
