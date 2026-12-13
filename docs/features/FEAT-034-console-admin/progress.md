# FEAT-034 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                                                   |
| ----------------------- | ------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-12 | Trois séries de questions à choix ; captures de l'état actuel (VIS01 à VIS08)                                                           |
| Confirmation            | fait   | 2026-12-12 | « Build directly » : pas de maquette ; captures d'exécution à la fin                                                                    |
| Specs                   | fait   | 2026-12-12 | SPEC-034-01 à 07 ; SPEC-026-02 v3 et SPEC-026-03 v2 suivent (DOC-05, quatorze pages)                                                    |
| Grill-me                | fait   | 2026-12-13 | `clarifications.md` Q01 à Q11 et Q22 tranchées, Q12 à Q21 hypothèses ; aucune question bloquante ouverte                                |
| Brief                   | fait   | 2026-12-13 | épingle SPEC-034-01@2, 02@2, 03@2, 04@2, 05@1, 06@2, 07@1 (versions 2 après la revue)                                                   |
| Tests dérivés des specs | fait   | 2026-12-13 | logique cliente `apps/admin/src/lib/*.spec.ts` (orders, home, events, labels, paging, admin-emoji, admin-nav) ; SDK ; site ; restaurant |
| Implémentation          | fait   | 2026-12-13 | Accueil, Commandes en onglets et panneau, Événements bloqués, pages à neuf, trois nettoyages                                            |
| Vérification visuelle   | fait   | 2026-12-13 | Chrome sur la construction de production, environnement privé ; captures `assets/exec-*.png`                                            |
| Revue qualité           | fait   | 2026-12-13 | `spec-reviewer` (repris après une coupure réseau) : 1 majeur, 9 mineurs, 9 notes, aucun bloquant ; traités et revérifiés (`review.md`)  |
| PR                      | prêt   | 2026-12-13 | `pr.md` ; pas de commit ni de push avant la demande de l'utilisateur                                                                    |

## Intake (2026-12-12)

