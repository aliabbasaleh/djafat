---
id: FEAT-048
title: La console restaurant, fin du plan — s'inscrire dans la console, un seul tableau, sans réseau, les largeurs vérifiées
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches du plan de suivi (`docs/PLAN-DE-SUIVI.md`) et de `docs/REFONTE-CE-QUI-RESTE.md` : F-87, R-24, R-25 (la
partie de la console restaurant) et la bannière de F-82 pour cette console.

Ordre des portails (utilisateur, 2026-12-25) : le site, l'application livreur, la console admin, la console restaurant ;
une feature et une pull request par portail ; « Questions, then build directly » — les réponses valent confirmation de
ce document (FEAT-045-Q01, Q02).

Message du 2026-12-26 (FEAT-045-Q36) : « The delivery, restaurant and admin should have their own sign in, sign up on
the their restaurant.djafat, delivery.djafat etc. »

Message du 2026-12-27 (la liste de ce qui reste pour la console, renvoyée par l'utilisateur) : « Restaurant console
(next in your portal order): F-87 (P1): restaurant sign-up inside the console at resto.djafat.com, and its form removed
from the site. R-24: one shared table component instead of the separate admin and restaurant copies. R-25: the automatic
"no page wider than the screen" check. Only the restaurant console is missing. Offline banner: the other three portals
have it. No document mentions it for the restaurant console, so it looks like a gap (F-82). »

Réponses du 2026-12-27 (un tour de quatre questions, l'option recommandée à chaque fois) :
- Après le code de l'inscription : un écran « Compte créé », avec « Compléter mon dossier », puis les 5 étapes déjà là
  dans la console (comme l'application livreur).
- La bannière sans réseau : elle prévient pour les commandes — « Hors connexion : les nouvelles commandes n'arrivent
  pas. Vérifiez votre réseau. », puis « De nouveau en ligne ». Pas de son.
- L'historique sur un téléphone : des cartes sous 600 px, comme dans la console admin ; le tableau au-dessus. (La
  question disait que la page défilait de côté : faux, elle montrait déjà des cartes, écrites à part, SPEC-032-08 R1.
  La réponse tient : ces cartes deviennent celles du tableau partagé.)
- L'application client Expo : ses choix « Livreur » et « Restaurant » partent dans cette même pull request
  (FEAT-046-Q30).
-->

# FEAT-048 — La console restaurant, fin du plan

## Objectif utilisateur

Un restaurateur ouvre `resto.djafat.com`, y crée son compte, y remplit son dossier et y reçoit ses commandes : tout se
passe dans la console, sans passer par le site des clients. Une coupure de réseau, qui empêche les commandes d'arriver,
se voit tout de suite. L'équipe garde un seul tableau pour les deux consoles, et une vérification automatique que rien ne
sort de l'écran.

## Comportement attendu

1. **S'inscrire dans la console (F-87).** « Pas encore de compte ? Inscrire mon restaurant », sur la connexion, ouvre
   `/signup` dans la console : « Vous », puis « Votre restaurant » (nom, quartier, conditions), le code reçu par e-mail,
   puis « Compte restaurant créé » et « Compléter mon dossier », qui ouvre les 5 étapes.
2. **Un compte qui existe déjà.** Une connexion réussie avec un compte sans restaurant ne dit plus « Ce compte n'est
   rattaché à aucun restaurant DJAFAT. » : elle propose « Inscrire mon restaurant avec ce compte ».
3. **Le site sans formulaire de restaurant.** `/compte?inscription=restaurant` ouvre l'inscription du client ;
   `/profil?devenir=restaurant` montre « Mon profil » habituel.
4. **La bannière sans réseau (F-82, la part de la console).** En haut de chaque page de la console connectée.
5. **Un seul tableau (R-24).** Dans `packages/ui`, pour les deux consoles ; l'historique du restaurant s'en sert.
6. **Les largeurs vérifiées (R-25).** `pnpm test:e2e` mesure chaque page de la console aux 7 tailles.
7. **L'application client Expo** ne crée plus que des comptes de client.

## Périmètre et exclusions

- Dans le périmètre : `apps/restaurant`, `apps/web` (le retrait), `apps/admin` (le tableau), `apps/mobile`
  (l'inscription), `packages/ui`, `packages/sdk`, les essais du banc.
- Exclu : toute route ou règle du serveur (rien de nouveau dans `apps/api`) ; la file des nouveaux essais de F-82 (au
  propriétaire) ; F-21 à F-25 (attendent le serveur) ; F-20 (l'essai dans un vrai restaurant) ; le tri des listes
  (R-22, attend B-98).

## Critères d'acceptation

- **FEAT-048-AC01** — « Pas encore de compte ? Inscrire mon restaurant », sur la connexion de la console, ouvre
  l'inscription de la console en deux étapes ; le bon code crée le compte, ouvre la session dans la console et montre
  « Compte restaurant créé » ; « Compléter mon dossier » ouvre les 5 étapes. Rien n'ouvre une autre application, sauf
  les conditions d'utilisation.
- **FEAT-048-AC02** — Les refus du serveur, le code faux ou expiré, le renvoi du code, le réseau coupé et le double clic
  se disent en français à leur place, sans perdre ce qui est tapé, et une seule demande part à chaque fois.
- **FEAT-048-AC03** — Un compte sans restaurant, par toutes les façons de se connecter, reçoit « Inscrire mon restaurant
  avec ce compte » au lieu du refus ; son adresse est confirmée d'abord s'il le faut ; la console n'enregistre rien avant
  que le compte ait son restaurant ; « Annuler » ferme la session.
- **FEAT-048-AC04** — Le site n'a plus de formulaire de restaurant, et ses anciens liens ouvrent l'inscription du client
  et « Mon profil » habituel.
- **FEAT-048-AC05** — Sans réseau, chaque page de la console connectée montre en haut « Hors connexion : les nouvelles
  commandes n'arrivent pas. Vérifiez votre réseau. », puis « De nouveau en ligne » pendant 3 s ; la connexion et
  l'inscription n'en ont pas ; rien n'est rejoué et aucun son ne part.
- **FEAT-048-AC06** — Les deux consoles ont le même tableau, de `packages/ui` ; il n'en reste aucune copie ; la console
  admin ne change pas ; l'historique du restaurant montre des cartes sous 600 px, le tableau au-dessus.
- **FEAT-048-AC07** — `pnpm test:e2e` vérifie aux 7 tailles d'essai qu'aucun texte ni aucune commande de la connexion, de
  l'inscription et des pages de la console restaurant ne sort de la fenêtre ni de sa boîte.
- **FEAT-048-AC08** — « Créer un compte » dans l'application client Expo ouvre directement le formulaire du client, sans
  choix « Livreur » ni « Restaurant ».

## Dépendances et contraintes

- Routes déjà là : `POST /auth/register` (`accountType: 'restaurant'`), `/auth/register/verify`, `/resend`,
  `GET /neighbourhoods`, `POST /me/roles/restaurant`, `POST /me/email`, `POST /me/email/verify`, `PATCH /me`.
- Les règles et les mots des formulaires viennent du SDK ; ce que l'application livreur a pour garder une session en
  mémoire et « devenir » passe dans le SDK au lieu d'être copié.
- Chaque portail chez lui (utilisateur, 2026-12-25) : la console n'invite à aucun autre portail.

## Questions ouvertes

Aucune question bloquante : voir `clarifications.md`.

## Références visuelles

Captures de l'état actuel (`main` 0.54.1, `8359f7b`) prises sur le banc d'essai le 2026-12-27 (base neuve, données de
démonstration), avant tout changement. Pas de référence « attendu » : l'état attendu est défini par les réponses, les
critères et les specs, comme pour FEAT-041 à FEAT-047 ; les captures de la réalisation seront montrées à la fin.

| ID             | Source                                 | Objet                                         | Nature | Écran / route / état                                          | Viewport | Annotations                                                                       | Critères      | Autorité   |
| -------------- | -------------------------------------- | --------------------------------------------- | ------ | ------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- | ------------- | ---------- |
| FEAT-048-VIS01 | assets/actuel-connexion-390.png        | La connexion de la console                    | actuel | `/login`, déconnecté                                          | 390×844  | « Inscrire mon restaurant » mène au site : il mènera à `/signup`, dans la console | FEAT-048-AC01 | contextuel |
| FEAT-048-VIS02 | assets/actuel-refus-390.png            | Le refus d'un compte sans restaurant          | actuel | `/login`, un compte client, mot de passe puis code par e-mail | 390×844  | l'écran « Inscrire mon restaurant avec ce compte » remplacera ce refus            | FEAT-048-AC03 | contextuel |
| FEAT-048-VIS03 | assets/actuel-site-inscription-390.png | Le formulaire restaurant du site              | actuel | site, `/compte?inscription=restaurant`                        | 390×844  | ce formulaire quitte le site                                                      | FEAT-048-AC04 | contextuel |
| FEAT-048-VIS04 | assets/actuel-sans-reseau-390.png      | Le tableau des commandes, serveur injoignable | actuel | `/restaurant`, requêtes coupées                               | 390×844  | rien ne le dit : le bandeau viendra                                               | FEAT-048-AC05 | contextuel |
| FEAT-048-VIS05 | assets/actuel-historique-390.png       | L'historique sur un téléphone                 | actuel | `/restaurant/history`                                         | 390×844  | aucune commande dans la base d'essai                                              | FEAT-048-AC06 | contextuel |
| FEAT-048-VIS06 | assets/actuel-historique-1366.png      | L'historique sur un ordinateur                | actuel | `/restaurant/history`                                         | 1366×900 | aucune commande dans la base d'essai                                              | FEAT-048-AC06 | contextuel |
