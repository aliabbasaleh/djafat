# feat: version 0.59.2, ce qui manquait au frontend avant les essais (FEAT-051)

<!-- Contenu de PR préparé ; rien n'est envoyé sans l'accord de l'utilisateur. Les synchronisations de `docs_2/` (S-137 à S-145) sont
sur la branche, dans leurs propres commits. Les PR #99 à #102 sont sur `main` (0.58.15). -->

## Objectif

Tout ce que l'on savait manquer aux applications, et que le serveur permet déjà, avant que l'utilisateur essaie les portails un
par un ; deux erreurs trouvées en route ; les textes du site ; les nouvelles coordonnées de DJAFAT. **Rien ne change côté
serveur.**

## Avant / après

|                    | Avant (`main`)                                                                      | Après                                                                                                                 |
| ------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Livreur            | Ne voit pas l'argent à prendre                                                      | Le montant au-dessus du grand bouton, ou « Déjà payé », « Paiement par transfert annoncé », « Montant à vérifier »    |
| Livreur            | « Appelez DJAFAT », sans numéro                                                     | « Appeler DJAFAT » et WhatsApp, là où l'application le dit ; la note vocale du client se lit aussi sur Android        |
| Site               | Le panier refuse en anglais                                                         | Le plat en cause, avec « Retirer » ; « Restaurant fermé » avant de commander                                          |
| Site               | Rien quand le livreur part                                                          | « Le livreur est parti avec votre commande », une fois, sur n'importe quelle page                                     |
| Restaurant         | Une commande annulée disparaît                                                      | Une barre et un son jusqu'à « Vu » ; une cloche garde les nouvelles du jour ; « Support » donne WhatsApp et l'appel   |
| Admin              | Des refus en anglais, un relevé d'opérateur sans formulaire                         | Des refus en français ; « Saisir un relevé » dans Finance ; une cloche : livraisons à traiter et paiements à vérifier |
| Site               | Un client connecté touche « + » : une ligne de plus, le compteur reste à 1          | Le compteur monte, une seule ligne par plat et par choix                                                              |
| Livreur            | Dans un navigateur, l'accueil à l'adresse de « Gains »                              | Chaque écran à son adresse, gardée après un rafraîchissement                                                          |
| Site               | « Conditions », « Confidentialité », « À propos », « Contact » : des ébauches       | Des textes complets, marqués « Texte provisoire » jusqu'à la relecture des spécialistes (F-03)                        |
| Site               | Rien ne dit que créer un compte ou commander vaut acceptation des conditions        | Une phrase sous « Créer mon compte » et sous « Commander », avec les deux textes à lire dans un autre onglet (F-89)   |
| Application client | Rien ne le dit non plus                                                             | La même phrase sous les deux boutons ; les deux textes s'ouvrent dans le navigateur du téléphone (F-89)               |
| Site               | Sur un petit téléphone, après une coupure, le texte du bouton cache la fin du total | Le total reste entier, le texte du bouton prend deux lignes                                                           |
| Site               | Deux recherches, la barre et un grand champ sur l'accueil et la liste               | Une seule, celle de la barre : elle montre le texte cherché, garde « Ouvert maintenant » et le tri, et s'efface       |
| Tous               | WhatsApp 66 86 89 73, appel 30 10 90 90                                             | WhatsApp 67 38 63 46 (il prend aussi les appels), appels 31 34 17 40, djafat235@gmail.com                             |

## Pour le propriétaire du backend

