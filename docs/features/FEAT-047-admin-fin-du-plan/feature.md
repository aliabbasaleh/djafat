---
id: FEAT-047
title: La console admin, fin du plan — s'inscrire dans la console, la sécurité du compte, le panier moyen et les livreurs en ligne, la recherche, sans réseau, les largeurs vérifiées
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches du plan de suivi (`docs/PLAN-DE-SUIVI.md`) et de `docs/REFONTE-CE-QUI-RESTE.md` faisables avec les
routes d'aujourd'hui pour la console admin : F-88, F-36, R-21, R-23, R-25 (la partie de la console admin) et la
bannière de F-82 pour la console.

Message d'origine (2026-12-25) : « i want you to work on the frondend only, and focus on what we have in our plan de
suivi so that you don't make new things so that we can meet our deadlines, as we have four portals starts with one
finished well then the next one by one ». Ordre des portails : le site, l'application livreur, la console admin, la
console restaurant ; une feature et une pull request par portail ; « Questions, then build directly » — les réponses
valent confirmation de ce document (FEAT-045-Q01, Q02).

Message du 2026-12-26 (FEAT-045-Q36) : « The delivery, restaurant and admin should have their own sign in, sign up on
the their restaurant.djafat, delivery.djafat etc. » — F-88 pour la console admin, l'inscription à décider avec
l'utilisateur avant ce portail. F-36 aussi lui était demandé avant (il avait retiré du site « Se déconnecter de tous
les appareils », F-05).

Message du 2026-12-27, l'application livreur fusionnée (PR #83) : « start the admin console's question round ».

Réponses du 2026-12-27 (un tour de quatre questions) :
- F-88 : « Sign-up in the console (Recommended) » — la console a son « Créer un compte » : nom, e-mail, téléphone, mot
  de passe et le code envoyé par e-mail ; puis « Compte créé : donnez … à un administrateur » ; le compte n'ouvre rien
  tant qu'un administrateur ne lui a pas donné de rôle. (Les autres options : la connexion seule, ou attendre une
  invitation par e-mail, une route du propriétaire.)
- F-36 : « Both (Recommended) » — « Se déconnecter de tous les appareils » (un ordinateur ou un téléphone perdu), et
  « Désactiver » la double authentification après un code, pour changer de téléphone ; les actions sensibles
  s'arrêtent jusqu'à ce qu'elle soit de nouveau activée.
- R-22 : « Later, with server sorting » — rien n'est trié maintenant : le tri par colonne attend que l'API trie les
  cinq listes lues par pages (une tâche nouvelle du propriétaire). L'option recommandée triait déjà les listes chargées
  en entier ; elle n'est pas prise.
- Le reste : « Offline banner (Recommended) » seulement — la bannière du site et de l'application livreur dans la
  console. Ne sont pas pris : F-35 (saisir le relevé d'un opérateur), R-24 maintenant (un seul tableau avec la console
  restaurant, qui reste pour son portail) et les alertes de la livraison (une partie de F-45, laissée au CTO par le
  plan).

