# FEAT-052 — Avancement

| Étape                   | Statut | Date       | Notes                                                                               |
| ----------------------- | ------ | ---------- | ----------------------------------------------------------------------------------- |
| Intake                  | fait   | 2027-01-01 | `feature.md` transcrit des messages de l'utilisateur ; quatre captures « actuel »   |
| Specs                   | fait   | 2027-01-01 | SPEC-052-01 à 05, les sept critères couverts ; six specs déjà livrées mises à jour  |
| Grill-me                | fait   | 2027-01-01 | Q01 à Q05 tranchées par l'utilisateur, Q06 à Q13 hypothèses ; aucune ouverte        |
| Brief                   | fait   | 2027-01-01 | `brief.md`                                                                          |
| Tests dérivés des specs | fait   | 2027-01-01 | unité, intégration sur un vrai PostgreSQL, navigateur                               |
| Implémentation          | fait   | 2027-01-01 | l'API et sa base, le SDK, le kit, le site, les deux consoles, l'application livreur |
| Revue qualité           | fait   | 2027-01-01 | `review.md`                                                                         |
| PR                      | fait   | 2027-01-01 | PR #107, envoyée à la demande de l'utilisateur ; fusion quand tout est vert         |

## Décisions

- L'utilisateur, le 2027-01-01 : la partie serveur est faite par nous, tout de suite (Q01) ; l'application livreur à toutes les
  largeurs, comme le site (Q02) ; la page de suivi après l'envoi (Q03) ; beaucoup d'icônes (Q04) ; puis, pendant la construction :
  un restaurant ne crée jamais de catégorie, la liste est dans le système et l'admin y ajoute (Q05).
- Branche locale `feat/inscriptions-et-categories`, depuis `origin/main` 84908c5 (0.60.0) et la synchronisation S-149.
- La base locale de l'utilisateur a reçu les deux migrations et les soixante catégories pendant la construction : elles ajoutent
  seulement.

## Bloquants

- Aucun.

## Dernière vérification

`pnpm verify:fast` sur `e573386` et les modifications non commitées (0.61.0), le 2027-01-01, après la dernière modification du code : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

`test:int`, sur deux bases privées neuves et un vrai PostgreSQL : les 19 fichiers passent, 267 essais. `check:audit` : aucun avis nouveau. Gitleaks sur les fichiers changés : rien.

Les 92 essais du navigateur, en un seul passage sur une base privée neuve et les constructions de production, comme en CI : 92 passent, aucun sauté. Les écrans du livreur ont été mesurés aussi avec une police aussi large que celle de Linux.

En CI, sur la PR #107 (`845fc53`), 91 essais du navigateur sur 92 passent ; SPEC-041-01-SC01/SC02 échoue : il remontait la page pendant que le défilement vers « Boissons » durait encore (478, 485 puis 503 px dans la trace), et Chrome perd ce geste. 0.61.1 : l'essai attend l'arrêt de la page ; ses attentes ne changent pas. Sur le site local, il passe 30 fois sur 30 ; l'ancien y passait aussi, l'échec dépend de la vitesse de la machine.

Pas lancé : `verify --full` en une seule commande (ses parties l'ont été une à une, `check:pipeline` et `prisma validate` compris) ; un vrai téléphone, une vraie tablette ; un vrai serveur d'e-mail.

## Reste à faire

- Les essais de l'utilisateur, point par point.
- La fusion de la PR #107 quand Linux et Windows sont verts (accord donné le 2027-01-01).
- Au déploiement : les migrations, puis les données de référence (B-108).
- Plus tard : les icônes des catégories dans l'application client Expo (F-90, F-60).
