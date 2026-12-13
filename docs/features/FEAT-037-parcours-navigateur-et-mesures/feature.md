---
id: FEAT-037
title: Le parcours d'une commande testé dans un navigateur, et l'accessibilité et la vitesse mesurées
status: done
type: new
ui: no
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches F-71 et F-72 (P1) de `docs/PLAN-DE-SUIVI.md`.

Message d'origine (2026-12-13) : « Yes sure go on » (après la proposition de faire F-71 et F-72).

Réponses du 2026-12-13 :
- Outil : « Playwright (Recommended) ».
- Où : « CI, only when apps change (Recommended) ».
- Parcours : « The order from start to end (Recommended) ».
- F-72 : « Measure + fix the serious ones (Recommended) ».
-->

# FEAT-037 — Le parcours dans un navigateur, et les mesures

## Objectif utilisateur

L'équipe sait, avant chaque fusion, que le cœur du pilote marche dans de vrais navigateurs : un client commande, le
restaurant accepte, le livreur livre avec le code, l'équipe peut annuler une commande. Et elle sait si les pages
principales sont utilisables avec un lecteur d'écran et assez rapides sur un téléphone d'entrée de gamme en 3G lente.

## Comportement attendu

- **F-71, le parcours** : un test Playwright conduit quatre applications construites comme en production contre une API,
  un worker, PostgreSQL et Redis réels : le client commande des frites en espèces sur le site ; le restaurant accepte puis
  marque prête sur son tableau ; le livreur accepte l'offre, récupère la commande et la livre avec le code lu sur la page
  du client ; la page du client dit « Livrée ». Puis un admin annule une autre commande avec une raison et son code à six
  chiffres.
- **Où** : une commande `pnpm test:e2e` (une seule entrée) ; un nouveau travail de la CI, « parcours dans un navigateur »,
  sur les pull requests qui touchent du code (pas celles de documentation seule, même règle que les travaux lourds
  d'aujourd'hui) ; `pnpm verify --full` le lance quand PostgreSQL et Redis répondent, au lieu de le dire « indisponible ».
- **F-72, les mesures** : Lighthouse (lancé par `npx`, aucune dépendance ajoutée), téléphone d'entrée de gamme en 3G
  lente, sur les pages principales du site (accueil, restaurant, panier, suivi de commande, compte), de l'application
  livreur (accueil, gains) et du tableau du restaurant ; un rapport court dans l'audit ; les problèmes graves (bloquants
  pour un lecteur d'écran, illisibles, très lents) corrigés dans la même pull request, les autres mis au plan.

## Périmètre et exclusions

- Dans le périmètre : `scripts/e2e/browser/` (le lanceur et le test), `@playwright/test` en dépendance de
  développement, `.github/workflows/ci.yml` (le nouveau travail), `scripts/pipeline/verify.mjs` (l'étape e2e), les
  corrections d'accessibilité et de vitesse dans les applications et le kit, le rapport dans `docs_2/`.
- Hors périmètre : le serveur (aucune route, aucune migration) ; l'application client Expo ; un vrai téléphone (les
  mesures émulent un téléphone d'entrée de gamme) ; les parcours mobile money et téléphone (plus tard).

## Critères d'acceptation

- **FEAT-037-AC01** — `pnpm test:e2e` construit et lance l'API, le worker, le site, le tableau du restaurant,
  l'application livreur et la console admin contre la base et le Redis fournis, avec des fournisseurs simulés, joue le
  parcours, puis arrête tout ; un échec garde captures et traces.
- **FEAT-037-AC02** — Le parcours passe dans les quatre applications : commande en espèces sur le site, acceptée puis
  prête sur le tableau, offre acceptée, récupérée et livrée avec le code par le livreur, « Livrée » sur la page du client.
- **FEAT-037-AC03** — Un admin annule une autre commande depuis son panneau, avec une raison et le code à six chiffres de
  sa double authentification ; le client la voit annulée.
- **FEAT-037-AC04** — La CI lance le parcours sur les pull requests qui touchent du code, pas sur celles de
  documentation seule ; `pnpm verify --full` le lance quand PostgreSQL et Redis répondent.
- **FEAT-037-AC05** — Le test ne dépend pas de l'heure : le restaurant est ouvert toute la journée pour le parcours (par
  sa propre route des horaires).
- **FEAT-037-AC06** — Un rapport des mesures Lighthouse (accessibilité et performance, téléphone d'entrée de gamme en
  3G lente) des pages citées est dans l'audit, avec les problèmes graves corrigés et vérifiés par une seconde mesure.

## Dépendances et contraintes

- Les connexions passent par l'API (codes simulés lus dans Redis), pas par l'écran de connexion (déjà couvert par les
  tests de FEAT-029) ; la double authentification de l'admin est enrôlée par l'API et son code calculé par le test.
- Aucune adresse ni donnée réelle : base et Redis de test, SMS, e-mail et WhatsApp simulés.

## Questions ouvertes

Aucune bloquante : les quatre réponses du 2026-12-13 tranchent.

## Références visuelles

N/A — pas d'écran nouveau ; les corrections d'accessibilité gardent le dessin actuel.
