# FEAT-051 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                                              |
| ----------------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2027-01-01 | `feature.md` transcrit des deux messages de l'utilisateur ; deux captures « actuel »                                               |
| Specs                   | fait   | 2027-01-01 | SPEC-051-01 à 11, les onze critères couverts ; SPEC-051-02 en v2 pour les coordonnées, SPEC-051-11 en v2 pour l'application client |
| Grill-me                | fait   | 2027-01-01 | Q01 et Q11 à Q16 tranchées par l'utilisateur, Q02 à Q10 hypothèses ; aucune ouverte                                                |
| Brief                   | fait   | 2027-01-01 | `brief.md`                                                                                                                         |
| Tests dérivés des specs | fait   | 2027-01-01 | unité ; SPEC-051-10 (les pages introuvables) relue dans le navigateur                                                              |
| Implémentation          | fait   | 2027-01-01 | le site, les deux consoles, les deux applications, le kit, le SDK ; rien côté serveur                                              |
| Revue qualité           | fait   | 2027-01-01 | `review.md`                                                                                                                        |
| PR                      | fait   | 2027-01-01 | `pr.md` prêt ; l'utilisateur a demandé l'envoi et la PR le 2027-01-01                                                              |

## Décisions

- L'utilisateur, le 2027-01-01 : toute la liste, dans son ordre, avec des essais légers ; il essaie ensuite lui-même. Les
  choix de l'agent, à confirmer pendant ses essais : `clarifications.md`.
- Le même jour, ensuite : commiter sur la branche locale et corriger les deux erreurs, sans rien envoyer (Q11, Q12) ; écrire
  « Conditions », « Confidentialité », « À propos » et « Contact », que ses spécialistes relisent (Q13) ; les nouvelles
  coordonnées de DJAFAT, partout (Q14) ; puis la phrase sous « Créer mon compte » et sous « Commander » (Q16, F-89), sur le
  site, et ensuite dans l'application client (0.59.2).
- Branche locale `feat/front-avant-essais` depuis `origin/main` 6249b15 (0.58.7) ; premier commit : `db6a48f`. Envoyée le même
  jour en 0.59.0 (`55571cc`), avec une seule recherche, celle de la barre (Q15) ; puis 0.59.1, le total de la barre du panier.

## Bloquants

- Aucun. Les PR #99 à #102 du propriétaire sont sur `main` (0.58.15), fusionné dans la branche le 2027-01-01. En production, « Appeler DJAFAT » du restaurant et du livreur appelle le numéro des commandes jusqu'à B-104.

## Dernière vérification

`pnpm verify:fast` sur `55571cc` et les modifications qui suivent (0.59.1), le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 84 essais du navigateur, sur les constructions de production de `21708a8`, lancés par groupes sur une base privée neuve : 84 passent, aucun sauté. Après la recherche unique (`55571cc`) et la correction de la barre du panier, les 37 essais du site, dont un nouveau (SPEC-028-01-SC07), relancés sur la construction de l'ensemble : 37 passent. Deux avaient d'abord échoué sur une base qui avait déjà servi ; ils passent sur une base neuve, comme en CI. Le tout premier passage, avant `db6a48f`, en avait un en échec, causé par cette feature (constat 1 de `review.md`) : corrigé dans le code, l'essai inchangé.

`verify --full` sur la fusion de `main` (0.58.15) dans la branche, `c7c2ca3`, le 2027-01-01, en deux parties lancées ensemble (`--only`), sur des bases privées neuves : 13 sur 13 (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck, lint, test, build, audit, test:int, e2e) ; les 85 essais du navigateur passent. Aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Ensuite, seuls ces documents changent, puis la 0.59.2. Gitleaks sur chaque commit : rien.

La 0.59.2 (la phrase dans l'application client), sur `bbe70a0` et ses modifications, le 2027-01-01, après la dernière : `pnpm verify:fast` passe (format, specs, hygiene, arch, lint 24 sur 24, typecheck 24 sur 24, tests unitaires 24 sur 24), aucun nouvel échec, aucun préexistant. L'application se construit pour iOS et Android (`expo export`). Ses deux écrans ont été relus dans Chrome, à 320 et 390 px, sur une copie web jetable et avec un faux serveur : la phrase est juste sous chaque bouton, les deux liens mènent à leur page, rien ne sort de l'écran. Pas relancés : `verify --full` et les essais du navigateur (sur le site, seul un commentaire change). Jamais essayé : un vrai téléphone.

## Reste à faire

- Les essais de l'utilisateur, point par point ; ce qu'il corrige entre dans cette branche.
- La relecture des quatre textes par ses spécialistes (F-03 au plan dit quoi vérifier), puis enlever « Texte provisoire ».
- La PR, ouverte à la demande de l'utilisateur ; puis, avec son accord, la fusion quand Linux et Windows sont verts.
- Sur le serveur, au prochain déploiement : les nouveaux numéros (B-107) et le numéro d'appel des deux autres portails (B-104).
- Sur un vrai téléphone Android : écouter la note vocale d'un client, et ouvrir les deux textes depuis l'application client.
