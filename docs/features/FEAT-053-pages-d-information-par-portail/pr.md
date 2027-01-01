# feat: version 0.62.0, les pages d'information, chaque portail avec les siennes (FEAT-053)

<!-- Contenu de PR préparé ; l'utilisateur a demandé l'envoi et la fusion le 2027-01-02. -->

## Objectif

Demande de l'utilisateur pendant ses essais : des pages d'information claires et professionnelles, sans rien répéter, chacune avec son
sujet, et chaque portail avec ce dont il a besoin chez lui.

## Avant / après

|                                             | Avant (`main`)                                                              | Après                                                                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Site, les cinq pages du bas                 | Des textes à la suite, chacun sa mise en page, « Texte provisoire » en haut | Un seul dessin : un titre, une phrase, des cartes blanches dans une seule colonne ; aucune phrase deux fois ; aux clients seulement |
| Site, « Conditions » et « Confidentialité » | « L'essentiel », puis le texte qui le répète                                | Un article par carte, numéroté, sa règle d'abord ; un sommaire qui s'ouvre au-dessus                                                |
| Site, « Contact »                           | Les coordonnées à la suite                                                  | Quatre petites cartes : appeler, WhatsApp, e-mail, « N'Djamena, Tchad »                                                             |
| Site, « À propos »                          | Un texte                                                                    | DJAFAT, pourquoi il existe, sa mission, sa vision, ses valeurs                                                                      |
| Livreur                                     | L'inscription ouvre les conditions du site, écrites pour les clients        | Ses conditions et sa confidentialité dans l'application, à l'inscription puis sous « Profil »                                       |
| Restaurant                                  | La même chose ; « Support » donne des numéros                               | Les siennes dans la console, à l'inscription puis sous « Support », qui part du cas                                                 |

## Specs et critères couverts

SPEC-053-01 et SPEC-053-02 (`implemented`) ; les sept critères AC01 à AC07. Mises à jour : SPEC-026-04 v6, SPEC-031-03 v3,
SPEC-045-01 v6, SPEC-046-01 v5, SPEC-048-01 v2, SPEC-051-02 v3. Au plan : F-92, F-03.

## Changements d'architecture

- `packages/ui/src/reading/Reading.tsx` : une page à lire (haut de page, cartes), pour le site et la console restaurant.
- L'application livreur dessine la même page avec ses propres vues ; ses textes sont des données (`lib/legal.ts`).
- Frontend seulement : rien dans l'API, la base ou le serveur.

## Vérifications exécutées

Sur les constructions de production, avec une base neuve et privée, entre le 2027-01-01 et le 2027-01-02.

| Vérification                                            | Résultat                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm verify:fast`                                      | réussi : format, specs, hygiène, architecture, lint, types, essais unitaires (24 paquets sur 24) |
| Essais de composants du site et du kit                  | réussis, 82 sur 82 et 5 sur 5                                                                    |
| Tous les essais du navigateur (`scripts/e2e/browser`)   | réussis, 94 sur 94, aucun sauté                                                                  |
| Débordement, 12 pages à huit largeurs, de 320 à 1920 px | aucun ; « Contact » et « Support » remesurés avec les numéros officiels                          |
| `pnpm check:specs`                                      | aucune erreur ; 225 avertissements, déjà là avant                                                |
| `pnpm check:audit`                                      | aucune erreur ; 79 avis déjà dans la baseline                                                    |

Pas lancé : `verify --full`, `test:int` (rien ne change côté serveur) ; un vrai téléphone, une vraie tablette, un lecteur d'écran.

## Captures

`assets/` : les cinq pages du site à 1366 px, « Contact » et « À propos » à 390 px, les textes du livreur et du restaurant.

## Risques et limites

- **Les textes ne sont pas relus par un juriste** : à faire avant l'ouverture (F-03, A-08).
- L'identité de l'entreprise, l'adresse exacte et les horaires ne sont écrits nulle part : DJAFAT doit les donner.
- Les mots de la mission, de la vision et des valeurs restent à confirmer.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
