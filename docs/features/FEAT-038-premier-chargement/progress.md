# FEAT-038 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                         |
| ----------------------- | ------ | ---------- | ------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-13 | Une série de quatre questions à choix (police, pages d'avance, applications, autres leviers)                  |
| Confirmation            | fait   | 2026-12-13 | « Yes, build directly »                                                                                       |
| Specs                   | fait   | 2026-12-13 | SPEC-038-01 (code commun), 02 (police), 03 (liens), 04 (leviers, vignettes, mesure)                           |
| Grill-me                | fait   | 2026-12-13 | Q01 à Q04 tranchées, Q05 à Q10 hypothèses ; aucune question bloquante                                         |
| Tests dérivés des specs | fait   | 2026-12-13 | `PageLink.spec.tsx` (4), `brand-invariants.spec.ts` (+2), `photo.spec.ts` de la console (+1)                  |
| Implémentation          | fait   | 2026-12-13 | Une étape à la fois, chacune mesurée ; deux leviers retirés, une régression de la console trouvée et corrigée |
| Vérification            | fait   | 2026-12-13 | Parcours dans un navigateur sur reconstruction complète ; mesures simulées, réelles et 4G                     |

## Environnement

Pile de test de FEAT-037 (`run.mjs --serve` : API 3311, site 3310, console restaurant 3313), base `djafat_e2e`, Redis
index 13 ; `main` (`b1f49ea`) construit dans un arbre de travail séparé du bloc-notes, servi sur les mêmes ports pour la
comparaison réelle. Les compteurs de codes de connexion du Redis de test (`ratelimit:otp:*`, par numéro et par adresse)
ont été vidés entre les mesures, jamais ailleurs.

## Étapes et mesures (contenu principal, 3G lente simulée, cache vidé)

| Étape                          | Accueil          | Restaurant   | Plat         | Panier       | Commande     | Compte       | Tableau      |
| ------------------------------ | ---------------- | ------------ | ------------ | ------------ | ------------ | ------------ | ------------ |
| FEAT-037 (départ)              | 12,8 s · 568 Kio | 14,4 s · 477 | 13,9 s · 445 | 13,6 s · 380 | 14,6 s · 401 | 11,6 s · 400 | 11,2 s · 304 |
| Code commun + police + liens   | 14,0 s · 524     | 13,2 s · 426 | 13,6 s · 395 | 12,6 s · 330 | 13,2 s · 356 | 13,0 s · 354 | 9,7 s · 266  |
| + styles dans la page (retiré) | 13,2 s · 574     | 18,2 s · 575 | 16,0 s · 484 | 15,6 s · 450 | 16,0 s · 496 | 11,6 s · 507 | —            |
| + AVIF (gardé)                 | 12,5 s · 430     | 13,0 s · 377 | 12,6 s · 373 | —            | —            | —            | —            |
| Final                          | 13,6 s · 471     | 13,4 s · 377 | 13,0 s · 373 | 12,5 s · 328 | 13,6 s · 354 | 11,6 s · 352 | 10,0 s · 262 |

La simulation compte les pages chargées d'avance (le navigateur s'y croit rapide) et le banc parle HTTP/1.1 : elle bouge
peu. La mesure réelle ci-dessous montre ce que vit un téléphone lent.

## Mesure réelle (`--real` : 1,5 s de latence par demande, 360 kbit/s, processeur ÷4) — `main` → FEAT-038

| Page             | Premier affichage | Contenu principal | Poids         | Répétitions                                        |
| ---------------- | ----------------- | ----------------- | ------------- | -------------------------------------------------- |
| Site, accueil    | 5,0 → 3,9 s       | 5,3 → 4,2 s       | 433 → 366 Kio | 1                                                  |
| Site, restaurant | 5,3 → 4,7 s       | 11,5 → 6,3 s      | 477 → 290 Kio | 4 et 5 (main : 5,6 s une fois, puis 11,3 à 11,5 s) |
| Site, plat       | 5,3 → 4,9 s       | 10,9 → 7,3 s      | 444 → 264 Kio | 1                                                  |
| Site, panier     | 4,7 → 3,9 s       | 13,8 → 12,8 s     | 380 → 248 Kio | 1                                                  |
| Site, commande   | 4,9 → 4,0 s       | 13,7 → 12,5 s     | 401 → 260 Kio | 1                                                  |
| Site, compte     | 4,9 → 3,9 s       | 12,2 → 11,1 s     | 399 → 250 Kio | 1                                                  |
| Console, tableau | 9,5 → 9,2 s       | 11,0 → 10,8 s     | 305 → 240 Kio | 4 et 2                                             |
| Console, menu    | 9,6 → 9,2 s       | 11,3 → 11,0 s     | 733 → 258 Kio | 4 et 2                                             |

Aucune page chargée d'avance dans la mesure réelle (0 demande `_rsc` sur toutes les pages, contre 15 en simulation).
En 4G lente (profil de Lighthouse), contenu principal 3,0 à 4,7 s (FEAT-037 : 3,2 à 4,8 s).

## Trouvé en mesurant

- **Régression de la console, corrigée** : avec le kit pris à ses sources, ses feuilles de style arrivaient en 7
  fichiers au lieu de 4 ; en HTTP/1.1, les scripts partaient 0,9 s plus tard et le tableau s'affichait 1,2 s plus tard
  qu'avant (12,2 s contre 11,0 s, 4 répétitions chacune), malgré 71 Kio de moins. La console garde la construction du
  kit (SDK et domaine pris aux sources) : 10,8 s. Sur le site, l'effet est inverse (3 à 7 feuilles au lieu de 7 à 10).
- **Vignettes du menu de la console** : photos d'origine pour des vignettes de 52 px (426 Kio) ; passées par
  l'optimiseur (SPEC-038-04-SC04).
- **Construit en sources, le kit est vérifié** : `useOverlay.ts` utilisait des hooks sans `'use client'` (corrigé).
- **Police réduite** : les 338 caractères gardés ont exactement les mêmes contours et la même chasse aux graisses 200,
  400, 600, 700 et 800 (1 690 comparaisons fontTools sur contours décomposés), crénage et substitutions gardés.
- **Le parcours de FEAT-037 échouait la nuit** (vu à 22 h 10 sur la reconstruction finale) : la règle des espèces
  refusait l'espèce au client neuf du jeu d'essai entre 22 h et 6 h. Corrigé dans le lanceur (SPEC-037-01 v2, R7),
  vérifié à 22 h 12 et avec les seules variables de la CI.
- **Hors périmètre, au plan** : le panier et les adresses lus deux fois (F-77) ; banc de mesure en HTTP/2 comme la
  production (F-78) ; la console n'affiche rien avant son code (F-79) ; `Access-Control-Max-Age` absent de l'API, chaque
  appel paie une autorisation CORS (B-83).
