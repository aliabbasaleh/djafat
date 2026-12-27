# FEAT-039 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                       |
| ----------------------- | ------ | ---------- | ----------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-18 | Une série de quatre questions à choix ; capture de la console avant son code (VIS01)                        |
| Confirmation            | fait   | 2026-12-18 | « Yes, build directly »                                                                                     |
| Specs                   | fait   | 2026-12-18 | SPEC-039-01 (lectures partagées), 02 (écran d'attente), 03 (découpage livreur), 04 (mesures)                |
| Grill-me                | fait   | 2026-12-18 | Q01 à Q04 et Q06 tranchées (Q06 après mesure), Q05 et Q07 hypothèses                                        |
| Tests dérivés des specs | fait   | 2026-12-18 | `shared-reads.spec.ts` (4), `console-loading.spec.mjs` (Playwright, 1)                                      |
| Implémentation          | fait   | 2026-12-18 | Site et console ; découpage de l'application livreur essayé deux fois puis retiré                           |
| Vérification            | fait   | 2026-12-18 | Parcours vert (3 tests) sur reconstruction complète ; mesures réelles avant et après, deux passages chacune |

## Environnement

Docker (PostgreSQL du projet sur 55432, Redis index 13), base `djafat_e2e` neuve, secrets jetables à chaque lancement,
seules les variables de la CI (`env -i`) ; le mot de passe de la base lu dans le conteneur, jamais affiché. Chrome 158,
Node 22.23.4. « Avant » = construction de `main` (`e9c1321`).

## Mesure réelle (`measure.mjs --real` : 1,5 s de latence par demande, 360 kbit/s, processeur ÷4)

Premier affichage / contenu principal / poids. Deux passages de chaque côté, identiques à 0,1 s près sauf mention.

| Page             | Avant (`main`)                                                       | Après                                                                |
| ---------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Site, panier     | 3,9 s / 12,8 s / 248 Kio — 5 appels à l'API (panier ×2, adresses ×2) | 3,9 s / **11,2–11,3 s** / 248 Kio — 3 appels                         |
| Site, commande   | 3,9 s / 12,5 s / 260 Kio                                             | 3,9–4,9 s / 12,5–12,8 s / 261 Kio (une lecture de chaque déjà avant) |
| Site, compte     | 3,9 s / 11,1 s / 250 Kio                                             | 3,9 s / 11,1 s / 251 Kio (idem)                                      |
| Console, tableau | 9,1–9,2 s / 10,6–10,7 s / 240 Kio                                    | **3,8 s** / 10,8 s / 241 Kio                                         |
| Console, menu    | 9,3 s / 11,0 s / 258 Kio                                             | **3,8 s** / 12,8 s\* / 260 Kio                                       |
| Livreur, accueil | 11,7 s / 13,5 s / 400 Kio                                            | inchangé (découpage retiré)                                          |
| Livreur, gains   | 11,7 s / 14,9 s / 402 Kio                                            | inchangé                                                             |

\* Lighthouse prend désormais une photo de plat (arrivée à 12,8 s ; 12,6 s avant) au lieu d'un bouton comme « plus grand
affichage » : la liste arrive comme avant.

## L'application livreur découpée (retirée)

| Essai                                                       | Accueil : premier affichage / contenu | Gains : contenu | Fichier principal                          |
| ----------------------------------------------------------- | ------------------------------------- | --------------- | ------------------------------------------ |
| Fichier unique (`main`)                                     | 11,7 s / 13,5 s                       | 14,9 s          | 377 Kio compressés                         |
| Découpée par écran (`asyncRoutes`)                          | 13,0 s / 14,7 s                       | 16,1 s          | 351 Kio + mises en page et écran **après** |
| Découpée + fichiers du premier écran demandés tout de suite | 12,0–12,1 s / 13,4 s                  | 14,9 s          | 351 Kio + 11 Kio **en même temps**         |

Poids des sources dans le fichier principal (cartes de sources de l'export) : react-native-web 25 %, React DOM 17 %, Expo
Router 12 %, React Navigation ≈ 13 %, react-native-svg 4 %, SDK 3,5 %, domaine 3 %, temps réel ≈ 3 %, les écrans de
l'application 2,5 %. Décision de l'utilisateur après ces chiffres : retirer le découpage (FEAT-039-Q06).

## Trouvé en route

- L'alerte `semver` réglée la veille (0.45.0) n'a rien changé ici : `check:audit` 0 erreur.
- Le menu de la console : voir la note \* ci-dessus.
- L'outil de mesure et le lanceur de test (bloc-notes) avaient disparu avec le bloc-notes : refaits, avec les seules
  variables de la CI et le mot de passe lu dans le conteneur.
