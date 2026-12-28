# Refonte de l'interface — ce qui reste

> Relevé le 19 déc. 2026 dans le code (`main` en 0.47.0), phase par phase, contre le plan de
> la refonte du 29 nov. (huit phases, 0 à 7). Les essais sur de vrais téléphones n'y sont pas : ils sont
> dans [`PLAN-DE-SUIVI.md`](PLAN-DE-SUIVI.md) (F-01, F-20, F-50).
>
> **Frontend seulement**, avec les routes qui existent déjà, sauf les lignes « attend le backend ».
> Cocher une ligne quand elle est fusionnée dans `main` **et** vérifiée dans un navigateur.
> R-01 à R-09 et R-12 : FEAT-041 (0.48.0), cochées dans sa pull request, vérifiées dans un navigateur aux 7 tailles d'essai.

## Les phases

| Phase                      | État                                                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Marque et kit            | Fait                                                                                                                                                        |
| 1 Navigation               | Fait (R-09 et R-12 : FEAT-041 ; R-10 et R-11 : FEAT-042)                                                                                                    |
| 2 Parcours de commande     | Commande (FEAT-028), restaurant, plat et panier (FEAT-041), suivi (FEAT-042), accueil et liste (FEAT-043), adresses et profil (FEAT-044) faits ; reste R-18 |
| 3 Connexion et inscription | Fait                                                                                                                                                        |
| 4 Console restaurant       | Fait                                                                                                                                                        |
| 5 Application livreur      | Fait (R-20 : FEAT-046, 0.53.0)                                                                                                                              |
| 6 Console admin            | Fait, sauf R-22 (attend B-98)                                                                                                                               |
| 7 Application client Expo  | Après le pilote (F-60 du plan de suivi)                                                                                                                     |

## 1. Site client — la fin de la phase 2

**Page d'un restaurant** (`apps/web/src/app/restaurants/[slug]/`)

- [x] **R-01** Les catégories en onglets, collés en haut, qui suivent le défilement.
- [x] **R-02** Une recherche dans le menu.
- [x] **R-03** Un « + » sur chaque plat : un plat sans options s'ajoute sans quitter le menu, puis le « + »
      devient un compteur.
- [x] **R-04** Une couverture moins haute (16:9 sur téléphone, bandeau sur ordinateur) ; sur ordinateur, le
      panier dans une colonne collée à côté du menu.

**Un plat**

- [x] **R-05** Le plat s'ouvre par-dessus le menu : fenêtre par le bas sur téléphone, au centre sur ordinateur.
      Un lien partagé ouvre toujours la page du plat.
- [x] **R-06** « Ajouter » reste sur le menu (aujourd'hui il mène au panier) : le nombre du panier bouge et un
      message dit « Ajouté · Annuler ».

**Panier**

- [x] **R-07** Retirer un plat demande d'abord « Retirer ce plat ? » (choix du 19 déc., au lieu d'« Annuler »
      après coup).
- [x] **R-08** Le minimum du restaurant : « Plus que 500 FCFA pour le minimum », et « Commander » qui dit ce
      qui manque.

**Sur toutes les pages** (fin de la phase 1)

- [x] **R-09** Le nombre du panier juste dans un deuxième onglet, et au retour sur la page.
- [x] **R-10** La barre « Commande en cours · En route › » jusqu'à la livraison (`GET /orders/mine` et le
      temps réel). Faite : FEAT-042 (0.49.0).
- [x] **R-11** Le bandeau « Hors connexion — nouvel essai automatique ». Fait (FEAT-042, 0.49.0) sans la
      promesse d'un nouvel essai : « Vous êtes hors connexion. Vérifiez votre réseau. », puis « De nouveau en
      ligne » ; la file des nouveaux essais reste F-82, au propriétaire.
- [x] **R-12** Le mini-panier sur ordinateur, sous le bouton du panier.

**Suivi d'une commande** (`/commandes/[id]`, jamais refaite)

- [x] **R-13** Les étapes avec des icônes dessinées (13 émoji dans `OrderTracker`), le code de livraison bien
      visible, l'aide. Fait : FEAT-042 (0.49.0). Appeler le livreur : **attend B-85** (F-83). L'heure d'arrivée :
      **attend B-42**.

**Accueil et liste des restaurants**

- [x] **R-14** Accueil : trois points de confiance (paiement à la livraison ou mobile money, livreurs du quartier,
      suivi en direct), la bande « Devenir livreur · Inscrire mon restaurant », « Recommander » la dernière
      commande d'un client connecté. Fait : FEAT-043 (0.50.0). La bande est retirée en 0.52.0 (FEAT-045) : le site
      ne parle qu'aux clients.
