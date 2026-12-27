# FEAT-049 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

**verify:full** sur `99a5b11` + modifications non commitées — 2026-12-27T15:24:16Z (`verification.md`) : 13 vérifications sur 13 passent (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck 24/24, lint 24/24,
test 24/24, build 16/16, audit, test:int 73 s, e2e 651 s). Aucun nouvel échec, aucun préexistant, rien de sauté ni
d'indisponible. Après ce passage, seuls des documents ont changé ; `pnpm verify:fast` les a vus.

`check-specs --matrix FEAT-049` : 0 erreur ; 15 scénarios, 14 prouvés par des tests, SPEC-049-04-SC01 (le plan) relu ici.

Hors `verify` : la barre et la liste mesurées avec Verdana forcée (la largeur des polices Linux) aux 7 tailles, avant les
deux dernières retouches de « Vu » (constats 3 et 4) : rien ne sort.

## 2. Constats de revue

| #   | Sévérité         | Emplacement                                 | Constat                                                                                                                                                                                                                                                                  |
| --- | ---------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | mineur (corrigé) | `apps/admin/src/lib/realtime.ts`            | Une connexion refusée à l'entrée (la session expirée pendant la veille de l'ordinateur) n'était jamais reprise : plus aucune alerte en direct jusqu'au rechargement. La console renouvelle la session et se reconnecte, au plus une fois par minute. Un essai le prouve. |
| 2   | mineur (corrigé) | `apps/admin/src/lib/orders.spec.ts`         | `Order.customerId`, que le serveur envoyait déjà, est maintenant dans le SDK : une commande d'exemple d'un essai l'a reçu. Aucune valeur attendue changée.                                                                                                               |
| 3   | mineur (corrigé) | `DeliveryAlerts.tsx`                        | « Vu » ressemblait à du texte : c'est un bouton avec un contour, comme « Voir la commande ».                                                                                                                                                                             |
| 4   | mineur (corrigé) | `DeliveryAlerts.tsx`                        | « Vu » part avec son alerte et emportait le focus du clavier : il reste dans la liste. L'essai le vérifie.                                                                                                                                                               |
| 5   | note             | `apps/worker`, `dispatch.processor.ts`      | Le serveur n'envoie presque jamais « aucun livreur trouvé » : la console trouve elle-même ces commandes. Au propriétaire : B-99 (`WRK-03`).                                                                                                                              |
| 6   | note             | `deliveries.service.ts` (`createIfMissing`) | `POST /deliveries` au même instant que « Prête » répond 500. L'essai redemande. Au propriétaire : B-100 (`DLV-05`).                                                                                                                                                      |
| 7   | note             | `apps/restaurant/src/lib/realtime.ts`       | La console restaurant semble avoir le défaut du constat 1. Lu, pas essayé ; hors de cette feature.                                                                                                                                                                       |
| 8   | note             | `useDeliveryAlerts.ts`                      | Deux onglets de la console ouverts sonnent tous les deux.                                                                                                                                                                                                                |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; les deux alertes demandées, rien de plus. Une vraie livraison
  prise, retirée puis déclarée échouée par un livreur arrive en direct dans la console.
- **Régressions** : `layout.tsx` ne gagne que la barre et la liste ; la bannière hors connexion reste au-dessus.
- **Dépendances** : les règles dans `lib/`, sans React ; `socket.io-client` 4.8.1, la version des autres applications ;
  rien dans `apps/api`, le worker, Prisma, `packages/core`, `packages/types` ; aucune baseline changée.
- **Sécurité** : le serveur décide qui entre dans `admin:ops` ; la finance ne lit ni n'écoute rien ; le navigateur ne garde
  que des identifiants et une heure, jamais le motif ni un nom.
- **Charge** : une petite demande par minute et par console ouverte, et au plus 20 dates par lecture.
- **Visuel et accessibilité** : six captures d'exécution (320, 390 et 1366 px) ; une phrase lue une fois par alerte,
  sans suivre les minutes.
- **Plan (SPEC-049-04-SC01)** : F-45 reste ouverte pour la cloche ; B-27, A-19 et la règle 7 corrigées ; B-99 et B-100
  ajoutées.

## 3. Verdict

**Prêt pour la PR.** Aucun constat bloquant ou majeur ouvert. Limites : la revue est celle de l'auteur ; une livraison déclarée
échouée pendant qu'aucune page de la console n'est ouverte ne paraît pas ; le navigateur ne joue aucun son avant un
premier clic ; aucun essai sur un vrai téléphone.