Dans le périmètre sans question, dit dans la question : R-21 (« Panier moyen » et « Livreurs en ligne » à l'accueil),
R-23 (Ctrl K : les utilisateurs et les restaurants), R-25 pour les pages de la console. F-34 (rembourser depuis le
panneau d'une commande) attend B-22 : le panneau n'a pas le numéro du paiement. La console n'invite à aucun autre
portail (vérifié le 2026-12-27 : aucun lien vers le site, l'application livreur ou la console restaurant).

Choix de l'agent, à confirmer avec le rapport : les détails techniques de `clarifications.md` (hypothèses), les mots
exacts des nouveaux écrans, « Sécurité » ouverte au support pour la seule partie « Vos sessions », le numéro de
téléphone à donner à l'administrateur (la recherche des utilisateurs lit le nom et le numéro, pas l'adresse), la
correction de cette recherche pour un numéro tapé avec des espaces, la version 0.54.0.
-->

# FEAT-047 — La console admin, fin du plan

## Objectif utilisateur

Finir le portail de l'équipe (`apps/admin`, la console à `admin.djafat.com`) avec les tâches du plan que les routes
d'aujourd'hui permettent. Une personne de l'équipe crée son compte DJAFAT sur la console même, puis un administrateur
lui donne son rôle. Chacun peut fermer toutes ses sessions d'un coup, et un administrateur ou la finance peut changer
le téléphone de sa double authentification. L'accueil dit le panier moyen du jour et les livreurs au travail ; un
administrateur trouve un utilisateur ou un restaurant au clavier. Quand le réseau manque, la console le dit. L'équipe
sait, par des vérifications automatiques, qu'aucune page de la console ne sort de l'écran, du téléphone à l'écran large.

## Comportement attendu

**S'inscrire dans la console (F-88)**

- Sur la connexion de la console, « Pas encore de compte ? Créer un compte » ouvre l'inscription de la console :
  nom complet, numéro de téléphone, adresse e-mail, mot de passe et sa confirmation, avec les aides de la connexion
  (les règles du mot de passe cochées au fil de la frappe, « Afficher / Masquer », la faute de frappe d'une adresse
  connue). « Créer mon compte » envoie un code à l'adresse ; « Renvoyer le code » après 60 s ; « Modifier l'adresse
  e-mail » revient au formulaire, rien de ce qui est tapé n'est perdu.
- Le bon code crée le compte DJAFAT. La console ne garde aucune session pour lui — elle ferme celle que le serveur
  vient d'ouvrir — et montre « Compte créé », avec la coche du kit (la console n'a pas d'émoji, SPEC-034-05) : pour
  ouvrir la console, un administrateur DJAFAT doit donner un rôle à ce compte ; la personne lui donne son numéro de
  téléphone, qu'il retrouve dans « Utilisateurs » ; « Retour à la connexion ». Le compte est un compte DJAFAT
  ordinaire (l'API n'a pas de compte d'équipe) : il ne voit rien de la console tant qu'il n'a pas de rôle.
- Un compte sans rôle de l'équipe qui se connecte lit « Ce compte n’a pas accès à l’administration DJAFAT. Pour
  l’obtenir, un administrateur doit lui donner un rôle. », et rien n'est gardé, comme aujourd'hui. La connexion
  revient alors au formulaire de l'e-mail et du mot de passe, comme après WhatsApp (SPEC-023-07 R2) : aujourd'hui,
  après le code envoyé par e-mail ou par SMS, l'écran du code reste, ses six chiffres remplis et « Vérifier » encore
  proposé (FEAT-047-VIS02).
- Dans « Utilisateurs », un numéro tapé avec des espaces ou avec l'indicatif (« 66 12 34 56 », « +235 66 12 34 56 »)
  retrouve le compte ; aujourd'hui seul « 66123456 » le trouve.
- Les refus du serveur se lisent en français, à leur place : un numéro ou une adresse qui a déjà un compte, un mot de
  passe refusé, un code faux ou expiré, trop de codes demandés. Sans réseau, la phrase française, et rien de ce qui est
  tapé n'est perdu. Un double clic n'envoie qu'une demande.

**La sécurité du compte (F-36)**

- « Sécurité » s'ouvre pour toute l'équipe, le support compris. Sa partie « Vos sessions » : « Se déconnecter de tous
  les appareils » ferme, après une confirmation, toutes les sessions du compte, partout où il est connecté, celle-ci
  comprise ; la console revient à la connexion, qui dit « Vous êtes déconnecté de tous les appareils. ». La
  confirmation dit la limite du serveur : un appareil déjà ouvert garde l'accès au plus tard 15 minutes (la durée
  d'un accès déjà donné), puis doit se reconnecter.
- Quand la double authentification est activée (administrateurs, finance), « Désactiver la double authentification »
  ouvre une confirmation qui dit ce qui s'arrête — les rôles, la suspension d'un compte, les remboursements et
  l'annulation d'une commande sont refusés jusqu'à ce qu'elle soit de nouveau activée, au plus tard 10 minutes après
  ce code — et demande toujours un code à 6 chiffres de l'application d'authentification, même quand les actions
  protégées sont déjà ouvertes. La page montre ensuite « pas activée » et « Activer la double authentification » :
  désactiver avec l'ancien téléphone, puis activer avec le nouveau.

**Le panier moyen et les livreurs en ligne (R-21)**

- Les chiffres du jour de l'accueil gagnent « Panier moyen » : le montant livré divisé par le nombre de commandes
  livrées, arrondi au franc ; « — » sans commande livrée ; « environ … » quand la lecture du jour s'arrête au plafond
  (500 commandes), comme « au moins » pour les autres chiffres.
- Et « Livreurs en ligne » : les livreurs en ligne, ceux qui ont une course compris (« dont 2 en course ») ; lu à
  l'ouverture de l'accueil ; « — » si la lecture échoue, sans bloquer le reste.

**La recherche (R-23)**

- Pour les administrateurs, Ctrl K (⌘ K sur un Mac) et un bouton « Rechercher » — dans la barre du haut sur un
  téléphone, sous le logo sur un ordinateur — ouvrent une recherche : un nom ou un numéro de téléphone trouve des
  utilisateurs, un nom des restaurants (5 de chaque au plus). Les flèches choisissent, Entrée ouvre — la page de
  l'utilisateur, ou « Restaurants » sur ce restaurant —, Échap ferme. Les commandes n'y sont pas : elles attendent
  B-21. Le support et la finance n'ont pas la recherche (ils n'ont ni « Utilisateurs » ni « Restaurants »).

**Sans réseau (la bannière de F-82)**

- Quand une demande de la console reste sans réponse, ou que l'ordinateur se dit hors ligne, une bannière dit « Vous
  êtes hors connexion. Vérifiez votre réseau. » en haut de chaque page de la console connectée — sous la barre sur un
  téléphone, en haut du contenu sur un ordinateur —, sans cacher la page, qui reste. La connexion et l'inscription
  n'en ont pas : elles disent déjà la coupure à leur place, comme dans l'application livreur (FEAT-046-Q14). La
  connexion est vérifiée toutes les 15 s ; au retour, « De nouveau en ligne » pendant 3 s, puis plus rien. Rien n'est
  rejoué : la personne refait elle-même ce qui n'est pas parti. Les bannières du site et de l'application livreur ne
  changent pas.

**Les largeurs vérifiées (R-25 pour la console admin)**

- `pnpm test:e2e` vérifie, aux 7 tailles d'essai (320 à 1920 px), qu'aucun texte, aucun bouton ni aucun champ ne sort
  de la fenêtre ni de sa propre boîte : la connexion, l'inscription (le formulaire, le code, « Compte créé »), chaque
  page d'un administrateur et la recherche ouverte. Un tableau qui défile de côté dans son cadre (FEAT-034, au-dessus de
  600 px) est permis ; son cadre, lui, reste dans la fenêtre. Ce que la vérification trouve est corrigé. Les écrans de
  la console restaurant restent pour son portail ; R-25 est coché après lui.

**Ce qui attend (le plan)**

- R-22 (trier les listes par colonne) attend que le serveur trie les cinq listes lues par pages — les commandes, les
  utilisateurs, les restaurants, les livreurs et les événements bloqués : une tâche nouvelle du propriétaire, B-98.
  F-34 attend B-22 (le panneau d'une commande n'a pas le numéro de son paiement). F-35, R-24 et les alertes de F-45
  restent dans le plan, non commencés.

## Périmètre et exclusions

- Dans le périmètre : `apps/admin` ; `packages/ui` (un bouton de recherche et une bannière facultatifs dans
  `AppShell`, que la console restaurant ne passe pas : ses écrans ne changent pas) ; `packages/sdk` (des fonctions
  pour des routes qui existent déjà) ; `scripts/e2e/browser` (les specs de la console admin, une option de la mesure
  des largeurs pour les tableaux qui défilent dans leur cadre, la bannière dans la spec des coupures) ; la
  documentation (cette feature, le plan, la refonte, la feuille de route).
- Hors périmètre :
  - le serveur (`apps/api`, `apps/worker`, Prisma, `infra/`) : B-98 et tout autre besoin vont au propriétaire, dans le
    plan ;
  - R-22 (attend B-98) ; F-34 (B-22), F-35, F-37 à F-49 (attendent le serveur, ou pas choisis) ; R-24 (avec la console
    restaurant) ; les alertes de F-45 (au CTO) ;
  - une invitation par e-mail de l'équipe (une route que l'API n'a pas ; pas choisie) ;
  - la console restaurant (F-87, son portail), le site et l'application livreur : leurs écrans ne changent pas, et leur
    mesure des largeurs non plus.

## Critères d'acceptation

- **FEAT-047-AC01** — « Pas encore de compte ? Créer un compte », sur la connexion de la console, ouvre l'inscription
  de la console ; le formulaire, puis le code reçu par e-mail ; le bon code crée le compte, la console n'en garde
  aucune session (celle du serveur est fermée) et montre « Compte créé », qui dit de donner son numéro de téléphone à
  un administrateur ; « Retour à la connexion » y revient. Rien n'ouvre une autre application.
- **FEAT-047-AC02** — Les refus du serveur, le code faux ou expiré, le renvoi du code, le réseau coupé et le double
  clic, à l'inscription, se disent en français à leur place, sans perdre ce qui est tapé, et une seule demande part à
  chaque fois.
- **FEAT-047-AC03** — Un compte sans rôle de l'équipe est refusé à la connexion avec « Ce compte n’a pas accès à
  l’administration DJAFAT. Pour l’obtenir, un administrateur doit lui donner un rôle. », rien n'étant gardé et la
  connexion revenue au formulaire ; dans « Utilisateurs », un numéro tapé avec des espaces ou avec +235 retrouve son
  compte.
- **FEAT-047-AC04** — « Sécurité » s'ouvre pour toute l'équipe ; « Se déconnecter de tous les appareils », après une
  confirmation qui dit la limite des 15 minutes, ferme toutes les sessions du compte, celle-ci comprise, et la
  connexion le dit.
- **FEAT-047-AC05** — La double authentification activée, « Désactiver la double authentification » demande une
  confirmation qui dit ce qui s'arrête, et toujours un code ; la page montre ensuite « pas activée » et le bouton pour
  l'activer de nouveau. Le support ne voit pas cette partie.
- **FEAT-047-AC06** — L'accueil montre « Panier moyen » (montant livré ÷ commandes livrées, arrondi au franc ; « — »
  sans livraison ; « environ » au plafond) et « Livreurs en ligne » (en ligne et en course, « dont N en course » ;
  « — » si la lecture échoue).
