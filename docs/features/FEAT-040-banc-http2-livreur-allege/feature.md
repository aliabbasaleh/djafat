---
id: FEAT-040
title: Le banc de test servi comme la production (Caddy, HTTPS, HTTP/2) et l'application livreur allégée
status: draft
type: change
ui: no
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches F-78 (P2) et F-76 (P2) de `docs/PLAN-DE-SUIVI.md` ; constat d'audit `FE-18`.

Message d'origine (2026-12-18) : « F-78: make the test bench serve pages over HTTP/2 like production, so the slow-3G
numbers match what phones really get. F-76: lighten the courier app's shared libraries (Expo's experimental
tree-shaking or an Expo upgrade), measured before and after. »

Réponses du 2026-12-18 :
- HTTP/2, comment : « Caddy in Docker ».
- HTTP/2, où : « Everywhere, CI journey included (Recommended) ».
- Application livreur : « Tree-shaking now, upgrade later (Recommended) » (essai : 386 → 357 Kio compressés).
- Découpage : « One feature, one PR (Recommended) ».
-->

# FEAT-040 — Le banc comme la production, l'application livreur allégée

## Objectif utilisateur

L'équipe mesure la vitesse des pages dans les conditions de la production (HTTPS, HTTP/2, compression du même serveur),
pour que les chiffres en 3G lente disent ce que vivent vraiment les téléphones ; et un livreur voit plus tôt le premier
écran de son application web.

## Comportement attendu

- **F-78, le banc** : `pnpm test:e2e` (et `--serve`) place Caddy 2.8.4, le serveur de la production, dans un conteneur
  Docker devant le site, la console restaurant, la console admin et l'API, avec la même configuration qu'en production :
  HTTPS (certificat interne de Caddy), HTTP/2, `encode zstd gzip`, un mandataire par application, et l'application
  livreur servie en fichiers (`root`, `try_files`, `file_server`). Les applications sont construites pour ces adresses
  HTTPS. Le parcours dans un navigateur (en local et dans la CI) et `measure.mjs` passent par ce banc. Sans Docker, le
  lanceur s'arrête en le disant.
- **F-76, l'application livreur** : la version web est construite avec le « tree-shaking » expérimental d'Expo 53 (le
  code des bibliothèques qui n'est pas utilisé n'est plus envoyé) ; les applications du téléphone ne changent pas. La
  mise à jour d'Expo (53 → 58) va au plan comme tâche à part.
- **Mesure** : une nouvelle mesure de référence sur le banc HTTP/2 (site, consoles, application livreur), comparée à
  l'ancien banc HTTP/1.1 ; puis le tree-shaking mesuré avant et après sur le nouveau banc.

## Périmètre et exclusions

- Dans le périmètre : `scripts/e2e/browser/` (lanceur, configuration Caddy du test, mesure, tests), le travail `e2e` de
  la CI, `apps/courier` (construction web, configuration Metro pour le web seulement), le rapport.
- Hors périmètre : le serveur de production (sa configuration est copiée, pas changée) ; HTTP/3 (QUIC) ; la mise à jour
  d'Expo ; les applications du téléphone ; l'API (aucune route).

## Critères d'acceptation

- **FEAT-040-AC01** — Le banc sert le site, les deux consoles, l'API et l'application livreur en HTTPS et HTTP/2 par
  Caddy 2.8.4 dans Docker, configuration de la production (compression, mandataires, fichiers du livreur) ; sans Docker,
  le lanceur s'arrête avec un message qui dit quoi faire.
- **FEAT-040-AC02** — Le parcours dans un navigateur (3 tests) passe par ce banc, en local et dans le travail `e2e` de
  la CI.
- **FEAT-040-AC03** — `measure.mjs` mesure par ce banc ; les chiffres de référence (réel et simulé) sont donnés page par
  page et comparés à l'ancien banc ; `FE-18` est mis à jour.
- **FEAT-040-AC04** — L'application livreur web est construite avec le tree-shaking d'Expo : son fichier principal est
  plus léger et son premier écran s'affiche au moins aussi tôt, mesuré deux fois avant et après ; les constructions du
  téléphone ne changent pas ; le parcours passe.
- **FEAT-040-AC05** — La mise à jour d'Expo 53 → 58 est au plan comme tâche à part, avec ce qu'elle touche.

## Dépendances et contraintes

- Docker est déjà nécessaire au banc (PostgreSQL, Redis) ; la CI de GitHub l'a sur Ubuntu.
- Le tree-shaking d'Expo 53 est expérimental : gardé seulement si la mesure montre un gain et si le parcours passe.

## Questions ouvertes

Aucune bloquante : les quatre réponses du 2026-12-18 tranchent.

## Références visuelles

N/A — rien de visible ne change.
