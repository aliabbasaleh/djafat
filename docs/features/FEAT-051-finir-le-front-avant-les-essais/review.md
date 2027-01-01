# FEAT-051 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

`pnpm verify:fast` sur `55571cc` et les modifications qui suivent (0.59.1), le 2027-01-01, après la dernière modification : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

Les 84 essais du navigateur, sur les constructions de production de `21708a8`, lancés par groupes sur une base privée neuve : 84 passent, aucun sauté. Après la recherche unique (`55571cc`) et la correction de la barre du panier, les 37 essais du site, dont un nouveau (SPEC-028-01-SC07), relancés sur la construction de l'ensemble : 37 passent. Deux avaient d'abord échoué sur une base qui avait déjà servi ; ils passent sur une base neuve, comme en CI. Le tout premier passage, avant `db6a48f`, en avait un en échec, causé par cette feature (constat 1 de `review.md`) : corrigé dans le code, l'essai inchangé.

`verify --full` sur la fusion de `main` (0.58.15) dans la branche, `c7c2ca3`, le 2027-01-01, en deux parties lancées ensemble (`--only`), sur des bases privées neuves : 13 sur 13 (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck, lint, test, build, audit, test:int, e2e) ; les 85 essais du navigateur passent. Aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Ensuite, seuls ces documents changent, puis la 0.59.2. Gitleaks sur chaque commit : rien.

