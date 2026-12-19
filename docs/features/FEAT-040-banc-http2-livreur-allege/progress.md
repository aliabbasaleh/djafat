# FEAT-040 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                          |
| ----------------------- | ------ | ---------- | -------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-18 | Une série de quatre questions à choix                                                                          |
| Confirmation            | fait   | 2026-12-18 | « Yes, build directly »                                                                                        |
| Specs                   | fait   | 2026-12-18 | SPEC-040-01 (banc Caddy), 02 (mesure de référence), 03 (application livreur)                                   |
| Grill-me                | fait   | 2026-12-18 | Q01, Q02, Q04, Q08 tranchées ; Q03, Q05 à Q07 hypothèses                                                       |
| Tests dérivés des specs | fait   | 2026-12-18 | `served-like-production.spec.mjs` (Playwright, 1) ; le reste mesuré ou relu                                    |
| Implémentation          | fait   | 2026-12-19 | Banc par Caddy ; tree-shaking de l'application livreur gardé (plus léger, premier écran plus tôt)              |
| Vérification            | fait   | 2026-12-19 | Parcours vert (4 tests) par Caddy sur base neuve et reconstruction complète ; mesures ci-dessous ; sans Docker |

## Environnement

Docker Desktop (PostgreSQL du projet sur 55432, Redis index 13, Caddy `caddy:2.8.4-alpine`), base `djafat_e2e` neuve,
secrets jetables, seules les variables de la CI (`env -i`). Chrome 158, Node 22.23.4, Lighthouse 12.8.2. Les deux bancs
mesurent les mêmes sources (`main`, `af095e6`) ; pour le nouveau banc, elles sont reconstruites pour les adresses
HTTPS. Le Mac maintenu éveillé (`caffeinate`) : un premier passage réel, interrompu par la mise en veille, a été jeté et
refait.

## Le parcours par Caddy

`pnpm test:e2e` sur base neuve, reconstruction complète : 4 tests verts — écran d'attente de la console, commande livrée
avec le code, annulation par un admin, et le nouveau SPEC-040-01-SC01 (site, deux consoles, application livreur et API
en `h2`, compressés). Sans la commande `docker` : arrêt aussitôt, code 2, « Docker is not answering … start Docker ».
L'étape e2e de `verify --full` lit le même `docker info` (statut `null` sans Docker → « unavailable »).

## Mesure réelle, ancien banc → nouveau banc (`measure.mjs --real` : 1,5 s par demande, 360 kbit/s, processeur ÷4)

Premier affichage / contenu principal / poids. Ancien banc : deux passages identiques à 0,1 s près. Nouveau banc : deux
passages ; l'écart entre eux est donné quand il dépasse 0,1 s.

| Page             | Ancien banc (HTTP/1.1)  | Nouveau banc (Caddy, HTTPS, HTTP/2) | Écart                                                        |
| ---------------- | ----------------------- | ----------------------------------- | ------------------------------------------------------------ |
| Site, accueil    | 3,9 / 4,2 s / 368 Kio   | 3,8 / 4,1–4,2 s / 357 Kio           | égal                                                         |
| Site, restaurant | 4,7 / 6,3 s / 291 Kio   | 3,9 / 7,1–7,2 s / 278 Kio           | affichage −0,8 s ; contenu **+0,8 s** (photo, voir plus bas) |
| Site, plat       | 5,0–5,1 / 8,2 s / 265   | 3,9 / 6,4 s / 253 Kio               | **−1,1 / −1,8 s**                                            |
| Site, panier     | 3,9 / 11,3 s / 248 Kio  | 3,8–3,9 / 10,9 s / 238 Kio          | contenu −0,4 s                                               |
| Site, commande   | 4,9 / 12,8 s / 261 Kio  | 3,9 / 12,2–12,6 s / 248 Kio         | −1,0 / −0,2 à −0,6 s                                         |
| Site, compte     | 3,9 / 11,1 s / 251 Kio  | 3,8 / 10,9–11,0 s / 239 Kio         | −0,1 à −0,2 s                                                |
| Console, tableau | 3,8 / 10,8 s / 242 Kio  | 3,8–5,1 / 10,1–10,7 s / 233 Kio     | contenu −0,1 à −0,7 s                                        |
| Console, menu    | 3,8 / 12,7–12,8 s / 260 | 3,8 / 12,5–12,6 s / 247 Kio         | −0,2 s                                                       |
| Livreur, accueil | 11,7 / 13,5 s / 400 Kio | 12,0 / 13,7–13,8 s / 397 Kio        | +0,3 s                                                       |
| Livreur, gains   | 11,7 / 14,9 s / 402 Kio | 12,0 / 13,8 s / 397 Kio             | +0,3 / −1,1 s                                                |

