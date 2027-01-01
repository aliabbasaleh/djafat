# FEAT-051 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                 |
| ----------------------- | ------ | ---------- | ------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2027-01-01 | `feature.md` transcrit des deux messages de l'utilisateur ; deux captures « actuel »  |
| Specs                   | fait   | 2027-01-01 | SPEC-051-01 à 10, les dix critères couverts                                           |
| Grill-me                | fait   | 2027-01-01 | Q01 tranchée par l'utilisateur, Q02 à Q10 hypothèses ; aucune ouverte                 |
| Brief                   | fait   | 2027-01-01 | `brief.md`                                                                            |
| Tests dérivés des specs | fait   | 2027-01-01 | unité ; SPEC-051-10 (les pages introuvables) relue dans le navigateur                 |
| Implémentation          | fait   | 2027-01-01 | le site, les deux consoles, l'application livreur, le kit, le SDK ; rien côté serveur |
| Revue qualité           | fait   | 2027-01-01 | `review.md`                                                                           |
| PR                      | fait   | 2027-01-01 | `pr.md` prêt ; rien n'est envoyé sans l'accord de l'utilisateur                       |

## Décisions

- L'utilisateur, le 2027-01-01 : toute la liste, dans son ordre, avec des essais légers ; il essaie ensuite lui-même. Les
  choix de l'agent, à confirmer pendant ses essais : `clarifications.md`.
- Branche locale `feat/front-avant-essais` depuis `origin/main` 6249b15 (0.58.7) ; version 0.59.0.

## Bloquants

- Pour la PR : le contrôle `audit` de `main` est rouge tant que la PR #99 du propriétaire n'est pas fusionnée.
- Rien d'autre. En production, « Appeler DJAFAT » du restaurant et du livreur appelle le numéro des commandes jusqu'à B-104.

## Dernière vérification

`pnpm verify:fast` sur `6249b15` + modifications non commitées, le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 79 essais du navigateur, sur les constructions de production du code final, lancés par groupes sur la base privée : 79 passent, aucun sauté. Le premier passage en avait un en échec, causé par cette feature (constat 1 de `review.md`) : corrigé dans le code, l'essai inchangé.

Pas lancés : `pnpm check:audit` (rouge sur `main` jusqu'à la PR #99), les essais d'intégration de l'API (aucun fichier du serveur ne change), `verify --full` et gitleaks (avant l'envoi).

## Reste à faire

- Les essais de l'utilisateur, point par point ; ce qu'il corrige entre dans cette branche.
- Avec son accord : le commit de `docs_2/` (S-137 à S-139), puis celui de la feature (0.59.0) ; `check:audit` et gitleaks le jour
  même ; l'envoi de la branche, la PR vers `main`, la fusion quand Linux et Windows sont verts.
- Sur un vrai téléphone Android : écouter la note vocale d'un client.