- **FEAT-047-AC07** — Pour un administrateur, Ctrl K (⌘ K) et « Rechercher » ouvrent la recherche des utilisateurs
  (nom ou numéro) et des restaurants (nom) ; flèches, Entrée et Échap ; un utilisateur ouvre sa page, un restaurant
  « Restaurants » sur lui. Le support et la finance ne l'ont pas.
- **FEAT-047-AC08** — Sans réseau, chaque page de la console connectée montre en haut « Vous êtes hors connexion.
  Vérifiez votre réseau. », sans cacher la page, puis « De nouveau en ligne » pendant 3 s au retour ; la connexion et
  l'inscription n'en ont pas ; rien n'est rejoué ; les bannières du site et de l'application livreur ne changent pas.
- **FEAT-047-AC09** — `pnpm test:e2e` vérifie aux 7 tailles d'essai qu'aucun texte ni aucune commande de la connexion,
  de l'inscription, des pages d'un administrateur et de la recherche ouverte ne sort de la fenêtre ni de sa boîte, un
  tableau qui défile dans son cadre permis ; les mesures du site et de l'application livreur restent les mêmes.
- **FEAT-047-AC10** — Le plan dit R-22 en attente de B-98 (nouvelle tâche du propriétaire) et F-34 en attente de
  B-22 ; F-88, F-36, R-21 et R-23 cochés avec la version ; R-25 dit la console admin faite.

