# feat(web): version 0.52.0, le site client fini avec le plan de suivi (FEAT-045)

<!--
Contenu de PR préparé par /feature-pr, en local : rien n'est envoyé sans l'accord de l'utilisateur. Dans le même
commit que le code : la version 0.52.0 (`package.json`) et sa ligne du journal de `docs/ROADMAP.md` ; F-04, F-06, F-73
et F-85 cochés, F-05 retiré, F-70 avec ses preuves (cochée avec la 0.52.1, après le passage Windows de cette PR) dans
`docs/PLAN-DE-SUIVI.md`, F-86 à F-88 ajoutés (chaque portail sa connexion et son inscription, FEAT-045-Q36), B-92 à
B-95 pour le propriétaire ; R-18 et R-25 notées dans `docs/REFONTE-CE-QUI-RESTE.md`. La synchronisation de `docs_2/`
(S-123) suit dans son propre commit.
-->

## Objectif

FEAT-045 — finir le site client (`apps/web`) avec ce que le plan de suivi y prévoit et ce que l'API permet déjà, avant
de passer à l'application livreur, puis aux consoles ; et, à la demande de l'utilisateur pendant la construction, que le
site ne parle qu'aux clients.

## Avant / après

|                                                   | Avant (`main`)                                                                                                                                                             | Après                                                                                                                                                                                                                                               |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Les autres portails sur le site                   | La bande « Travailler avec DJAFAT » à la fin de l'accueil, une section dans « À propos », une carte dans « Mon profil » : « Devenir livreur », « Inscrire mon restaurant » | Rien : l'accueil finit sur « Voir tous les restaurants », « À propos » dit ce qu'est DJAFAT, « Mon profil » n'a que le compte du client                                                                                                             |
| « Créer un compte »                               | « Quel compte voulez-vous créer ? » (Client, Livreur, Restaurant), puis « Étape 2 sur 3 », « Changer de type »                                                             | Le formulaire du client tout de suite. Le lien « Pas encore de compte ? » de l'application livreur ou de la console restaurant ouvre son formulaire en deux étapes, « Étape 1 sur 2 · Livreur », sans « Changer de type »                           |
| Un compte connecté qui suit ce lien               | « Mon profil », carte « Travailler avec DJAFAT » avec les deux inscriptions                                                                                                | « Mon profil » avec la seule carte de ce rôle (« Livreur » ou « Restaurant »), son formulaire ouvert                                                                                                                                                |
| Se connecter depuis ce lien                       | La connexion menait à l'accueil : le rôle était perdu                                                                                                                      | « Mon profil » avec la carte de ce rôle ; après WhatsApp, « Créer un compte » ouvre le formulaire du lien, le numéro rempli                                                                                                                         |
| Se déconnecter                                    | « Déconnexion » (page Compte), « Se déconnecter » (« Mon profil »)                                                                                                         | Inchangé : F-05 (« Se déconnecter de tous les appareils ») est retiré à la demande de l'utilisateur                                                                                                                                                 |
| Un paiement mobile money en attente               | « Choisir un autre moyen de paiement » montrait les moyens ; le paiement restait ouvert                                                                                    | « Payer autrement ? », puis les paiements en attente de la commande annulés un par un et les moyens permis proposés (un autre opérateur, les espèces) ; retrouvé après un rechargement de la page de la commande                                    |
| Après « J'ai payé »                               | Le lien restait ; un autre onglet ne savait rien                                                                                                                           | Ni lien ni espèces, dans cet onglet comme dans les autres, aussi pendant que la réponse se fait attendre ; « Vérification en cours… », ou « Le montant reçu ne correspond pas… » (la réponse la plus récente), dit partout et après un rechargement |
| « J'ai payé » et la fenêtre « Payer autrement ? » | La fenêtre n'existait pas                                                                                                                                                  | « J'ai payé » indisponible tant qu'elle est ouverte ; elle ne s'ouvre pas pendant qu'il attend sa réponse (FEAT-045-Q35)                                                                                                                            |
| Vider les instructions d'une adresse              | Le serveur les gardait (le livreur les lisait encore)                                                                                                                      | Effacées (`instructions: null`)                                                                                                                                                                                                                     |
| Liens du site                                     | Les routes typées jamais vérifiées (`.next` exclu)                                                                                                                         | Un lien vers une page qui n'existe pas fait échouer la vérification des types et la construction                                                                                                                                                    |
| Pages plus larges que l'écran                     | Vérifié à la main                                                                                                                                                          | `pnpm test:e2e`, 15 pages du site aux 7 tailles                                                                                                                                                                                                     |
| Serveur injoignable                               | Corrigé en 0.40.0, vérifié en partie                                                                                                                                       | Vérifié dans les quatre applications, jamais « Failed to fetch »                                                                                                                                                                                    |
| « WhatsApp » sur un petit téléphone               | Sortait de son bouton sous 370 px environ                                                                                                                                  | Un moyen de code par ligne sous 380 px                                                                                                                                                                                                              |

