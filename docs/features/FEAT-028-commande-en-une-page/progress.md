# FEAT-028 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                      |
| ----------------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-06 | code actuel lu et mesuré ; état actuel capturé (VIS01, VIS02) ; maquettes (VIS03 à VIS05)                  |
| Specs                   | fait   | 2026-12-06 | SPEC-028-01 (page de commande), -02 (commander et payer), -03 (page d'une commande, périmètre)             |
| Grill-me                | fait   | 2026-12-06 | aucune question bloquante ; FEAT-028-Q01 à Q06 (hypothèses techniques)                                     |
| Brief                   | fait   | 2026-12-06 | specs épinglées : 01@1, 02@1, 03@1                                                                         |
| Tests dérivés des specs | fait   | 2026-12-06 | 29 nouveaux tests citant les scénarios (logique 11, composants 18) ; chaque scénario mappé                 |
| Implémentation          | fait   | 2026-12-06 | `/panier` page de commande, étape du mobile money, délai passé ; icônes ; interfaces seulement             |
| Vérification visuelle   | fait   | 2026-12-06 | construction de production, environnement privé ; 10 captures `assets/exec-*` ; écart corrigé              |
| Revue qualité           | fait   | 2026-12-06 | `review.md` : 1 mineur corrigé, notes laissées avec leur raison ; aucun bloquant ni majeur                 |
| PR                      | prête  | 2026-12-06 | `pr.md` ; `verify --full` sans nouvel échec (`verification.md`) ; à publier quand l'utilisateur le demande |

## Intake (2026-12-06)

Branche `feat/commande-en-une-page`, partie de `main` à `1917a63` (0.33.1, la feature et ses maquettes). Code
actuel :

- AC01 à AC03 : `apps/web/src/app/panier/page.tsx` — panier, devis (`POST /v1/carts/quote`), « Adresse de
  livraison » avec toutes les adresses en boutons radio, « Commander » ; le restaurant n'est pas nommé pour un client
  connecté.
- AC04 à AC07 : `placeOrder` (même fichier) crée la commande « à payer » et ouvre `/commandes/<id>`, où
  `components/PaymentPicker.tsx` fait choisir et payer (`GET /v1/payments/methods-for-order/:id`,
  `POST /v1/payments`, `POST /v1/payments/:id/mobile-money/claim`). Une commande non payée expire après 900 s
  (`unpaid_order_ttl_seconds`), `expiresAt` dans la commande. Plusieurs paiements « en attente » sont permis tant que
  la commande est « à payer » (`payments.service.ts`, `doCreatePayment`) ; les espèces passent par la confiance du
  client (FEAT-015, `COD_LIMIT`) et `listMethodsForOrder` les retire si elles ne sont pas permises.
- Contrainte trouvée : avant la commande, `GET /config/payment-methods` ne rend rien sans la ville, que les données
  publiques d'un restaurant ne donnent pas ; la plupart des adresses n'ont pas de ville. D'où « espèces ou mobile money »
  avant « Commander », l'opérateur juste après (décision du 2026-12-06).
- AC08 : `PaymentPicker` porte des émojis (💵, 📱, 🧪).
- Environnement privé : la base de démonstration n'active que `cash` et `mock` ; pour essayer le mobile money,
  `MOBILE_MONEY_WALLETS=airtel_money=+23560000010,tigo_cash=+23560000020` et les fournisseurs `airtel_money` et
  `tigo_cash` actifs (`payment_provider_configs`, `payment_providers`).
- Relevé en passant : SPEC-027-04 écrit `GET /v1/carts/quote` ; la route est `POST` (SDK, code).

## Tests (2026-12-06)

| Fichier                                            | Niveau            | Tests | Scénarios                                                                |
| -------------------------------------------------- | ----------------- | ----- | ------------------------------------------------------------------------ |
| `apps/web/src/lib/checkout.spec.ts`                | logique           | 11    | SPEC-028-01-SC03, R3 ; SPEC-028-02-SC01, SC02, SC04 à SC06, R3, R10, R11 |
| `apps/web/src/app/panier/Checkout.spec.tsx`        | composant (jsdom) | 9     | SPEC-028-01-SC01 à SC05 ; SPEC-028-02-SC01, SC05, SC06, R6               |
| `apps/web/src/app/panier/MobileMoneyStep.spec.tsx` | composant (jsdom) | 8     | SPEC-028-02-SC02 à SC04, SC07, SC08, R5, R7, R12                         |
| `apps/web/src/components/PaymentPicker.spec.tsx`   | composant (jsdom) | 1     | SPEC-028-03-SC01                                                         |

Les deux icônes nouvelles passent le test du kit qui compare chaque dessin à `lucide` (`icon-nodes.spec.ts`).
Preuves hors tests automatiques : SPEC-028-01-SC06 dans Chrome (ci-dessous), la mise en page de SC02 aussi ;
SPEC-028-03-SC02 en revue. Un écart vu dans Chrome a d'abord été reproduit par un test : revenir à un opérateur
dont le paiement existait déjà ne le mémorisait pas (R10) ; le test a échoué, puis passé avec la correction.

## Implémentation (2026-12-06)

Interfaces seulement (FEAT-028-AC10) : aucun fichier de `apps/api`, `apps/worker`, `packages/core`, aucune migration.

- **Logique** : `lib/checkout.ts` — le choix mémorisé (`djafat.checkout`), les moyens d'une commande (espèces,
  opérateurs), la suite après « Commander », la clé d'un paiement, le temps qui reste.
