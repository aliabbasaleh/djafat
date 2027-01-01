# FEAT-051 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

`pnpm verify:fast` sur `6249b15` + modifications non commitées, le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 79 essais du navigateur, sur les constructions de production du code final, lancés par groupes sur la base privée : 79 passent, aucun sauté. Le premier passage en avait un en échec, causé par cette feature (constat 1) : corrigé dans le code, l'essai inchangé.

Pas lancés : `pnpm check:audit` (rouge sur `main` jusqu'à la PR #99), les essais d'intégration de l'API (aucun fichier du serveur ne change), `verify --full` et gitleaks (avant l'envoi).

Hors `verify`, sur les constructions de production et le vrai serveur (base privée) : chaque écran nouveau ouvert dans Chrome, à
390 et 1366 px, et à 320 px pour ceux qui portent la cloche ou le montant ; rien ne sort de l'écran, aucune erreur de page. Le
relevé d'un opérateur enregistré avec la fenêtre du code de sécurité, puis « Écart à vérifier ». SPEC-051-10-SC01 et SC02 : les
deux pages introuvables relues de cette façon.

## 2. Constats de revue

| #   | Sévérité         | Emplacement                                      | Constat                                                                                                                                                                                                                            |
| --- | ---------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | majeur (corrigé) | `packages/ui/src/navigation/AppShell.tsx`        | Sur un téléphone, la cloche prenait la place de la loupe de la console admin, au bord droit (SPEC-047-05 R1). Trouvé par l'essai existant d'`admin-pages.spec.mjs`, resté tel quel : la cloche passe avant la loupe, essai ajouté. |
| 2   | mineur (corrigé) | `apps/web/src/components/site/OrderBar.tsx`      | Une lecture partie juste avant l'ouverture de la page de la commande pouvait faire répéter « Le livreur est parti » en la quittant ; essai ajouté, qui échoue sans la correction.                                                  |
| 3   | mineur (corrigé) | `packages/ui/src/navigation/AppShell.module.css` | La cloche coupait le nom du restaurant à 320 et 390 px : il prend deux lignes.                                                                                                                                                     |
| 4   | note             | `apps/courier/lib/voice-note.ts`                 | La note vocale n'a pas été essayée sur un vrai téléphone. Un iPhone ne lit ni le webm ni l'ogg des navigateurs : l'écran dit alors d'appeler le client.                                                                            |
| 5   | note             | `infra/deploy/` (B-104)                          | En production, le numéro d'appel n'entre que dans la construction du site : sans B-104, « Appeler DJAFAT » du restaurant et du livreur appelle le numéro des commandes.                                                            |
| 6   | note             | `apps/admin/src/lib/team-news.ts`                | Un paiement à vérifier, ou un échec, pendant que la console est fermée n'entre pas dans la cloche (B-27, temps réel seulement) : sa note le dit.                                                                                   |
| 7   | note             | `apps/admin/src/lib/settlements.ts`              | Le montant attendu d'un relevé est relu dans la phrase anglaise du serveur (`Expected net …`) : si elle change, l'écart reste marqué, sans ce montant.                                                                             |
| 8   | note             | kit, `AdaptiveDialog`                            | Sur un téléphone, le focus sur le premier champ fautif d'un long formulaire cache son étiquette sous le titre ; déjà vrai pour les reçus, laissé au kit.                                                                           |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; la liste de l'utilisateur, dans son ordre, et rien de ce qui attend le
  serveur.
- **Régressions** : tous les essais du navigateur qui existaient, sur la construction finale ; la sonnerie d'une nouvelle
  commande, la barre des livraisons et son son, la barre « Commande en cours » ne changent pas.
- **Dépendances** : les règles dans `lib/`, sans React ; rien dans `apps/api`, le worker, Prisma, `packages/core`,
  `packages/types`, `infra/` ; aucune baseline changée, aucune dépendance ajoutée.
- **Sécurité** : le serveur décide de ce que chacun lit. Les cloches ne gardent sur l'appareil que des numéros de commande et, au
  restaurant, les plats : ni nom ni mots du livreur. La finance n'a pas de cloche.
- **Argent** : le montant à la porte vient du serveur, jamais calculé ; un montant absent n'est jamais dit « payé ». Le net d'un
  relevé est calculé en `bigint`, et la même clé d'idempotence repart après une coupure.
- **Visuel et accessibilité** : dix-sept captures d'exécution ; des mots et une icône, jamais la couleur seule ; `role="alert"`
  pour une commande annulée ; les cloches ont un nom qui dit le nombre de non lues.
- **Plan** : F-11, F-21, F-35, F-45 et F-53 cochées « FEAT-051, 0.59.0 », B-104 ajoutée ; 0.59.0 dans `package.json` et le
  journal.

## 3. Verdict

**Prêt pour les essais de l'utilisateur, puis pour la PR.** Aucun constat bloquant ou majeur ouvert. Limites : la revue est celle
de l'auteur ; les essais sont légers, comme demandé ; aucun essai sur un vrai téléphone.