## Specs et critères couverts

`node scripts/pipeline/check-specs.mjs --matrix FEAT-045` : 0 erreur, 45 lignes ; six scénarios ont une preuve
manuelle (SPEC-045-02-SC15, SPEC-045-04-SC03, SPEC-045-06-SC01 à SC03, dans `progress.md`) ou de revue
(SPEC-045-06-SC04).

| Critère                      | Spec (version)              | Scénario         | Preuve                                                                                                                                              |
| ---------------------------- | --------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| FEAT-045-AC01                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC01 | `apps/web/src/app/page.spec.tsx`<br>`scripts/e2e/browser/home-and-list.spec.mjs`                                                                    |
| FEAT-045-AC01                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC02 | `apps/web/src/components/site/SiteFooter.spec.tsx`                                                                                                  |
| FEAT-045-AC02                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC03 | `apps/web/src/components/account/Steps.spec.tsx`                                                                                                    |
| FEAT-045-AC02                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC04 | `apps/web/src/components/account/Steps.spec.tsx`                                                                                                    |
| FEAT-045-AC01                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC05 | `apps/web/src/app/profil/Profil.spec.tsx`                                                                                                           |
| FEAT-045-AC02                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC06 | `apps/web/src/app/profil/Profil.spec.tsx`                                                                                                           |
| FEAT-045-AC01                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC07 | `apps/web/src/app/compte/CompteHub.spec.tsx`                                                                                                        |
| FEAT-045-AC02                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC08 | `apps/web/src/app/compte/CompteHub.spec.tsx`<br>`apps/web/src/app/profil/Profil.spec.tsx`                                                           |
| FEAT-045-AC02                | SPEC-045-01@3 (implemented) | SPEC-045-01-SC09 | `apps/web/src/app/compte/CompteHub.spec.tsx`                                                                                                        |
| FEAT-045-AC03                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC01 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC03                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC02 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC03                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC03 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC03                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC04 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC04                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC05 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC04                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC06 | `apps/web/src/lib/payment-change.spec.ts`                                                                                                           |
| FEAT-045-AC03                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC07 | `apps/web/src/components/PaymentPicker.spec.tsx`                                                                                                    |
| FEAT-045-AC05                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC08 | `apps/web/src/components/PaymentPicker.spec.tsx`                                                                                                    |
| FEAT-045-AC05                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC09 | `apps/web/src/components/PaymentPicker.spec.tsx`                                                                                                    |
| FEAT-045-AC06                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC10 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`<br>`apps/web/src/components/PaymentPicker.spec.tsx`                                              |
| FEAT-045-AC06                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC11 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC06                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC12 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`<br>`apps/web/src/components/PaymentPicker.spec.tsx`                                              |
| FEAT-045-AC06                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC13 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC06                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC14 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`                                                                                                  |
| FEAT-045-AC03, FEAT-045-AC05 | SPEC-045-02@3 (implemented) | SPEC-045-02-SC15 | _manual_                                                                                                                                            |
| FEAT-045-AC06, FEAT-045-AC03 | SPEC-045-02@3 (implemented) | SPEC-045-02-SC16 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`<br>`apps/web/src/components/PaymentPicker.spec.tsx`<br>`apps/web/src/lib/payment-change.spec.ts` |
| FEAT-045-AC04                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC17 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`<br>`apps/web/src/components/PaymentPicker.spec.tsx`                                              |
| FEAT-045-AC03                | SPEC-045-02@3 (implemented) | SPEC-045-02-SC18 | `apps/web/src/app/panier/MobileMoneyStep.spec.tsx`<br>`apps/web/src/components/PaymentPicker.spec.tsx`<br>`apps/web/src/lib/payment-memory.spec.ts` |
| FEAT-045-AC07                | SPEC-045-03@1 (implemented) | SPEC-045-03-SC01 | `apps/web/src/app/adresses/Adresses.spec.tsx`<br>`apps/web/src/lib/address-form-values.spec.ts`                                                     |
| FEAT-045-AC07                | SPEC-045-03@1 (implemented) | SPEC-045-03-SC02 | `apps/web/src/lib/address-form-values.spec.ts`                                                                                                      |
| FEAT-045-AC07                | SPEC-045-03@1 (implemented) | SPEC-045-03-SC03 | `apps/web/src/lib/address-form-values.spec.ts`                                                                                                      |
| FEAT-045-AC07                | SPEC-045-03@1 (implemented) | SPEC-045-03-SC04 | `scripts/e2e/browser/site-pages.spec.mjs`                                                                                                           |
| FEAT-045-AC08                | SPEC-045-04@1 (implemented) | SPEC-045-04-SC01 | `apps/web/src/lib/typed-routes.spec.ts`                                                                                                             |
| FEAT-045-AC08                | SPEC-045-04@1 (implemented) | SPEC-045-04-SC02 | `apps/web/src/lib/typed-routes.spec.ts`                                                                                                             |
| FEAT-045-AC08                | SPEC-045-04@1 (implemented) | SPEC-045-04-SC03 | _manual_                                                                                                                                            |
| FEAT-045-AC09                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC01 | `scripts/e2e/browser/site-pages.spec.mjs`                                                                                                           |
| FEAT-045-AC09                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC02 | `scripts/e2e/browser/site-pages.spec.mjs`                                                                                                           |
| FEAT-045-AC10                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC03 | `scripts/e2e/browser/network-cut.spec.mjs`                                                                                                          |
| FEAT-045-AC10                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC04 | `scripts/e2e/browser/network-cut.spec.mjs`                                                                                                          |
| FEAT-045-AC10                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC05 | `scripts/e2e/browser/network-cut.spec.mjs`                                                                                                          |
| FEAT-045-AC10                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC06 | `scripts/e2e/browser/network-cut.spec.mjs`                                                                                                          |
| FEAT-045-AC10                | SPEC-045-05@3 (implemented) | SPEC-045-05-SC07 | `scripts/e2e/browser/network-cut.spec.mjs`                                                                                                          |
| FEAT-045-AC11                | SPEC-045-06@1 (implemented) | SPEC-045-06-SC01 | _manual_                                                                                                                                            |
| FEAT-045-AC11                | SPEC-045-06@1 (implemented) | SPEC-045-06-SC02 | _manual_                                                                                                                                            |
| FEAT-045-AC11                | SPEC-045-06@1 (implemented) | SPEC-045-06-SC03 | _manual_                                                                                                                                            |
| FEAT-045-AC11                | SPEC-045-06@1 (implemented) | SPEC-045-06-SC04 | _review_                                                                                                                                            |

## Changements d'architecture

- `packages/sdk` : `payments.cancel(idempotencyKey, paymentId)` → `POST /payments/:id/cancel` (ajout seulement).
- `apps/web/src/lib` (logique client) : `payment-memory.ts` et `payment-change.ts` (nouveaux, partagés par le panier et
  la page de la commande) ; `session.ts` (la déconnexion oublie les paiements gardés) ; `checkout.ts` (`paymentKey` et
  ses changements) ; `address-form-values.ts` (`null` pour des instructions vidées) ; `account.ts`
  (`accountTypeFromQuery` à la place du choix du type).
- `packages/sdk/src/account-form.ts` : un commentaire seulement (une valeur inconnue de `?inscription=` donne `null`).
- Composants et pages : `MobileMoneyStep.tsx`, `PaymentPicker.tsx`, `ConfirmDialog.tsx` (`error`),
  `RegisterPanel.tsx`, `WorkSection.tsx`, `app/compte/page.tsx` (la suite d'une connexion depuis le lien d'un autre
  portail), `app/profil/page.tsx`, `app/page.tsx`, `app/a-propos/page.tsx` ; **`AccountTypeChoice.tsx` supprimé**.
- Outillage : `apps/web` `typecheck` = `next typegen` puis `tsc` (`.next` n'est plus exclu de `tsconfig.json`) ;
  `measure.mjs` gagne `--visitor`, `--runs`, `--out`, `--slow4g` (sans option, inchangé).
- Tests du navigateur : `site-pages.spec.mjs`, `network-cut.spec.mjs` (nouveaux), `home-and-list.spec.mjs` (l'accueil
  sans la bande) ; `run.mjs` intouché (la PR #78 du propriétaire le change).
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `packages/ui`, les deux
  consoles, l'application livreur ni l'application Expo (les tests du navigateur les ouvrent, sans les changer).
- Specs d'autres features : une note datée sur chaque règle ou scénario changé (SPEC-022-01 v4, SPEC-022-08 v7,
  SPEC-023-05 v3, SPEC-028-02 v2, SPEC-029-01 v3, SPEC-029-04 v4, SPEC-031-03 v2, SPEC-043-01 v5, SPEC-044-05 v3), leurs
  briefs réépinglés. Les specs de FEAT-045 : SPEC-045-01 v3, SPEC-045-02 v3, SPEC-045-03 v1, SPEC-045-04 v1,
  SPEC-045-05 v3, SPEC-045-06 v1.
- Baselines : aucune entrée ajoutée ni retirée (architecture, audit, échecs connus, hygiène).

## Vérifications exécutées

Sur `ec76a2e` : la branche committée, à jour de `main` 0.51.4, sans modification en cours.

`node scripts/pipeline/verify.mjs --full` — 2026-12-26, de 16:29 à 16:35 UTC (`verification.md`, `review.md`
section 1) :

| Classement        | Vérifications                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pass (13)         | `format`, `specs`, `hygiene`, `arch`, `pipeline-tooling`, `prisma`, `typecheck` (24/24), `lint` (24/24), `test` (24/24), `build` (16/16), `audit`, `test:int` (73 s), `e2e` (225 s, sur sa propre base) |
| nouvel échec      | aucun                                                                                                                                                                                                   |
| échec préexistant | aucun                                                                                                                                                                                                   |
| sauté             | aucun                                                                                                                                                                                                   |
| indisponible      | aucun                                                                                                                                                                                                   |

Avant l'envoi :

- `gitleaks` 8.24.3 sur les commits de la branche, comme la tâche de la CI (sans les fusions, premier parent) : rien.
  Le premier passage relevait deux `generic-api-key` dans `apps/web/src/lib/payment-memory.spec.ts` : la clé
  d'idempotence d'un paiement de test écrite en toutes lettres, pas un secret. Elle passe maintenant par une fonction,
  comme celle d'Airtel Money (la même valeur, les mêmes assertions) ; les commits, pas encore envoyés, ont été refaits
  avec ce seul changement.
- `pnpm check:audit` (16:22 UTC) : 69 avis, tous dans la base des avis ; aucune erreur, aucun avertissement.

En plus, sur le même code des applications (la mise à jour depuis `main` n'y touche pas ; depuis, seul ce fichier de
test a changé) :

- Le site, relancé sur `ec76a2e` : 637 tests (71 fichiers), dont 141 pour les paiements (mémoire 15, changement 15,
  page de la commande 50, panier 61). Chaque test d'un comportement corrigé a été vu en échec sur le code d'avant
  (`review.md`).
- Variantes du code des paiements, une à la fois : 24 à la quatrième vérification (23 font échouer un test, la 24ᵉ un
  test ajouté ensuite) ; 23 à la cinquième, arrêtée (18 ; des 5 autres, Y1 a reçu deux tests, vus en échec sans la
  garde, Y2 et Y3 sont laissés avec leur raison).
- Le banc, sur la construction de production (base neuve, fournisseurs simulés) : `home-and-list`, `site-pages`,
  `network-cut`, 18 sur 18 (1,7 min).
- R-18, sur la construction finale, 6 passages par mesure, accessibilité 100 : à 26 ms au plus de `main` (accueil
  4027,5 ms et Chez Fatimé 5773 ms en profil réel ; 1505,5 ms et 2042 ms en 4G lente) ; les éléments du LCP inchangés.
- Windows : le passage de cette PR (le 26 déc., sur `0e45cf2`) passe ; SPEC-029-03-SC01 en 535 ms, le plus lent des
  tests de connexion en 1 625 ms — F-70 cochée avec la 0.52.1.

Sur GitHub, la PR #82 sur `0e45cf2` : intégration, lint · types · tests · construction, installation sous Windows,
parcours du navigateur, gitleaks, pnpm audit — tout passe ; « docs (format · specs) » sauté, ses vérifications faites
par le travail principal.

## Captures

`docs/features/FEAT-045-site-fin-du-plan/assets/` : les références « actuel » (`main` 0.51.1, VIS01–VIS05 ; le site
n'a pas changé jusqu'à 0.51.4) et les captures d'exécution, prises sur la construction de production du banc et lues
une à une (`progress.md`) :

| Référence (avant)                                        | Exécution (après)                      | Constat                                                                                                                      |
| -------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| captures de FEAT-043 (`exec-accueil-visiteur-*.png`)     | `exec-accueil-visiteur-{390,1366}.png` | « Voir tous les restaurants », puis le pied de page ; plus de bande                                                          |
| —                                                        | `exec-a-propos-390.png`                | Le titre et ce qu'est DJAFAT, rien d'autre                                                                                   |
| FEAT-022-VIS01 (le choix du type)                        | `exec-inscription-client-390.png`      | Le formulaire du client tout de suite                                                                                        |
| —                                                        | `exec-inscription-livreur-390.png`     | `?inscription=livreur` : « Étape 1 sur 2 · Livreur » (à droite), « Vous », « Continuer »                                     |
| `actuel-compte-390.png`                                  | `exec-compte-390.png`                  | « Déconnexion » seule, comme avant                                                                                           |
| `actuel-profil-bas-1366.png`                             | `exec-profil-bas-1366.png`             | Plus de carte « Travailler avec DJAFAT » ; « Se déconnecter »                                                                |
| —                                                        | `exec-profil-devenir-livreur-390.png`  | Le lien de l'application livreur, connectée : la carte « Livreur » seule                                                     |
| `actuel-panier-mm-390.png`, `actuel-commande-mm-390.png` | `exec-paiement-1` à `-5-*-390.png`     | Le paiement Airtel Money annulé sur le serveur, la commande partie en espèces                                                |
| `actuel-commande-mm-390.png`                             | `exec-paiement-6-jai-paye-390.png`     | Après « J'ai payé » : « Vérification en cours… », « J'ai payé » toujours là ; plus de lien pour changer de moyen, ni espèces |
| —                                                        | `exec-connexion-{320,360,390}.png`     | « Recevoir un code par » : rien ne dépasse                                                                                   |
| —                                                        | `exec-fe06-accueil-{390,1366}.png`     | La barre du site sur une ligne, son icône servie                                                                             |

Sur chaque page capturée : rien de plus large que l'écran ; ni « Travailler avec DJAFAT », ni « Devenir livreur », ni
« Inscrire mon restaurant », ni lien d'inscription d'un autre portail — sauf la page où le lien de l'application
livreur mène, qui montre son seul formulaire.

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide (`tasks` et `commands`), et le passage ci-dessus
n'en rencontre pas. Avant la mise à jour depuis `main`, `audit` échouait, hors de cette branche, sur 7 avis publiés
les 21 et 22 déc. (`cron-parser`, 1 modéré ; `domutils`, 2 élevés et 4 modérés) ; la PR #80 du propriétaire les
accepte avec leur raison dans `scripts/pipeline/baselines/audit.json` (à revoir au plus tard le 5 janv. 2027) : sur la
branche à jour, `audit` passe.

## Risques, exceptions, migrations, limites

- **Migrations** : aucune. **Rollback** : annuler le commit. La mémoire `djafat.payments` du navigateur reste lisible
  par une version plus ancienne, qui l'ignore.
- **Les inscriptions des livreurs et des restaurants passent encore par le site, jusqu'à ce que chaque portail ait la
  sienne** : l'utilisateur a tranché le 26 déc. (FEAT-045-Q36) — chaque portail a sa connexion et son inscription à
  son adresse (`livreur.djafat.com`, `resto.djafat.com`, `admin.djafat.com`). La connexion y est déjà ; l'inscription
  arrive avec la PR de chaque portail (F-86, F-87), qui retire du site son formulaire (`/compte?inscription=…`,
  `/profil?devenir=…`) ; le site n'en montre déjà plus rien. Rien de nouveau côté serveur. La console admin : F-88, à
  décider avant ce portail.
- **F-05 retiré** : rien de « Se déconnecter de tous les appareils » n'est livré. F-36 (console admin) en prévoit
  aussi un pour l'équipe : à redemander avant ce portail.
- **R-18 reste ouverte** : sous 2,5 s en 4G lente (la cible de `docs/03`) dès `main`, pas en 3G lente ; FEAT-045-Q12
  (quel profil compte) et la police sans préchargement (FEAT-038-Q01) attendent l'utilisateur.
- **Un paiement retrouvé seulement dans ce navigateur** : sur un autre téléphone, la page de la commande propose de
  nouveau les moyens (B-93). L'API accepte d'annuler un paiement en espèces, que le site ne demande jamais (B-94), et un
  paiement déjà déclaré payé (B-95) : le site ne le demande plus, mais une réponse perdue (réseau) ou un autre
  téléphone le peuvent encore ; l'argent envoyé ne se rapprocherait plus.
- **Les choix faits par hypothèse** (FEAT-045-Q28 à Q35, à confirmer) : entre autres, plus d'espèces proposées une
  fois « J'ai payé » répondu (Q34), « J'ai payé » indisponible tant que la fenêtre « Payer autrement ? » est ouverte
  (Q35), un changement arrêté en route qui ne remontre pas le paiement touché (Q28), la mémoire des paiements gardée
  quand la session expire (Q29).
- **Laissé, d'avant cette PR** : après un numéro refusé à l'inscription, taper dans un autre champ efface le message
  du serveur (`recheckLive`, `packages/sdk/src/form-checks.ts`, qui sert aussi d'autres formulaires).
- **F-70** : cochée avec la 0.52.1, après le passage Windows de cette PR (SPEC-029-03-SC01 en 535 ms ; `progress.md`).
- **La mise à jour depuis `main`** (`199c1cc`) : les PR #79, #80 et #81 du propriétaire (0.51.2 à 0.51.4 au journal ;
  rien dans `apps/`, `packages/` ni `scripts/e2e/`). Trois conflits, résolus : le journal de `docs/ROADMAP.md` (la
  ligne 0.52.0 au-dessus des trois siennes, chaque ligne relue contre la base commune), la version de `package.json`
  (0.52.0 ; la version de Node et la dépendance forcée de `main` gardées) et une ligne des objectifs de
  `docs/PLAN-DE-SUIVI.md` (§ 2.7 : celle du support, avec F-84, puis la nôtre, F-86 à F-88). Le reste du plan a
  fusionné seul, sans numéro en double (F-84 et B-91 au propriétaire, F-85 à F-88 et B-92 à B-95 à nous) ; ses lignes
  de résumé (en-tête, « La qualité ») gagnent F-04 et les autres tâches faites ici, avec la date (`ec76a2e`).
- **La PR #78 du propriétaire**, encore ouverte (0.51.5 sur sa branche ; le 26 déc., ses contrôles passent, celui des
  documents sauté par sa portée), change `scripts/e2e/browser/run.mjs`, que cette PR ne touche pas ; la seconde
  fusionnée prend le numéro suivant.
- **L'application client Expo** garde « Quel compte voulez-vous créer ? » (`apps/mobile`, après le pilote).
- **Les pages légales** parlent encore des livreurs et des restaurants, sans inviter à s'inscrire : leurs textes
  définitifs attendent F-03 (A-08).
- **Les commits de `docs_2/` qui partent avec cette PR** : `0a16ba7` (synchronisation S-121, la PR #77 fusionnée) et
  `422e33a` (S-122, les PR #78 à #81 du propriétaire lues), restés locaux depuis ; puis S-123 (ce travail, et les
  PR #79 à #81 fusionnées), dans son propre commit.
- Constats de la revue laissés, avec leur raison : `review.md`.
