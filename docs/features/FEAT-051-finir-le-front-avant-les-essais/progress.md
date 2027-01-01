# FEAT-051 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                 |
| ----------------------- | ------ | ---------- | ------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2027-01-01 | `feature.md` transcrit des deux messages de l'utilisateur ; deux captures « actuel »  |
| Specs                   | fait   | 2027-01-01 | SPEC-051-01 à 10, les dix critères couverts ; SPEC-051-02 en v2 pour les coordonnées  |
| Grill-me                | fait   | 2027-01-01 | Q01 et Q11 à Q14 tranchées par l'utilisateur, Q02 à Q10 hypothèses ; aucune ouverte   |
| Brief                   | fait   | 2027-01-01 | `brief.md`                                                                            |
| Tests dérivés des specs | fait   | 2027-01-01 | unité ; SPEC-051-10 (les pages introuvables) relue dans le navigateur                 |
| Implémentation          | fait   | 2027-01-01 | le site, les deux consoles, l'application livreur, le kit, le SDK ; rien côté serveur |
| Revue qualité           | fait   | 2027-01-01 | `review.md`                                                                           |
| PR                      | fait   | 2027-01-01 | `pr.md` prêt ; rien n'est envoyé sans l'accord de l'utilisateur                       |

## Décisions

- L'utilisateur, le 2027-01-01 : toute la liste, dans son ordre, avec des essais légers ; il essaie ensuite lui-même. Les
  choix de l'agent, à confirmer pendant ses essais : `clarifications.md`.
- Le même jour, ensuite : commiter sur la branche locale et corriger les deux erreurs, sans rien envoyer (Q11, Q12) ; écrire
  « Conditions », « Confidentialité », « À propos » et « Contact », que ses spécialistes relisent (Q13) ; les nouvelles
  coordonnées de DJAFAT, partout (Q14).
- Branche locale `feat/front-avant-essais` depuis `origin/main` 6249b15 (0.58.7) ; version 0.59.0 pour le tout, puisque rien n'est
  encore envoyé. Premier commit : `db6a48f`.

## Bloquants

- Pour la PR : le contrôle `audit` de `main` est rouge tant que la PR #99 du propriétaire n'est pas fusionnée.
- Rien d'autre. En production, « Appeler DJAFAT » du restaurant et du livreur appelle le numéro des commandes jusqu'à B-104.

## Dernière vérification

`pnpm verify:fast` sur `db6a48f` et les modifications qui suivent, le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 82 essais du navigateur, sur les constructions de production du code final, lancés par groupes sur une base privée neuve : 82 passent, aucun sauté. Le tout premier passage, avant `db6a48f`, en avait un en échec, causé par cette feature (constat 1 de `review.md`) : corrigé dans le code, l'essai inchangé.

Pas lancés : `pnpm check:audit` (rouge sur `main` jusqu'à la PR #99), les essais d'intégration de l'API (aucun fichier du serveur ne change), `verify --full` et gitleaks (avant l'envoi).

## Reste à faire

- Les essais de l'utilisateur, point par point ; ce qu'il corrige entre dans cette branche.
- La relecture des quatre textes par ses spécialistes (F-03 au plan dit quoi vérifier), puis enlever « Texte provisoire ».
- Sa réponse à F-89 : dire sous « Créer mon compte » et sous le bouton qui confirme une commande que continuer vaut acceptation.
- Avec son accord : `check:audit` et gitleaks le jour même ; l'envoi de la branche, la PR vers `main` après les PR #99, #100 et #101 du
  propriétaire, la fusion quand Linux et Windows sont verts.
- Sur le serveur, au prochain déploiement : les nouveaux numéros (B-107) et le numéro d'appel des deux autres portails (B-104).
- Sur un vrai téléphone Android : écouter la note vocale d'un client.