- **`/panier`** (`app/panier/page.tsx`) : la page de commande (restaurant, plats, `DeliverTo`, `PaymentChoice`,
  récapitulatif, barre fixe sous 905 px, deux colonnes dès 905 px) ; après « Commander » : paiement en espèces, ou
  `MobileMoneyStep` (temps qui reste, opérateurs, instructions, « J'ai payé », autre moyen, temps réel), ou
  `PaymentTimeUp` (« Recommander ») ; un échec de paiement garde « Réessayer » et « Voir la commande ».
- **Barre du site** : le panneau « Livrer à » s'ouvre sur `djafat:open-address-panel` et annonce
  `djafat:addresses-changed` (FEAT-028-Q02).
- **Page d'une commande** : `PaymentPicker` sans émojis (icônes `banknote`, `smartphone`, ajoutées au kit).
- **Styles** : `Checkout.module.css` ; `globals.css` garde la place de la barre fixe (FEAT-028-Q06).
- Au passage : l'état vide du panier d'un client connecté prend l'icône dessinée du panier d'un visiteur ;
  SPEC-027-04 v4 corrige `GET` en `POST /v1/carts/quote` (relevé en S-071).

## Vérification visuelle (2026-12-06)

Construction de production de la branche (`next build` après `rm -rf .next`), servie sur 3200 devant l'API privée
(3101, base `djafat_nav`, Redis 12, fournisseurs simulés, Airtel Money et Tigo Cash actifs avec des numéros
marchands d'essai) ; Chrome sans tête. Cliente d'essai : Hawa Oumar, son panier de Chez Fatimé (5 000 FCFA avec la
livraison), « Maison · Moursal ». Captures : `assets/exec-*` (10).

| Scénario                | Résultat observé                                                                                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-028-01-SC01, SC06  | 390 : Chez Fatimé, les plats, « Livrer à » (Maison · Moursal, Près du marché, Changer), « Paiement », récapitulatif ; barre fixe « Total 5 000 FCFA » et « Commander » ; fin de page au-dessus de la barre |
| SPEC-028-01-SC02, SC06  | 1366 : récapitulatif et « Commander » en colonne de droite (x = 859), qui reste en haut au défilement (93 → 90 px) ; pas de barre fixe                                                                     |
| SPEC-028-01-SC06        | `/panier` et l'étape du paiement à 320, 360, 390, 768, 1024, 1366, 1920 : largeur = fenêtre ; barre fixe de 320 à 768, colonne dès 1024 ; fin de page visible ; aucune erreur                              |
| SPEC-028-01-SC04        | « Changer » ouvre le panneau « Livrer à » de la barre ; « Bureau · Chagoua » choisi → la section le dit                                                                                                    |
| SPEC-028-02-SC01        | espèces → `/commandes/<id>`, « Commande reçue »                                                                                                                                                            |
| SPEC-028-02-SC02 à SC04 | mobile money → « Payez votre commande », « Il reste 14:59 pour payer », Airtel Money (+235 60 00 00 10), Tigo Cash (+235 60 00 00 20), retour à Airtel ; « J'ai payé » → « Vérification en cours… »        |
| SPEC-028-02-SC05        | plafonds d'espèces abaissés (le temps de l'essai) → « Le paiement à la livraison n'est pas possible pour cette commande. » et le mobile money                                                              |
| SPEC-028-02-SC07        | délai réglé à 75 s (le temps de l'essai) → « Le délai de paiement est passé » ; « Recommander » → le panier revient                                                                                        |
| SPEC-028-03-SC01        | page d'une commande « à payer » : trois moyens, trois icônes dessinées                                                                                                                                     |

Écart trouvé puis corrigé : revenir à Airtel Money après Tigo Cash gardait Tigo Cash en mémoire (R10). Écarts
gardés : « Numéro qui a payé » s'affiche comme le compte le garde (`+23566555407`), comme aujourd'hui — la maquette
l'espace ; la carte du suivi « Choisissez comment payer » de la page d'une commande garde son émoji (suivi de
commande, une phase plus tard).

Non vérifié ici : un vrai téléphone et un lecteur d'écran ; un transfert réellement reçu par DJAFAT (la vérification
reste « en cours » dans l'environnement privé, faute de SMS de l'opérateur).

## Décisions

- Réponses et confirmation du 2026-12-06 : `feature.md`.
- Hypothèses techniques : `clarifications.md`.

## Bloquants

- Aucun.

## Dernière vérification

`verify --full` (2026-12-06, `1917a63` + modifications non commitées, base neuve `djafat_s067`, Redis 11, fournisseurs
simulés) : aucun nouvel échec ; tout passe, `test:int` compris (75 s) ; E2E indisponible (pas de suite versionnée).
Rapport : `verification.md`, collé dans `review.md`.

## Reste à faire

- Publier quand l'utilisateur le demande : commit (version 0.34.0 et ligne du journal déjà prêtes), audit `S-072` pour
  ce commit, `check:audit` du jour, scan des secrets, pull request vers `main`.
- Essayer sur un vrai téléphone, avec un lecteur d'écran, et avec un vrai transfert.