## Dépendances et contraintes

- Frontend seulement, avec les routes d'aujourd'hui : `POST /v1/auth/register`, `POST /v1/auth/register/verify`,
  `POST /v1/auth/register/resend`, `POST /v1/auth/logout` (avec le jeton de la session que l'inscription vient
  d'ouvrir), `POST /v1/auth/logout-all`, `GET /v1/auth/mfa/status`, `POST /v1/auth/mfa/verify`,
  `POST /v1/auth/mfa/disable` (un code récent, `@RequireStepUp`), `GET /v1/admin/orders`,
  `GET /v1/admin/couriers?status=online|busy`, `GET /v1/admin/users?search=`, `GET /v1/admin/restaurants?search=`,
  `GET /v1/health`. Chaque appel passe par le SDK (`packages/sdk`), jamais directement.
- Règles du README : aucun secret dans Git ; l'argent en unités mineures (`bigint`) — le panier moyen se calcule en
  entiers, jamais en virgule flottante ; la session d'un compte sans rôle de l'équipe n'est jamais gardée dans le
  navigateur (SPEC-021-02 R3).
- `POST /auth/register` ne crée que des comptes client, livreur ou restaurant (`accountType`) ; un rôle de l'équipe ne
  se donne que dans « Utilisateurs » (`POST /v1/admin/users/:id/roles`, un code récent). La recherche des utilisateurs
  lit le nom et le numéro de téléphone, pas l'adresse e-mail.
- Specs touchées d'autres features, chacune avec une version de plus : SPEC-021-03 (le lien de la connexion vers
  l'inscription, le message de refus de la console admin), SPEC-030-01 (« Sécurité » dans le menu du support),
  SPEC-034-01 (les chiffres du jour), SPEC-045-05 (SC05 : la console sans serveur, la bannière), SPEC-046-07 (la
  mesure partagée, son option), et celles que la lecture du code ajoutera (`clarifications.md`).
- PR ouvertes du propriétaire : aucune ne touche `apps/admin` ni `packages/ui` ; #58 et #61 changent
  `packages/sdk/src/restaurant.ts` et `courier.ts`, que cette feature ne touche pas ; toutes touchent `package.json` et
  `docs/ROADMAP.md` : notre 0.54.0 se met après celles qui seront fusionnées avant.
- Banc d'essai : Docker, une base et un Redis à part, les fournisseurs factices de `run.mjs` (le `.env` de
  développement envoie de vrais e-mails) ; les codes des e-mails et des SMS lus dans Redis par les essais ; au plus
  trois codes par numéro et par 10 minutes.