- [x] **R-15** Liste : une rangée de filtres collée en haut (Ouvert maintenant, Mieux notés, Plus rapides,
      catégories) au lieu du formulaire ; sur téléphone, le tri dans une fenêtre par le bas. Fait : FEAT-043 (0.50.0),
      sur une ligne à toutes les largeurs ; une catégorie cherche son nom, **attend B-86** pour un vrai filtre.

**Partout sur le site**

- [x] **R-16** (page du restaurant, page du plat et panier : FEAT-041 ; le reste : FEAT-042, 0.49.0, et une
      règle qui l'empêche de revenir sur tout `apps/web/src`) Remplacer les 30 émoji qui servent encore d'icônes (9 fichiers : `OrderTracker` 13, adresses 4,
      page du restaurant 3, `DoorPayment` 3, `LiveMap` 3, page du plat, page introuvable, note vocale,
      `WorkSection`). Les deux consoles et l'application livreur n'en ont plus.
- [x] **R-17** (FEAT-044, 0.51.0) Les formulaires des adresses (`/adresses`) et du profil (`/profil`) avec la même règle des
      erreurs que la connexion (FEAT-029) : erreur dite en quittant le champ, résumé, ce qui est tapé gardé.
- [ ] **R-18** La vitesse visée par le plan : contenu principal en moins de 2,5 s sur un téléphone ralenti.
      Aujourd'hui en 3G lente réelle : accueil 4,2 s, restaurant 6,3 s (`measure.mjs`, audit `FE-18`).
      **Mesurée de nouveau (FEAT-045, 0.52.0, 25 déc. ; visiteur, médiane de 6 passages)** : en 3G lente (`--real`),
      accueil 4,0 s et page d'un restaurant 5,8 s ; en 4G lente (`--slow4g`, la cible de `docs/03`), 1,5 s et 2,1 s ;
      `main` et la branche égaux, puis la construction finale (26 déc.) à 26 ms au plus de `main`. Essayés : les
      styles écrits dans la page (`experimental.inlineCss`) font gagner 1,2 s à l'accueil mais perdre 1,4 s à la page
      d'un restaurant (sa photo part plus tard) — retirés. En 3G lente, la page puis sa photo attendent chacune
      1,5 s : 2,5 s n'y est pas atteignable pour une page dont le contenu principal est une photo. Reste à décider
      quel profil compte (FEAT-045-Q12) ; une dernière piste, la police sans préchargement, défait FEAT-038-Q01 et
      attend l'accord de l'utilisateur. Aucune piste trouvée qui ne dépende que du serveur.

## 2. Application livreur

- [x] **R-20** Garder l'écran allumé tant que le livreur est « En ligne » (aujourd'hui l'Accueil le lui demande
      seulement) : `expo-keep-awake`, et le « Wake Lock » du navigateur pour la version web. Module natif : à
      faire avant la nouvelle construction de F-50. **Fait (0.53.0, 27 déc., FEAT-046)** : de « En ligne » à « Hors
      ligne », offre et course comprises, l'écran reste allumé ; il est rendu hors ligne ou à la déconnexion, et
      redemandé quand l'onglet revient ; la phrase de l'accueil le dit (« L'écran reste allumé tant que vous êtes en
      ligne : l'application sonne quand une course arrive. »). Vérifié dans Chrome sur le banc ; un vrai téléphone
      Android avec F-50 (SPEC-046-04-SC07).

## 3. Console admin

- [x] **R-21** « Panier moyen » dans les chiffres du jour (montant livré ÷ commandes livrées, déjà lus) ;
      « Livreurs en ligne » si `GET /admin/couriers` filtre par cet état (à vérifier). **Fait (FEAT-047, 0.54.0)** :
      six chiffres du jour, trois par ligne sur un ordinateur, deux sur un téléphone ; « Livreurs en ligne » lit le
      filtre par état de `GET /admin/couriers`, qui existe.
- [ ] **R-22** Trier les listes par colonne. **Attend B-98** (le tri côté serveur : trier dans le navigateur ne
      trierait que la page affichée ; FEAT-047).
- [x] **R-23** Une recherche générale (Ctrl K) : utilisateurs et restaurants (routes là) ; les commandes
      **attendent B-21**. **Fait (FEAT-047, 0.54.0)** : Ctrl K (⌘ K sur un Mac) ou « Rechercher » ouvrent la
      recherche des administrateurs (cinq utilisateurs et cinq restaurants au plus, au clavier) ; les commandes
      attendent toujours B-21.

## 4. Commun

- [x] **R-24** Un seul tableau (`DataTable`) dans `packages/ui`, au lieu des deux copies de l'admin et du
      restaurant. **Fait (FEAT-048, 0.55.0)** : celui de l'admin, avec ses cartes sous 600 px, dans
      `packages/ui/src/data` ; les deux copies supprimées ; l'historique du restaurant s'en sert aussi.
- [x] **R-25** Une vérification automatique « aucune page plus large que l'écran », aux 7 tailles d'essai,
      dans `pnpm test:e2e` (faite à la main jusqu'ici). **Le site fait (FEAT-045, 0.52.0)** :
      `scripts/e2e/browser/site-pages.spec.mjs` ouvre aux 7 tailles les pages des visiteurs (compte, panier vide, les
      cinq pages d'information, la page introuvable) et celles d'un client (compte, profil, adresses et leur
      formulaire, commandes, une commande annulée, panier). En la faisant tourner, un défaut vu et corrigé : sur la
      connexion, « WhatsApp » sortait de son bouton sous 370 px environ. Restent les écrans des deux consoles et de
      l'application livreur, avec leurs portails (FEAT-045-Q07, Q22). **L'application livreur faite (FEAT-046,
      0.53.0)** : `courier-app.spec.mjs` et `courier-signup.spec.mjs` mesurent aux 7 tailles, élément par élément, la
      connexion, les deux étapes de l'inscription, l'accueil, les courses, les gains, le profil et les papiers, puis,
      la fenêtre redimensionnée sur place, l'étape du code, « Compte livreur créé », « Devenir livreur avec ce compte »
      et l'accueil avec la bannière ; rien ne dépasse. En l'écrivant, un défaut vu et corrigé : passer 905 px
      refaisait l'écran de connexion, et « Devenir livreur avec ce compte » perdait ce qui était tapé. Restent les
      écrans des deux consoles, avec leurs portails. **La console admin faite (FEAT-047, 0.54.0)** :
      `admin-pages.spec.mjs` mesure la connexion, l'inscription et chaque page de la console aux 7 tailles, puis la
      recherche, la confirmation des sessions et la bannière ; `admin-signup.spec.mjs` l'étape du code et « Compte
      créé » ; `order-journey.spec.mjs` la liste des commandes, le panneau d'une commande et la fenêtre du code. Une
      boîte qui défile de côté (un tableau) compte comme une boîte, si elle tient dans la fenêtre. Rien ne dépassait ;
      les captures ont montré deux coupures de ligne sur l'inscription, corrigées. **La console des restaurants faite
      (FEAT-048, 0.55.0)** : `restaurant-pages.spec.mjs` mesure la connexion, l'inscription, chaque page de la console
      et la bannière aux 7 tailles ; `restaurant-signup.spec.mjs` l'étape du code, « Compte restaurant créé »,
      « Inscrire mon restaurant avec ce compte » et le dossier. Mesurée aussi avec une police plus large, trois éléments
      sortaient de leur boîte (« Compléter » à 320 px, « Indisponible » et « Accepter » à 1024 px), corrigés. Les quatre
      portails sont mesurés.

## Ordre proposé

1. ~~**FEAT-041**~~ (fait, 0.48.0) — page d'un restaurant, plat et panier : R-01 à R-09, R-12.
2. ~~**FEAT-042**~~ (fait, 0.49.0) — suivi d'une commande, barre « Commande en cours », bandeau hors connexion (la bannière
   seulement : les nouveaux essais sont dans F-82, au propriétaire), derniers émoji : R-10, R-11, R-13, R-16.
3. ~~**FEAT-043**~~ (fait, 0.50.0) — accueil et liste des restaurants : R-14, R-15.
4. ~~**FEAT-044**~~ (fait, 0.51.0) — formulaires des adresses et du profil : R-17.
5. ~~**FEAT-045**~~ (fait, 0.52.0) — la fin du plan pour le site : R-25 pour ses pages, R-18 mesurée de nouveau (pas
   cochée : le profil à choisir, FEAT-045-Q12), avec F-04, F-06, F-73 et F-85 du plan de suivi.
6. ~~**FEAT-046**~~ (fait, 0.53.0) — la fin du plan pour l'application livreur : R-20, R-25 pour ses écrans, avec
   F-86 et F-81 (le front) du plan de suivi et la bannière hors connexion ; le vrai téléphone avec F-50.
7. ~~**FEAT-047**~~ (fait, 0.54.0) — la console admin : R-21, R-23, R-25 pour ses pages, avec F-88 et F-36 du plan de
   suivi et la bannière hors connexion ; R-22 attend B-98.
8. ~~**FEAT-048**~~ (fait, 0.55.0) — la console des restaurants : R-24, R-25 pour ses pages, avec F-87 du plan de suivi
   et la bannière hors connexion.

Il reste R-18 (le profil à choisir, FEAT-045-Q12) et R-22 (attend B-98).

Chaque feature : questions d'abord, puis le `feature.md` à confirmer, puis la construction.