La 0.59.2 (la phrase dans l'application client), sur `bbe70a0` et ses modifications, le 2027-01-01, après la dernière : `pnpm verify:fast` passe (format, specs, hygiene, arch, lint 24 sur 24, typecheck 24 sur 24, tests unitaires 24 sur 24), aucun nouvel échec, aucun préexistant. L'application se construit pour iOS et Android (`expo export`). Ses deux écrans ont été relus dans Chrome, à 320 et 390 px, sur une copie web jetable et avec un faux serveur : la phrase est juste sous chaque bouton, les deux liens mènent à leur page, rien ne sort de l'écran. Pas relancés : `verify --full` et les essais du navigateur (sur le site, seul un commentaire change). Jamais essayé : un vrai téléphone.

Hors `verify`, sur les constructions de production et le vrai serveur (base privée) : chaque écran nouveau ouvert dans Chrome, à
390 et 1366 px, et à 320 px pour ceux qui portent la cloche ou le montant ; rien ne sort de l'écran, aucune erreur de page. Le
relevé d'un opérateur enregistré avec la fenêtre du code de sécurité, puis « Écart à vérifier ». SPEC-051-10-SC01 et SC02 : les
deux pages introuvables relues de cette façon.

## 2. Constats de revue

| #   | Sévérité         | Emplacement                                      | Constat                                                                                                                                                                                                                                                                                    |
| --- | ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | majeur (corrigé) | `packages/ui/src/navigation/AppShell.tsx`        | Sur un téléphone, la cloche prenait la place de la loupe de la console admin, au bord droit (SPEC-047-05 R1). Trouvé par l'essai existant d'`admin-pages.spec.mjs`, resté tel quel : la cloche passe avant la loupe, essai ajouté.                                                         |
| 2   | mineur (corrigé) | `apps/web/src/components/site/OrderBar.tsx`      | Une lecture partie juste avant l'ouverture de la page de la commande pouvait faire répéter « Le livreur est parti » en la quittant ; essai ajouté, qui échoue sans la correction.                                                                                                          |
| 3   | mineur (corrigé) | `packages/ui/src/navigation/AppShell.module.css` | La cloche coupait le nom du restaurant à 320 et 390 px : il prend deux lignes.                                                                                                                                                                                                             |
| 4   | note             | `apps/courier/lib/voice-note.ts`                 | La note vocale n'a pas été essayée sur un vrai téléphone. Un iPhone ne lit ni le webm ni l'ogg des navigateurs : l'écran dit alors d'appeler le client.                                                                                                                                    |
| 5   | note             | `infra/deploy/` (B-104)                          | En production, le numéro d'appel n'entre que dans la construction du site : sans B-104, « Appeler DJAFAT » du restaurant et du livreur appelle le numéro des commandes.                                                                                                                    |
| 6   | note             | `apps/admin/src/lib/team-news.ts`                | Un paiement à vérifier, ou un échec, pendant que la console est fermée n'entre pas dans la cloche (B-27, temps réel seulement) : sa note le dit.                                                                                                                                           |
| 7   | note             | `apps/admin/src/lib/settlements.ts`              | Le montant attendu d'un relevé est relu dans la phrase anglaise du serveur (`Expected net …`) : si elle change, l'écart reste marqué, sans ce montant.                                                                                                                                     |
| 8   | note             | kit, `AdaptiveDialog`                            | Sur un téléphone, le focus sur le premier champ fautif d'un long formulaire cache son étiquette sous le titre ; déjà vrai pour les reçus, laissé au kit.                                                                                                                                   |
| 9   | majeur (corrigé) | `apps/web/src/lib/site-cart-store.ts`            | Sur `main` depuis FEAT-041 : pour un client connecté, « + » sur la carte d'un plat faisait une ligne de plus à chaque fois et le compteur restait à 1. Le faux serveur des essais ajoutait à la ligne, le vrai non : il fait maintenant comme le vrai. Au serveur : B-105.                 |
| 10  | mineur (corrigé) | `apps/courier/app/(app)/_layout.tsx`             | Sur `main` depuis FEAT-026, dans un navigateur : l'accueil s'affichait à l'adresse de « Gains », et un rafraîchissement ouvrait « Gains ».                                                                                                                                                 |
| 11  | mineur (corrigé) | `apps/web/src/app/confidentialite/page.tsx`      | L'ancien texte disait la position d'un livreur envoyée « pendant ses courses » ; l'application l'envoie tant qu'il est « En ligne ». Le nouveau texte le dit.                                                                                                                              |
| 12  | note             | `UsersService.deleteAndAnonymize` (B-106)        | « Confidentialité » promet la suppression d'un compte à la demande ; rien n'appelle encore cette fonction et elle n'efface pas tout. À faire avant l'ouverture.                                                                                                                            |
| 13  | mineur (corrigé) | inscription et commande d'un client (F-89)       | Le site ne disait nulle part que continuer vaut acceptation des conditions. Une phrase le dit sous les deux boutons (SPEC-051-11), confirmée par l'utilisateur.                                                                                                                            |
| 14  | mineur (corrigé) | `apps/web/src/app/panier/Checkout.module.css`    | Sur un petit téléphone, un contrôle atteint au clavier pouvait rester derrière la barre de « Commander » ; déjà possible avant, plus souvent avec la barre plus haute de F-89. Il remonte maintenant au-dessus ; l'essai SPEC-051-11-SC03 échoue sans la correction.                       |
| 15  | mineur (corrigé) | `apps/web/src/app/panier/Checkout.module.css`    | Sur `main` depuis FEAT-028 : sur un petit téléphone, après une coupure du réseau, « Réessayer l'envoi par Internet » cachait la fin du total (24 px à 360, 64 px à 320). Le total reste entier, le texte du bouton prend deux lignes ; l'essai SPEC-028-01-SC07 échoue sans la correction. |
| 16  | note             | `apps/mobile` (F-89)                             | La phrase de l'application client est relue dans un navigateur, à 320 et 390 px, avec un faux serveur ; l'application elle-même n'a jamais tourné sur un téléphone (F-60).                                                                                                                 |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; la liste de l'utilisateur, dans son ordre, et rien de ce qui attend le
  serveur.
- **Régressions** : tous les essais du navigateur qui existaient, sur la construction finale ; la sonnerie d'une nouvelle
  commande, la barre des livraisons et son son, la barre « Commande en cours » ne changent pas.
- **Dépendances** : les règles dans `lib/`, sans React ; rien dans `apps/api`, le worker, Prisma, `packages/core` ni
  `packages/types` ; dans `infra/`, seuls les deux numéros de DJAFAT écrits par `gen-secrets.sh`, à la demande de l'utilisateur ;
  aucune baseline changée, aucune dépendance ajoutée.
- **Sécurité** : le serveur décide de ce que chacun lit. Les cloches ne gardent sur l'appareil que des numéros de commande et, au
  restaurant, les plats : ni nom ni mots du livreur. La finance n'a pas de cloche.
- **Argent** : le montant à la porte vient du serveur, jamais calculé ; un montant absent n'est jamais dit « payé ». Le net d'un
  relevé est calculé en `bigint`, et la même clé d'idempotence repart après une coupure.
- **Visuel et accessibilité** : vingt et une captures d'exécution ; des mots et une icône, jamais la couleur seule ; `role="alert"`
  pour une commande annulée ; les cloches ont un nom qui dit le nombre de non lues.
- **Textes** : chaque phrase de « Conditions » et de « Confidentialité » relue contre le code (ce que lit un restaurant, quand la
  position part, ce que regarde la limite des espèces, quand une annulation est gratuite) ; aucune loi citée, aucune identité,
  aucun délai inventé ; « au cas par cas » là où DJAFAT n'a pas décidé (A-15 à A-17). La valeur juridique n'est pas vérifiée :
  c'est le travail des spécialistes (F-03, A-08).
- **Plan** : F-11, F-21, F-35, F-45, F-53 et F-89 cochées « FEAT-051, 0.59.0 » ; B-104 à B-107 ajoutées ; 0.59.0 dans
  `package.json` et le journal.

## 3. Verdict

**Prêt pour les essais de l'utilisateur, puis pour la PR.** Aucun constat bloquant ou majeur ouvert. Limites : la revue est celle
de l'auteur ; les essais sont légers, comme demandé ; aucun essai sur un vrai téléphone.
