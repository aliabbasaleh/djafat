# feat(admin): version 0.56.0, la console prévient des livraisons sans livreur ou échouées (FEAT-049)

<!-- Contenu de PR préparé ; rien n'est envoyé sans l'accord de l'utilisateur. Les synchronisations de `docs_2/` (S-132, S-133)
sont sur la branche, dans leur propre commit, avant celui-ci. -->

## Objectif

Une commande que personne ne prend, ou une livraison qui échoue, ne se voyait nulle part dans la console admin. Elle
prévient maintenant les administrateurs et le support, sur chaque page. C'est la partie de F-45 mise à part ; la cloche
reste à faire.

## Avant / après

|                                     | Avant (`main`)                                                | Après                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Une commande « Prête » sans livreur | Rien ; il fallait ouvrir « Commandes » et comparer les heures | Après 5 minutes, une barre en haut de chaque page ; elle part quand un livreur accepte                |
| Une livraison déclarée échouée      | Rien ; la commande restait « En route »                       | La barre tout de suite, avec le motif du livreur ; elle reste, même la page rechargée, jusqu'à « Vu » |
| Plusieurs alertes                   | —                                                             | « 3 livraisons à traiter », la plus récente, « Voir » pour la liste et le panneau de chaque commande  |
| Le son                              | —                                                             | Un par nouvelle alerte ; « Son activé » / « Son coupé », gardé sur l'ordinateur                       |
| La finance                          | —                                                             | Rien ne change                                                                                        |

## Specs et critères couverts

SPEC-049-01 à 04 (v1, `implemented`) ; les sept critères AC01 à AC07 ; 15 scénarios, 14 prouvés par des tests, un par la
revue (le plan de suivi).

## Changements d'architecture

- `apps/admin` : `lib/delivery-alerts.ts` (les règles), `lib/alert-sound.ts`, `lib/realtime.ts`, `useDeliveryAlerts`,
  `DeliveryAlerts` ; la dépendance `socket.io-client` 4.8.1, celle des autres applications.
- `packages/sdk` : `admin.deliveries.get(id)` pour la route existante `GET /deliveries/:id` ; `Order.customerId`, déjà envoyé.
- Aucun changement dans `apps/api`, `apps/worker`, Prisma, `packages/core`, `packages/types`, `infra/`. Aucune baseline
  changée. Aucune migration.

## Vérifications exécutées

`verify --full` sur le code final, 2026-12-27 15:24 UTC : 13 vérifications sur 13 passent (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck 24/24, lint 24/24,
test 24/24, build 16/16, audit, test:int 73 s, e2e 651 s). Aucun nouvel échec, aucun préexistant, rien de sauté ni
d'indisponible.

## Captures

Six captures d'exécution dans `assets/exec-*.png` (320, 390 et 1366 px) et deux « actuel ».

## Risques et limites

- Une livraison échouée pendant qu'aucune page de la console n'est ouverte ne paraît pas ; la liste le dit.
- Le navigateur ne joue aucun son avant un premier clic : « Son coupé » s'affiche jusque-là.
- Au propriétaire : B-99 (le worker n'envoie jamais « aucun livreur trouvé ») et B-100 (`POST /deliveries` répond 500 en
  même temps que « Prête »).
- La revue est celle de l'auteur ; aucun essai sur un vrai téléphone.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