Base : `999eab8` (0.39.1, PR #54 fusionnée : la phase 5), branche `feat/console-admin`. Captures sur la construction de
production de la console (`next start`), environnement privé (base `djafat_nav`, Redis 12, fournisseurs simulés),
admin de test +23566000007.

Ce qui existait, par critère :

| Critère | Avant                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| AC01    | `app/admin/page.tsx` : le salut et cinq cartes de liens, aucun nombre (VIS01)                                                 |
| AC02    | une liste « Statut » en codes et un champ « ID restaurant » à taper ; états en anglais, sans nom de restaurant (VIS02, VIS03) |
| AC03    | pas de détail d'une commande ; « Annuler » seulement par l'API                                                                |
| AC04    | `GET /admin/outbox/stuck` existait sans page ni fonction du SDK                                                               |
| AC05    | codes anglais (`active`, `offline`, `cash`, `DJAFAT_REVENUE`), identifiants de livreurs, tableaux coupés (VIS04 à VIS08)      |
| AC06    | « Failed to fetch » du navigateur affiché tel quel (`packages/sdk/src/http.ts`)                                               |
| AC07    | SPEC-026-02 v2 décrivait le lien d'état remplacé par FEAT-032 ; `readNewOrders` et `AVAILABILITY` inutilisés                  |
| AC08    | trois tests de connexion du site tapaient lettre par lettre, près de 5 s sous Windows                                         |
| AC09    | listes plus larges qu'un téléphone                                                                                            |
| AC10    | —                                                                                                                             |

## Décisions

- Les réponses de l'utilisateur sont dans `clarifications.md` (Q01 à Q11) ; « Restyle only » garde le contenu et les
  actions de chaque page (`window.confirm` et `window.prompt` de la fiche d'un utilisateur compris).
- « Événements bloqués » juste avant « Paramètres », qui reste la dernière entrée de « Réglages » (SPEC-030-01 R1 ; son
  test l'a rappelé) : SPEC-034-04 v2.
- Sous 600 px, un choix « Étape » avec les nombres remplace les huit onglets (Q22) : SPEC-034-02 v2 ; confirmé par
  l'utilisateur le 2026-12-13 (« « Étape » dropdown (Recommended) »), plutôt que des onglets qui défilent.
- Le support ne peut pas lire `GET /admin/restaurants` : il prend le catalogue public (Q21), vu dans Chrome : SPEC-034-02
  v2, SC06.
- Correction du kit : `.tabList { position: relative }` (`packages/ui`) — les mots cachés des nombres des onglets
  (« , 8 commandes », placés en absolu) sortaient de la liste qui défile et élargissaient la page de 600 à 905 px.
- Cibles de 44 px sur téléphone (SPEC-034-07 R2) par CSS : cartes et pages des listes, Paramètres, fiche d'un
  utilisateur.

- Revue (2026-12-13) : le panneau ne peut pas montrer le livreur — `GET /orders/:id` ne le donne pas (`OrderDto` sans
  `courierId`, alors que le type du SDK le déclarait) et aucune route de l'équipe ne relie une commande à sa livraison :
  SPEC-034-03 v2, Q17 corrigée, le type du SDK rendu facultatif ; la ligne « Livreur » paraîtra dès que le serveur le
  donnera. Les autres constats : « Afficher plus » et les chiffres du jour sans doublon quand la liste bouge, nombres des
  onglets relus par restaurant seulement, messages d'erreur du serveur, message d'annulation dans le panneau, focus
  rendu, aucune lecture pendant la redirection du support, boucles de lecture testées, limites de 15 s retirées
  (TEST-10), mots des événements alignés sur le serveur, noms accessibles qui commencent par le texte visible
  (SPEC-034-01 v2, SPEC-034-04 v2, SPEC-034-06 v2, SPEC-022-07 v7).

## Pour le propriétaire du dépôt (serveur)

- Le livreur d'une commande pour l'équipe : `courierId` dans `GET /orders/:id`, ou la livraison d'une commande lisible
  par l'équipe (revue du 2026-12-13, SPEC-034-03 v2).

- Chercher une commande par numéro ou par date (`GET /admin/orders` ne prend que l'étape et le restaurant ; Q16).
- L'adresse, le paiement et l'historique d'une commande pour l'équipe (`GET /orders/:id` ne les donne pas ; Q17).
- Le nom du restaurant dans `GET /admin/orders`, ou une liste des restaurants lisible par le support (Q21).
- Une route des nombres (ce qui attend) et une des chiffres du jour : l'Accueil fait aujourd'hui une lecture par état
  et jusqu'à dix pages de commandes.

## Vérification dans Chrome (2026-12-13)

Construction de production (`next build`, `NEXT_PUBLIC_API_BASE_URL` sur l'API privée 3101), Chrome sans fenêtre.
Données du jour créées par les routes réelles : une commande livrée par le parcours du livreur (4 800 FCFA), une prête,
deux nouvelles ; trois événements bloqués ajoutés à la main dans la base privée (marqués, retirés ensuite) ; double
authentification de l'admin de test activée par `mfa/setup` puis `mfa/verify` (retirée ensuite).

- **Accueil** : « À traiter » avec ses cinq lignes, chaque lien nommé par sa phrase (« 3 demandes à vérifier ») ;
  « Aujourd'hui » : 4 passées, 1 livrée, 0 annulée, 4 800 FCFA (puis 5, 1, 3 après les annulations) ; « 3 événements
  bloqués — Voir » seulement quand il y en a (`exec-accueil-ordinateur.png`, `exec-accueil-sans-evenement.png`).
- **Commandes** : huit onglets avec leur nombre (Toutes 86, Nouvelles 2, En livraison 8…) ; « En livraison » mêle trois
  états, les plus récentes d'abord ; « Afficher plus » 50 → 86 ; le lien « 2 nouvelles commandes » de l'Accueil ouvre
  `?onglet=nouvelles` avec l'étape choisie ; à 390 px, « Étape » et des cartes.
- **Panneau** : à droite sur ordinateur, en bas sur téléphone ; une commande livrée n'a pas « Annuler la commande » ; le
  focus reste dans le panneau, Échap le ferme et rend le focus au numéro.
- **Annulation** : raison vide → « Indiquez la raison. » ; avec la raison → le code (428), saisi → « Commande
  DJF-B18DF9A3FF annulée. Si elle était payée, le remboursement est lancé (voir Remboursements pour les portefeuilles
  marchands). », `cancelled` en base, onglets à jour (Nouvelles 2 → 1, Annulées 43 → 44).
- **Support** : pas d'« Annuler la commande », pas d'« Événements bloqués » ; les noms des restaurants (après la
  correction Q21).
- **Événements bloqués** : « Commande passée » avec `order.placed` en petit, « commande ad039ce3 », « 10 essais »,
  « depuis 3 h » ; un type inconnu par son code ; « Voir l'erreur » seulement sur l'erreur coupée (`aria-expanded`).
- **Autres pages** : « Actif », « Suspendu / En pause / Ouvert », « Hors ligne », « Espèces », « En préparation »,
  « Revenus DJAFAT » avec son code ; les livreurs par nom et numéro (« +235 66 00 00 02 ») ; des cartes à 390 px.
- **Tailles** : les quinze pages, jamais plus larges que la fenêtre à 320, 360, 390, 600, 768, 905 et 1366 px ; aucune
  commande de moins de 44 px à 390 px ; aucun émoji à l'écran ; aucune erreur de console ni réponse 4xx (hors le 428
  attendu).

**Après la revue (2026-12-13)**, sur une nouvelle construction : l'Accueil montre « … » avant les nombres, puis
« Demandes à vérifier : 3 »… comme noms de liens et « Voir : 3 événements bloqués » ; changer d'onglet ne relit aucun
nombre (seulement la liste : la requête et sa vérification CORS) ; « Afficher plus » : 90 lignes, 90 différentes ;
annulation depuis « Toutes » : le message dans le panneau (`exec-annulation-panneau-message.png`), pas de ligne
« Livreur », Échap rend le focus au numéro ; depuis « Nouvelles » (la commande quitte la liste) : le focus va au contenu
de la page ; « Voir l'erreur — Paiement remboursé, paiement ad039ce3 » ; le support qui arrive sur `/admin` part vers
« Commande par téléphone » sans aucune lecture des commandes. Lignes de test et double authentification de test
retirées ensuite.

Trouvé dans Chrome et corrigé : les noms des restaurants pour le support (Q21) ; la page Commandes élargie de 600 à
905 px (le kit) ; les cibles de 36 et 40 px ; les quatre tuiles du jour étirées sur la largeur. Côté environnement :
la console avait gardé l'ancien SDK dans le cache de `next build` (`.next/cache`, local seulement — `api.admin.outbox`
absent, l'Accueil ne lisait rien sans erreur visible) : reconstruite après suppression de `.next`.
