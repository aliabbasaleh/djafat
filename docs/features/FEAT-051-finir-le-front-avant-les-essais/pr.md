# feat: version 0.59.0, ce qui manquait au frontend avant les essais (FEAT-051)

<!-- Contenu de PR préparé ; rien n'est envoyé sans l'accord de l'utilisateur. La synchronisation de `docs_2/` (S-137 à S-139) est
sur la branche, dans son propre commit, avant celui-ci. La PR #99 passe d'abord. -->

## Objectif

Tout ce que l'on savait manquer aux applications, et que le serveur permet déjà, avant que l'utilisateur essaie les portails un
par un. **Rien ne change côté serveur.**

## Avant / après

|            | Avant (`main`)                                              | Après                                                                                                                 |
| ---------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Livreur    | Ne voit pas l'argent à prendre                              | Le montant au-dessus du grand bouton, ou « Déjà payé », « Paiement par transfert annoncé », « Montant à vérifier »    |
| Livreur    | « Appelez DJAFAT », sans numéro                             | « Appeler DJAFAT » et WhatsApp, là où l'application le dit ; la note vocale du client se lit aussi sur Android        |
| Site       | Le panier refuse en anglais                                 | Le plat en cause, avec « Retirer » ; « Restaurant fermé » avant de commander                                          |
| Site       | Rien quand le livreur part                                  | « Le livreur est parti avec votre commande », une fois, sur n'importe quelle page                                     |
| Restaurant | Une commande annulée disparaît                              | Une barre et un son jusqu'à « Vu » ; une cloche garde les nouvelles du jour ; « Support » donne WhatsApp et l'appel   |
| Admin      | Des refus en anglais, un relevé d'opérateur sans formulaire | Des refus en français ; « Saisir un relevé » dans Finance ; une cloche : livraisons à traiter et paiements à vérifier |

## Pour le propriétaire du backend

- **B-104, à faire** : en production, `NEXT_PUBLIC_DJAFAT_CALL_NUMBER` n'entre que dans la construction du site. Il le faut aussi
  pour `restaurant`, et `EXPO_PUBLIC_DJAFAT_CALL_NUMBER` pour `caddy` (l'application livreur). D'ici là, rien ne casse :
  « Appeler DJAFAT » appelle le numéro des commandes, que ces deux constructions reçoivent déjà.
- Les écrans comptent sur ce que le serveur envoie déjà : `amountToCollect`, `doorTransferDeclared` et `courierFeeInPool` dans
  les courses ; `details.cartItemId` pour un plat refusé ; `payment.needs_review` avec `orderId` et `aggregateId` dans
  `admin:ops` ; la phrase `Expected net …` d'un relevé, pour le montant attendu.
- Les refus de l'équipe ont souvent le même code (`VALIDATION_ERROR`, `FORBIDDEN`) : la console les distingue par leur phrase
  anglaise. Un code par refus serait plus sûr.

## Specs et critères couverts

SPEC-051-01 à 10 (v1, `implemented`) ; les dix critères AC01 à AC10. Au plan : F-11, F-21, F-35, F-45 et F-53.

## Changements d'architecture

- `packages/sdk` : `support.ts` (les liens vers DJAFAT), `refusals.ts` (un refus en français), `admin.finance.recordSettlement`.
- `packages/ui` : la cloche dans le cadre des consoles (`AppShell`, `ShellBell`).
- Les règles de chaque écran dans le `lib/` de son application, sans React.
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `infra/`. Aucune baseline
  changée, aucune dépendance, aucune migration. Une variable publique nouvelle, facultative : `EXPO_PUBLIC_DJAFAT_CALL_NUMBER`.

## Vérifications exécutées

`pnpm verify:fast` sur `6249b15` + modifications non commitées, le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 79 essais du navigateur, sur les constructions de production du code final, lancés par groupes sur la base privée : 79 passent, aucun sauté. Le premier passage en avait un en échec, causé par cette feature (constat 1 de `review.md`) : corrigé dans le code, l'essai inchangé.

Pas lancés : `pnpm check:audit` (rouge sur `main` jusqu'à la PR #99), les essais d'intégration de l'API (aucun fichier du serveur ne change), `verify --full` et gitleaks (avant l'envoi).

## Captures

Dix-sept captures d'exécution dans `assets/exec-*.png` (320, 390 et 1366 px), sur les constructions de production.

## Risques et limites

- La note vocale n'a pas été essayée sur un vrai téléphone ; un iPhone ne lit pas le format des navigateurs, et l'écran le dit.
- Les cloches ne gardent que ce que la console ouverte a vu, 24 heures, sur l'appareil (B-27, B-30 : temps réel seulement).
- La revue est celle de l'auteur ; des essais légers, comme demandé.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