## Questions ouvertes

N/A — les quatre réponses du 2026-12-27 tranchent le périmètre ; les détails techniques sont des hypothèses de
l'agent, dans `clarifications.md`, à confirmer avec le rapport.

## Références visuelles

Captures de l'état actuel (`main` 0.53.1, `7b0484a`) prises sur le banc d'essai le 2026-12-27 (base neuve, données de
démonstration), avant tout changement. Pas de référence « attendu » : l'état attendu est défini par les réponses, les
critères et les specs, comme pour FEAT-041 à FEAT-046 ; les captures de la réalisation seront montrées à la fin.

| ID             | Source                                      | Objet                                 | Nature | Écran / route / état                                             | Viewport | Annotations                                                                                        | Critères                     | Autorité   |
| -------------- | ------------------------------------------- | ------------------------------------- | ------ | ---------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------- | ---------------------------- | ---------- |
| FEAT-047-VIS01 | assets/actuel-connexion-390.png             | La connexion de la console            | actuel | `/login`, déconnecté                                             | 390×844  | aucun moyen de créer un compte : « Pas encore de compte ? Créer un compte » viendra sous le bouton | FEAT-047-AC01                | contextuel |
| FEAT-047-VIS02 | assets/actuel-refus-390.png                 | Le refus d'un compte sans rôle        | actuel | `/login`, un compte client, mot de passe puis code par e-mail    | 390×844  | la phrase dira comment obtenir l'accès ; l'écran du code et « Vérifier » laisseront le formulaire  | FEAT-047-AC03                | contextuel |
| FEAT-047-VIS03 | assets/actuel-accueil-1366.png              | L'accueil d'un administrateur         | actuel | `/admin`, le super admin de démonstration                        | 1366×900 | quatre chiffres du jour : « Panier moyen » et « Livreurs en ligne » s'y ajouteront                 | FEAT-047-AC06                | contextuel |
| FEAT-047-VIS04 | assets/actuel-accueil-390.png               | L'accueil sur un téléphone            | actuel | `/admin`, le super admin de démonstration                        | 390×844  | la barre du haut : le bouton « Rechercher » y viendra                                              | FEAT-047-AC06, FEAT-047-AC07 | contextuel |
| FEAT-047-VIS05 | assets/actuel-securite-1366.png             | « Sécurité », le code pas activé      | actuel | `/admin/security`, le super admin, sans double authentification  | 1366×900 | rien pour les sessions : « Vos sessions » viendra                                                  | FEAT-047-AC04                | contextuel |
| FEAT-047-VIS06 | assets/actuel-securite-activee-1366.png     | « Sécurité », le code activé          | actuel | `/admin/security`, le super admin, la double authentification là | 1366×900 | aucun moyen de la désactiver : « Désactiver la double authentification » viendra                   | FEAT-047-AC05                | contextuel |
| FEAT-047-VIS07 | assets/actuel-utilisateurs-espaces-1366.png | « Utilisateurs », un numéro à espaces | actuel | `/admin/users`, « 66 00 00 01 » cherché                          | 1366×900 | le compte du client de démonstration n'est pas trouvé : il le sera                                 | FEAT-047-AC03                | contextuel |