- **B-104, à faire** : en production, `NEXT_PUBLIC_DJAFAT_CALL_NUMBER` n'entre que dans la construction du site. Il le faut aussi
  pour `restaurant`, et `EXPO_PUBLIC_DJAFAT_CALL_NUMBER` pour `caddy` (l'application livreur). D'ici là, rien ne casse :
  « Appeler DJAFAT » appelle le numéro des commandes, que ces deux constructions reçoivent déjà.
- **B-107, au prochain déploiement** : les deux nouveaux numéros dans `.env.prod`, puis `install.sh`. `gen-secrets.sh` les a déjà
  (seul fichier d'`infra/` changé), mais il ne réécrit jamais un `.env.prod` existant.
- **B-105** : une seule ligne par plat dans le panier du serveur ; le site contourne. **B-106** : supprimer un compte à la
  demande, comme la page « Confidentialité » le promet ; avant l'ouverture.
- Les écrans comptent sur ce que le serveur envoie déjà : `amountToCollect`, `doorTransferDeclared` et `courierFeeInPool` dans
  les courses ; `details.cartItemId` pour un plat refusé ; `payment.needs_review` avec `orderId` et `aggregateId` dans
  `admin:ops` ; la phrase `Expected net …` d'un relevé, pour le montant attendu.
- Les refus de l'équipe ont souvent le même code (`VALIDATION_ERROR`, `FORBIDDEN`) : la console les distingue par leur phrase
  anglaise. Un code par refus serait plus sûr.

## Specs et critères couverts

SPEC-051-01 à 11 (`implemented`, SPEC-051-02 et SPEC-051-11 en v2) ; les onze critères AC01 à AC11. Au plan : F-11, F-21, F-35, F-45, F-53 et F-89 ; F-03
a ses brouillons. Les corrections et les textes : SPEC-041-02, SPEC-026-04, SPEC-028-01 et SPEC-031-03, `clarifications.md` Q11 à Q16. La recherche : SPEC-027-02, SPEC-043-01 et SPEC-043-04.

## Changements d'architecture

- `packages/sdk` : `support.ts` (les coordonnées de DJAFAT), `refusals.ts` (un refus en français), `admin.finance.recordSettlement`.
- `apps/web` : `InfoPage` (titres, articles numérotés, sommaire), la base des quatre pages de texte.
- `packages/ui` : la cloche dans le cadre des consoles (`AppShell`, `ShellBell`).
- Les règles de chaque écran dans le `lib/` de son application, sans React.
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types` ; dans `infra/`, seulement les deux
  numéros de `gen-secrets.sh`. Aucune baseline changée, aucune dépendance, aucune migration. Une variable publique nouvelle, facultative : `EXPO_PUBLIC_DJAFAT_CALL_NUMBER`.

## Vérifications exécutées

`pnpm verify:fast` sur `55571cc` et les modifications qui suivent (0.59.1), le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 84 essais du navigateur, sur les constructions de production de `21708a8`, lancés par groupes sur une base privée neuve : 84 passent, aucun sauté. Après la recherche unique (`55571cc`) et la correction de la barre du panier, les 37 essais du site, dont un nouveau (SPEC-028-01-SC07), relancés sur la construction de l'ensemble : 37 passent. Deux avaient d'abord échoué sur une base qui avait déjà servi ; ils passent sur une base neuve, comme en CI. Le tout premier passage, avant `db6a48f`, en avait un en échec, causé par cette feature (constat 1 de `review.md`) : corrigé dans le code, l'essai inchangé.

`verify --full` sur la fusion de `main` (0.58.15) dans la branche, `c7c2ca3`, le 2027-01-01, en deux parties lancées ensemble (`--only`), sur des bases privées neuves : 13 sur 13 (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck, lint, test, build, audit, test:int, e2e) ; les 85 essais du navigateur passent. Aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Ensuite, seuls ces documents changent, puis la 0.59.2. Gitleaks sur chaque commit : rien.

La 0.59.2 (la phrase dans l'application client), sur `bbe70a0` et ses modifications, le 2027-01-01, après la dernière : `pnpm verify:fast` passe (format, specs, hygiene, arch, lint 24 sur 24, typecheck 24 sur 24, tests unitaires 24 sur 24), aucun nouvel échec, aucun préexistant. L'application se construit pour iOS et Android (`expo export`). Ses deux écrans ont été relus dans Chrome, à 320 et 390 px, sur une copie web jetable et avec un faux serveur : la phrase est juste sous chaque bouton, les deux liens mènent à leur page, rien ne sort de l'écran. Pas relancés : `verify --full` et les essais du navigateur (sur le site, seul un commentaire change). Jamais essayé : un vrai téléphone.

## Captures

Vingt et une captures d'exécution dans `assets/exec-*.png` (320, 390 et 1366 px), sur les constructions de production.

## Risques et limites

- La note vocale n'a pas été essayée sur un vrai téléphone ; un iPhone ne lit pas le format des navigateurs, et l'écran le dit.
- Les cloches ne gardent que ce que la console ouverte a vu, 24 heures, sur l'appareil (B-27, B-30 : temps réel seulement).
- L'application client n'a jamais tourné sur un vrai téléphone ; elle est prévue après le pilote (F-60).
- Les textes ne sont pas validés par un juriste : « Texte provisoire » reste affiché jusque-là (F-03, A-08).
- La revue est celle de l'auteur ; des essais légers, comme demandé.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
