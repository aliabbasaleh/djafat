# FEAT-037 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                                  |
| ----------------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-13 | Une série de quatre questions à choix (outil, lieu, parcours, suite des mesures)                                       |
| Confirmation            | fait   | 2026-12-13 | « Yes, build directly »                                                                                                |
| Specs                   | fait   | 2026-12-13 | SPEC-037-01 (parcours), 02 (CI et verify), 03 (mesures et corrections, réécrite après la mesure à cache vide)          |
| Grill-me                | fait   | 2026-12-13 | Q01 à Q04 tranchées, Q05 à Q11 hypothèses ; aucune question bloquante                                                  |
| Tests dérivés des specs | fait   | 2026-12-13 | `order-journey.spec.mjs` (SC01, SC02 de SPEC-037-01), `ProductCard.spec.tsx` (SPEC-037-03-SC03)                        |
| Implémentation          | fait   | 2026-12-13 | Lanceur, test, mesure, travail de la CI, étape de verify ; quatre corrections dans le kit et le site                   |
| Vérification            | fait   | 2026-12-13 | Parcours vert 5 fois de suite sur une base neuve ; deux mesures Lighthouse (cache gardé, puis vidé) et une en 4G lente |

## Environnement

Base `djafat_e2e` neuve (PostgreSQL de Docker, port 55432) migrée et remplie par le jeu d'essai, Redis index 13, secrets
jetables de l'environnement privé ; jamais la base de développement. Chrome 158 du système. Node 22.23.4.

## Le parcours (SPEC-037-01)

| Passage  | Résultat                                                                                                                                                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Écriture | Quatre défauts du test corrigés : commentaire qui fermait le JSDoc, fenêtre de confirmation propre à une session (session neuve pour le navigateur), panier vide si on part avant la réponse de l'ajout, confirmation qui part seule au sixième chiffre |
| 1 à 3    | 2 réussis sur 2 à chaque fois (commande ≈ 5 s, annulation 8 à 40 s selon l'attente de la fenêtre de 30 s du code)                                                                                                                                       |
| 4        | Après reconstruction complète avec les corrections du kit et du site : 2 sur 2 (14 s et 15 s)                                                                                                                                                           |
| 5        | Titres des tests avec les numéros de scénario, base neuve : 2 sur 2 (6 s et 26 s) ; aucun processus sur les ports 3310 à 3314 après (SC03)                                                                                                              |

## Les mesures (SPEC-037-03)

Téléphone d'entrée de gamme, 3G lente (400 ms, 400 kbit/s, processeur ÷4). Plus grand affichage (LCP) et décalage (CLS).

| Page                    | 1re mesure (cache gardé)                  | Après corrections, cache vidé            | 4G lente, cache vidé |
| ----------------------- | ----------------------------------------- | ---------------------------------------- | -------------------- |
| Site, accueil           | a11y 96 (contraste), LCP 2,9 s, CLS 0,076 | a11y 100, LCP 12,8 s, CLS 0,076, 568 Kio | LCP 4,8 s            |
| Site, restaurant        | a11y 98 (titres), LCP 7,6 s               | a11y 100, LCP 14,4 s, 477 Kio            | LCP 4,1 s            |
| Site, plat              | LCP 6,8 s, CLS 0,082                      | LCP 13,9 s, CLS 0,014, 445 Kio           | LCP 3,2 s            |
| Site, panier            | LCP —, 87 de performance                  | LCP 13,6 s, 380 Kio                      | LCP 3,8 s            |
| Site, suivi de commande | LCP 5,2 s, CLS 0,14                       | LCP 14,6 s, CLS 0,008, 401 Kio           | LCP 4,0 s            |
| Site, compte            | CLS 0,194                                 | LCP 11,6 s, CLS 0,001, 400 Kio           | LCP 3,3 s            |
| Livreur, accueil        | LCP 31 s, 1,35 Mo (non compressé)         | LCP 12,1 s, 400 Kio                      | LCP 3,8 s            |
| Livreur, gains          | LCP 31 s                                  | LCP 12,5 s, 402 Kio                      | LCP 3,7 s            |
| Restaurant, tableau     | a11y 100, LCP 4,0 s                       | LCP 11,2 s, 304 Kio                      | LCP 3,2 s            |

Les deux premières colonnes ne se comparent pas pour la vitesse : la première mesure gardait le cache d'une page à
l'autre (défaut du script, trouvé en comparant l'accueil et la page du restaurant, corrigé). Ce qui se compare :
l'accessibilité (96 et 98 → 100), le décalage (0,194, 0,14, 0,082 → sous 0,02), les photos de plat (fichier de 192 px,
6 à 14 Kio au lieu de 9 à 21 Kio) et l'application livreur mesurée compressée comme en production.

## Trouvé en mesurant

- Le premier chargement de chaque page est lourd (300 à 570 Kio) : React et Next ≈ 100 Kio compressés, la police
  59 Kio, le code commun ≈ 80 Kio. Grave en 3G lente (11 à 15 s), correct en 4G lente (3,2 à 4,8 s). Au plan : F-75
  (site et consoles), F-76 (application livreur).
- L'accueil garde un décalage de 0,076 (une section qui grandit au chargement), sous le seuil de 0,1.
- Le serveur limite à trois codes de connexion par numéro et par 10 min : entre deux mesures, le compteur a été vidé
  dans le Redis de test.

## Trouvé au premier passage en CI (PR #66)

Le travail `e2e` a échoué : l'API refusait de démarrer (« Invalid environment » : `OBJECT_STORAGE_ENDPOINT`,
`OBJECT_STORAGE_REGION`, `OBJECT_STORAGE_BUCKET`, `OBJECT_STORAGE_ACCESS_KEY_ID`, `OBJECT_STORAGE_SECRET_ACCESS_KEY`,
`PAYMENT_WEBHOOK_BASE_URL` exigés). En local, le `.env` de test les donnait. `run.mjs` met des valeurs de remplissage
quand ils manquent (le stockage sur disque ne s'en sert pas) et l'adresse de rappel des paiements de l'API du test.
Vérifié en local avec les seules variables du travail de la CI (`env -i`, base neuve) : 2 sur 2. Version 0.44.1.

## Trouvé de nuit (FEAT-038, 0.45.0)

À 22 h 10 (N'Djamena), le parcours a échoué sur une base neuve : « Aucun moyen de paiement n'est disponible pour cette
commande ». La règle des espèces (FEAT-015) retire 15 points à un compte sans livraison entre 22 h et 6 h ; le client
neuf du jeu d'essai tombait à 25, sous les 30 qu'il faut. Le lanceur vieillit maintenant ce compte de 30 jours dans la
base de test (SPEC-037-01 R7, v2). Vérifié à 22 h 12 sur une base neuve, puis avec les seules variables de la CI : 2 sur
2 chaque fois.