Le nouveau banc dit à peu près la même chose que l'ancien en limitation réelle : quelques dixièmes de seconde, parfois
une seconde, dans un sens ou dans l'autre. Les pages au-dessus de 10 s le restent (panier, commande, compte, tableau
et menu de la console), l'application livreur aussi. Trois effets expliquent les écarts :

- **HTTP/2 demande tout en même temps** : les scripts du site arrivent 0,5 à 1,5 s plus tôt (plus de file d'attente à 6
  téléchargements), d'où les premiers affichages plus tôt. Mais tout se partage la même ligne lente : sur la page d'un
  restaurant, la photo de couverture (déjà en priorité haute) part plus tôt (3,3 s au lieu de 3,8 s) et arrive plus tard
  (7,1 s au lieu de 6,3 s), parce que les vignettes des plats et les scripts partent avec elle. C'est ce que vit un
  téléphone : une piste pour la suite (vignettes plus tard, en dessous de la ligne de flottaison).
- **La compression de Caddy** : le fichier de l'application livreur part en `zstd` au niveau rapide de Caddy (397 Kio)
  au lieu du `gzip` du petit serveur de test (377 Kio pour le même fichier) ; compressé à l'avance au plus fort (Brotli
  11), il ferait 300 Kio (293 Kio après tree-shaking). Piste au plan (fichiers compressés à l'avance), elle touche la
  configuration de la production.
- **HTTPS** : une poignée de main de plus à la première demande, noyée dans la latence de 1,5 s du profil.

## Mesure simulée, ancien banc → nouveau banc (profil par défaut de Lighthouse)

| Page             | Ancien banc            | Nouveau banc            |
| ---------------- | ---------------------- | ----------------------- |
| Site, accueil    | 2,8 / 16,0 s / 472 Kio | 2,8 / 6,4 s / 336 Kio\* |
| Site, restaurant | 3,6 / 12,8 s / 378 Kio | 2,8 / 10,8 s / 382 Kio  |
| Site, plat       | 3,6 / 13,9 s / 374 Kio | 2,4 / 10,0 s / 353 Kio  |
| Site, panier     | 2,4 / 12,8 s / 328 Kio | 2,4 / 9,6 s / 310 Kio   |
| Site, commande   | 3,2 / 13,3 s / 356 Kio | 2,8 / 10,6 s / 335 Kio  |
| Site, compte     | 2,8 / 10,0 s / 354 Kio | 2,4 / 8,4 s / 333 Kio   |
| Livreur, accueil | 1,6 / 12,6 s / 400 Kio | 2,0 / 11,3 s / 397 Kio  |
| Livreur, gains   | 9,6 / 12,5 s / 402 Kio | 10,0 / 11,3 s / 397 Kio |
| Console, tableau | 2,8 / 9,7 s / 263 Kio  | 2,4 / 8,4 s / 253 Kio   |
| Console, menu    | 2,8 / 10,3 s / 278 Kio | 2,4 / 8,0 s / 263 Kio   |

La simulation modélise HTTP/2 bien plus favorablement que ce que montre le navigateur ralenti (2 à 10 s de moins) : la
mesure réelle reste la référence (`FE-18`). \* Trois photos de l'accueil ont répondu 500 pendant ce passage simulé :
elles viennent de `pd.w.org` par internet, lent ce jour-là (7 à 13 s par photo, Next abandonne à 7 s) ; le second
passage réel les a toutes eues (200), ses chiffres sont valables.

## L'application livreur, tree-shaking d'Expo (nouveau banc, mesure réelle, deux passages de chaque côté)

| Construction              | Fichier principal : brut / envoyé par Caddy (`zstd`) | Accueil : affichage / contenu | Gains : affichage / contenu |
| ------------------------- | ---------------------------------------------------- | ----------------------------- | --------------------------- |
| Sans (`main`)             | 1 346 Kio / 397 Kio                                  | 12,0 / 13,7–13,8 s            | 12,0 / 13,8 s               |
| Avec (`build:web`, gardé) | 1 195 Kio / 382 Kio                                  | **11,6 / 13,3–13,4 s**        | **11,6 / 13,4 s**           |

Plus léger (−11 % brut, −15 Kio envoyés) et premier écran 0,4 s plus tôt : gardé (SPEC-040-03 R2). Le parcours complet
(connexion du livreur, course, livraison avec le code) passe avec cette construction. Les constructions du téléphone
n'ont pas l'option (relu : `platform === 'web'` seulement). Ce qui reste lourd, ce sont les bibliothèques elles-mêmes
(react-native-web, React, Expo Router, navigation) : mise à jour d'Expo au plan (F-80), fichiers compressés à l'avance
(F-81).

## Rapports gardés

`.cache/e2e/f040-old-sim`, `f040-old-real1`, `f040-old-real2` (ancien banc), `f040-new-sim`, `f040-new-real1`,
`f040-new-real2` (nouveau banc), `f040-ts-sim`, `f040-ts-real1`, `f040-ts-real2` (tree-shaking) ; constructions
`courier-before` et `courier-ts`.
