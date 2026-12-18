---
id: FEAT-038
title: Un premier chargement plus léger pour le site et la console restaurant, mesuré avant et après
status: done
type: change
ui: no
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâche F-75 (P1) de `docs/PLAN-DE-SUIVI.md` ; constat d'audit `FE-18`.

Message d'origine (2026-12-13) : « The next frontend task I'd suggest is F-75: making the first page load faster on
slow 3G, which is the problem the measurement found » (repris de la proposition de l'agent).

Réponses du 2026-12-13 :
- Police : « Smaller file, same look (Recommended) ».
- Pages chargées d'avance : « Off only on slow networks (Recommended) ».
- Applications : « Site + restaurant console (Recommended) ».
- Autres leviers permis, gardés seulement si la mesure montre un gain : « AVIF photos », « Lighter cover photo »,
  « Styles inside the page ».
-->

# FEAT-038 — Un premier chargement plus léger

## Objectif utilisateur

Un client qui ouvre le site pour la première fois sur un téléphone d'entrée de gamme, en 3G lente, voit le contenu de la
page bien plus tôt qu'aujourd'hui (11 à 15 s mesurées par FEAT-037) ; de même pour un restaurateur qui ouvre son tableau
sur son téléphone. Rien ne change à l'écran.

## Comportement attendu

- **Police** : le site et la console restaurant chargent une version réduite de Plus Jakarta Sans, limitée aux lettres
  latines (français, latin étendu, ə) et à la ponctuation utile, toutes graisses gardées : environ 37 Kio au lieu de
  59 Kio, même dessin. Un caractère absent (arabe, lettres à crochet) s'affiche dans la police du téléphone, comme
  aujourd'hui puisque la police complète ne les a pas non plus. La console admin garde le fichier complet pour l'instant.
- **Code commun** : une page ne charge plus le code qu'elle n'utilise pas (vérifications des formulaires et des
  numéros, parties du kit) ; le SDK et le kit sont déclarés réductibles (`sideEffects`) et les applications importent
  seulement ce qu'elles utilisent.
- **Pages chargées d'avance** : sur une connexion signalée lente par le téléphone (2G, 3G) ou avec l'économiseur de
  données, les liens ne téléchargent plus d'avance la page qu'ils ouvrent ; sur une bonne connexion, rien ne change (le
  tap reste instantané).
- **Autres leviers, gardés seulement si la mesure montre un gain** : photos en AVIF ; photo de couverture d'un
  restaurant un peu moins lourde sur téléphone (qualité 75 → 65) ; styles mis dans la page (option expérimentale de
  Next.js). Un levier sans gain mesuré est retiré et noté.
- **Mesure** : chaque changement est mesuré avant et après avec `scripts/e2e/browser/measure.mjs` (cache vidé,
  téléphone d'entrée de gamme, 3G lente, et 4G lente pour comparer) ; le rapport donne les chiffres de chaque étape.

## Périmètre et exclusions

- Dans le périmètre : `apps/web`, `apps/restaurant`, `packages/ui` (police réduite, `sideEffects`), `packages/sdk`
  (`sideEffects`), la mesure (`scripts/e2e/browser/measure.mjs`, pages de la console restaurant ajoutées si utile).
- Hors périmètre : la console admin (plus tard ; la PR #53 du propriétaire y travaille) ; l'application livreur (F-76) ;
  l'application Expo ; le serveur (aucune route, aucune migration) ; changer de cadre (React et Next restent).

## Critères d'acceptation

- **FEAT-038-AC01** — Le site et la console restaurant chargent la police réduite (environ 37 Kio) ; les textes ont le
  même aspect (captures avant et après identiques à l'œil sur l'accueil, une page de restaurant et le tableau).
- **FEAT-038-AC02** — Le code chargé par toutes les pages du site baisse : les vérifications des formulaires et des
  numéros ne sont chargées que par les pages qui ont un formulaire ; le poids est mesuré avant et après.
- **FEAT-038-AC03** — Sur une connexion lente (2G, 3G) ou avec l'économiseur de données, aucune page n'est téléchargée
  d'avance ; sur une connexion rapide, les liens gardent leur chargement d'avance.
- **FEAT-038-AC04** — Les leviers AVIF, couverture plus légère et styles dans la page sont essayés un par un ; seuls ceux
  dont la mesure montre un gain sont gardés, les chiffres de chacun sont dans le rapport.
- **FEAT-038-AC05** — Seconde mesure, cache vidé, 3G lente : le contenu principal des pages du site et du tableau du
  restaurant arrive plus tôt qu'à la mesure de FEAT-037 (11 à 15 s), chiffres page par page ; l'objectif est moins de
  10 s (vérification de `FE-18`), et un écart restant est dit avec sa cause.
- **FEAT-038-AC06** — Rien ne casse : le parcours dans un navigateur (`pnpm test:e2e`) passe, l'accessibilité reste à
  100 et le décalage de mise en page sous 0,1 sur les pages mesurées.

## Dépendances et contraintes

- Police sous licence SIL OFL 1.1, sans nom réservé : la version réduite est permise, la licence reste à côté du fichier.
- Les mesures dépendent de l'heure pour l'accueil (restaurants ouverts) : comparer à la même heure ou le dire.

## Questions ouvertes

Aucune bloquante : les quatre réponses du 2026-12-13 tranchent.

## Références visuelles

N/A — aucun changement visible attendu ; des captures avant et après le vérifient (AC01).
