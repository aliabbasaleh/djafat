# feat(web): version 0.34.0, la commande en une page — le paiement choisi avant « Commander » (FEAT-028)

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. La publication distante
(création de la PR sur GitHub) reste une étape humaine ou une intégration
DRAFT (docs/pipeline/draft-integrations.md).
-->

## Objectif

FEAT-028 — phase 2 de la refonte de l'interface : la page du panier devient la page de commande. Le client choisit où
livrer et comment payer, voit le total, commande en une fois ; avec le mobile money, il paie tout de suite, sur la même
page. Interfaces seulement : aucune ligne de `apps/api`, `apps/worker` ni `packages/core`, aucune migration ; seulement des
routes qui existent déjà.

## Avant / après

|                       | Avant (0.33.1)                                                                     | Après (0.34.0)                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `/panier`, téléphone  | plats, total, toutes les adresses à cocher, « Commander » ; restaurant non nommé   | restaurant, plats, « Livrer à » (adresse par défaut, repère, « Changer »), « Paiement », récapitulatif ; barre fixe « Total » et « Commander »  |
| `/panier`, ordinateur | une colonne                                                                        | deux colonnes : le récapitulatif et « Commander » à droite, qui restent en vue                                                                  |
| Paiement              | choisi après « Commander », sur la page de la commande (« Merci… » avant de payer) | choisi avant : espèces à la livraison ou mobile money ; le dernier choix retenu                                                                 |
| Mobile money          | instructions et « J'ai payé » sur la page de la commande, sans délai affiché       | sur la même page, juste après « Commander » : le temps qui reste sur les 15 minutes, Airtel Money ou Tigo Cash, les instructions, « J'ai payé » |
| Espèces refusées      | la cliente le découvre sur la page de la commande                                  | la même page le dit et propose le mobile money                                                                                                  |
| Délai passé           | la commande expire sans un mot sur la page du panier                               | « Le délai de paiement est passé » et « Recommander », qui remet les plats au panier                                                            |
| Page d'une commande   | moyens de paiement avec des émojis                                                 | icônes dessinées (billet, téléphone)                                                                                                            |

## Specs et critères couverts

Trois specs, toutes `implemented` : SPEC-028-01@1 (page de commande), SPEC-028-02@1 (commander et payer), SPEC-028-03@1
(page d'une commande, périmètre). Matrice `node scripts/pipeline/check-specs.mjs --matrix FEAT-028` (0 erreur) : les 16
scénarios sont reliés à un test, sauf SPEC-028-01-SC06 (Chrome, `progress.md`) et SPEC-028-03-SC02 (revue : aucun fichier
backend). Critères FEAT-028-AC01 à AC10 tous couverts.

## Changements d'architecture

- **Logique client** : `apps/web/src/lib/checkout.ts` — choix mémorisé (`localStorage`, `djafat.checkout`), moyens d'une
  commande (espèces, opérateurs), suite après « Commander », clé d'un paiement (`pay-<commande>-<opérateur>`), temps qui
  reste corrigé de l'horloge du téléphone.
- **Présentation** : `app/panier/page.tsx` (la page et ses étapes), `DeliverTo`, `PaymentChoice`, `MobileMoneyStep`,
  `PaymentTimeUp`, `Checkout.module.css` ; le panneau « Livrer à » de la barre s'ouvre depuis « Changer » par un événement
  du site ; `PaymentPicker` sans émojis ; `globals.css` garde la place de la barre fixe.
- **Kit** : deux icônes Lucide (`banknote`, `smartphone`) dans `@djafat/tokens/icons`, vérifiées par le test du kit.
- **Documents** : SPEC-027-04 v4 corrige `GET` en `POST /v1/carts/quote`.
- Aucune entrée de baseline ajoutée ni retirée ; aucune migration ; aucun test existant affaibli.

## Vérifications exécutées

`verify --full`, base de données neuve et isolée (`djafat_s067`), Redis 11, fournisseurs simulés, `NODE_ENV` retiré :
voir `verification.md` (rapport collé dans `review.md`). Aucun nouvel échec ; « NOT all green » parce que la suite
E2E n'existe pas encore (indisponible, comme pour chaque PR). `test:int` (75 s) passe sur la base neuve.

Dans Chrome, sur la construction de production de la branche (environnement privé, Airtel Money et Tigo Cash actifs avec
des numéros marchands d'essai) : `/panier` et l'étape du paiement aux 7 tailles — largeur du document = fenêtre, fin de
page au-dessus de la barre fixe, aucune erreur ; espèces, mobile money (deux opérateurs, « J'ai payé »), espèces refusées
(plafonds abaissés le temps de l'essai), délai passé (75 s le temps de l'essai) puis « Recommander », « Changer ».
Détails : `progress.md`, « Vérification visuelle ».

## Captures

`assets/exec-*.png` (10), face aux maquettes faisant foi `commande-attendu-telephone-1.png` (VIS03),
`-telephone-2.png` (VIS04) et `-ordinateur.png` (VIS05). Écarts gardés : le numéro qui a payé n'est pas espacé (comme
aujourd'hui) ; la carte du suivi de la page d'une commande garde son émoji (une phase plus tard).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide.

## Risques, exceptions, migrations, limites

- Pas de migration ; aucun changement de l'API ni de ses contrats.
- Avant « Commander », les opérateurs ne sont pas nommés de façon sûre : l'API ne les donne qu'une fois la commande créée
  (`GET /config/payment-methods` demande la ville). La ligne « Mobile money » reprend ceux de la dernière commande du
  navigateur. Sur la liste du propriétaire : ces moyens avant la commande, les espèces permises ou non avant la commande,
  la commande et son paiement en une seule demande, une note pour le livreur.
- Pas essayé sur un vrai téléphone ni avec un lecteur d'écran ; un transfert réellement reçu par DJAFAT n'a pas été
  simulé (la vérification reste « en cours » dans l'environnement privé).
- L'environnement de démonstration doit avoir des numéros marchands (`MOBILE_MONEY_WALLETS`) et les fournisseurs Airtel
  Money et Tigo Cash actifs pour proposer le mobile money ; sinon la page propose les espèces.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
