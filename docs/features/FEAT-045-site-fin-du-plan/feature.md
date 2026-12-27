---
id: FEAT-045
title: Le site client, fin du plan — le site pour les clients seulement, payer autrement, effacer les instructions, les liens vérifiés, les vérifications automatiques, la vitesse
status: ready
type: change
ui: yes
---

<!--
Feature transcrite par l'agent à partir des messages de l'utilisateur (en anglais) et de ses réponses aux questions à
choix. Tâches du plan de suivi (`docs/PLAN-DE-SUIVI.md`) et de `docs/REFONTE-CE-QUI-RESTE.md` faisables avec les routes
d'aujourd'hui pour le site client : F-04, F-05, F-06, F-70, F-73, R-18, R-25 (la partie du site), plus un défaut de
FEAT-044 relevé en lisant le code.

Message d'origine (2026-12-25) : « i want you to work on the frondend only, and focus on what we have in our plan de
suivi so that you don't make new things so that we can meet our deadlines, as we have four portals starts with one
finished well then the next one by one », avec le relevé de la session précédente (ce qui se fait maintenant, portail
par portail).

Réponses du 2026-12-25, premier tour :
- L'ordre des portails : « Site, courier, admin, restaurant (Recommended) ».
- Le découpage : « One feature and one PR per portal (Recommended) » — cette feature est celle du site.
- Le défaut des instructions d'une adresse (hors plan) : « Fix it with the site (Recommended) ».
- La démarche : « Questions, then build directly » — les réponses valent confirmation de ce document.

Second tour :
- F-05 : « As proposed (Recommended) » — sur la page Compte et en bas de « Mon profil », une fenêtre de confirmation,
  cet appareil déconnecté, l'accueil avec un message honnête ; en cas d'échec, rester connecté et pouvoir réessayer.
- F-06 : « As proposed (Recommended) » — le lien « Choisir un autre moyen de paiement » dans le panier et sur la page de
  la commande, un avertissement d'abord, les moyens que la commande permet à ce moment-là, caché après « J'ai payé », le
  paiement en attente retrouvé dans ce navigateur après un rechargement.
- R-25 et F-04 : « Site pages now, consoles later (Recommended) » — R-25 pour les pages du site maintenant, les écrans
  des consoles avec leurs portails (R-25 coché après eux) ; F-04 en entier maintenant (ligne du site au plan).
- R-18 : « Measure, fix, stop when flat (Recommended) » — mesurer, essayer un à un les changements du site, garder ce
  qui aide, s'arrêter quand les gains plafonnent (une journée au plus) ; R-18 coché seulement si 2,5 s est atteint.

Choix de l'agent, à confirmer avec le rapport : les détails techniques de `clarifications.md` (hypothèses), les mots
exacts des messages de F-06, la version 0.52.0.

Troisième message, pendant la construction (2026-12-25) : « Just use se déconnecte only no need for the other one se
deconnecter de tous les appareil. And also remove that question or advertisement that says do you want to be delivery
guy or a restaurant. The client side must be only for client side no need other portal advertisement and the same for
delivery and restaurant portal ». F-05 est donc retiré (FEAT-045-Q24) : le site garde « Déconnexion » et « Se
déconnecter » seuls. Et le site ne parle plus que de commander (FEAT-045-Q25) : ni la question « Quel compte
voulez-vous créer ? », ni « Travailler avec DJAFAT », « Devenir livreur », « Inscrire mon restaurant ». L'application
livreur et la console restaurant n'ont pas d'inscription à elles : leurs liens d'inscription ouvrent toujours le
formulaire du site, que le site lui-même ne montre plus (FEAT-045-Q26).
-->

# FEAT-045 — Le site client, fin du plan

## Objectif utilisateur

Finir le portail client (`apps/web`) avec les tâches du plan que les routes d'aujourd'hui permettent, avant l'essai sur
de vrais téléphones (F-01). Le site ne parle qu'aux clients : rien n'y invite à devenir livreur ou à inscrire un
restaurant. Un client peut changer d'avis sur un paiement mobile money en attente sans rester bloqué, et effacer les
instructions d'une adresse.
L'équipe sait, par des vérifications automatiques, qu'aucune page du site ne déborde de l'écran, que chaque application
parle français quand le serveur ne répond pas, que les liens du site mènent à de vraies pages, et où en est la vitesse
du premier chargement.

## Comportement attendu

**Le site pour les clients seulement (à la place de F-05, FEAT-045-Q24 à Q26)**

- « Se déconnecter de tous les appareils » (F-05) n'est pas fait : la page Compte garde « Déconnexion » seule, « Mon
  profil » « Se déconnecter » seul.
- L'accueil finit sur « Voir tous les restaurants » : plus de bande « Travailler avec DJAFAT » (« Devenir livreur »,
  « Inscrire mon restaurant »). « À propos » dit ce qu'est DJAFAT, sans ces deux inscriptions.
- « Créer un compte » ouvre tout de suite le formulaire du client : plus de « Quel compte voulez-vous créer ? »
  (Client, Livreur, Restaurant).
- « Mon profil » d'un client n'a plus la carte « Travailler avec DJAFAT ».
- L'application livreur (« Pas encore de compte ? Devenir livreur ») et la console restaurant (« Inscrire mon
  restaurant ») n'ont pas d'inscription à elles : leur lien ouvre toujours le formulaire du site, livreur ou restaurant,
  en deux étapes (« Étape 1 sur 2 », « Étape 2 sur 2 »), sans « Changer de type ». Un compte déjà connecté sur le site
  arrive sur « Mon profil », le formulaire de ce rôle ouvert, et seulement celui-là.
- L'application livreur et la console restaurant ne montrent rien des autres portails aujourd'hui (leur seul lien est
  leur propre inscription) : la même règle y sera revue avec leur portail.

**Payer autrement (F-06)**

- Pendant qu'un paiement mobile money attend le transfert (l'étape « Payez votre commande » du panier, ou la page de la
  commande), le lien « Choisir un autre moyen de paiement » ouvre d'abord un avertissement : « Payer autrement ? » —
  « Si vous avez déjà envoyé l’argent, ne changez pas : indiquez plutôt le numéro de transaction. », boutons « Garder »
  et « Payer autrement ».
- Confirmé : le site relit les moyens que la commande permet à ce moment-là, annule le ou les paiements mobile money en
  attente de la commande, puis propose ces moyens ; « Espèces à la livraison » seulement si les espèces sont encore
  permises (elles peuvent être refusées la nuit à un nouveau client).
- Le lien n'apparaît pas une fois « J'ai payé » envoyé pour un paiement de la commande (le transfert est en
  vérification), et ce paiement n'est jamais annulé. Un paiement en espèces n'est jamais annulé.
- Après un rechargement, la page de la commande retrouve dans ce navigateur le paiement mobile money commencé et permet
  d'en changer. Sur un autre téléphone, ce n'est pas possible (aucune route ne donne les paiements d'une commande).
- Cas limites : payé entre-temps → la page de la commande, comme après « J'ai payé » ; délai passé → « Le délai de
  paiement est passé » ; pas de réseau → la phrase française, rien ne change ; double toucher → une seule demande.
  Le client ne lit jamais un texte anglais du serveur sur ces chemins.

**Effacer les instructions d'une adresse (défaut de FEAT-044, hors plan)**

- Vider « Instructions de livraison (facultatif) » en modifiant une adresse, puis « Enregistrer », les efface vraiment.
  La rue, l'autre précision et le nom d'une adresse ne peuvent pas encore être vidés : il faut une modification du
  serveur, demandée au propriétaire.

**Les liens du site vérifiés (F-73)**

- La vérification des types du site (`pnpm typecheck`, donc `verify:fast` et la CI) et sa construction refusent un lien
  vers une page qui n'existe pas. FE-06 (petits défauts d'interface) est fermé : ses cinq défauts sont réglés.

**Les vérifications automatiques (R-25 pour le site, F-04)**

- `pnpm test:e2e` vérifie qu'aucune page du site n'est plus large que l'écran aux 7 tailles d'essai (320 à 1920 px),
  aussi sur les pages du compte et celles des visiteurs. Les écrans des deux consoles s'ajoutent avec leurs portails.
- `pnpm test:e2e` vérifie que, le serveur injoignable, le site, la console admin, la console restaurant et
  l'application livreur disent la phrase française prévue (connexion par code dans les quatre, et une action par
  application), et jamais « Failed to fetch ».
- F-70 (les tests de connexion sous Windows) est coché avec ses preuves : 26 passages Windows de suite depuis la
  correction, le plus lent de ces tests à 2,5 s pour une limite de 5 s. _(Relu le 2026-12-25 pendant la construction :
  de 1,5 à 4,2 s selon les passages ; le test le plus lent remplit son compte plus vite — FEAT-045-Q23. Le 2026-12-26,
  la ligne du plan dit ces preuves et se coche quand le passage Windows de la pull request les confirme.)_

**La vitesse (R-18)**

- La vitesse du premier chargement de l'accueil et de la page d'un restaurant est mesurée avant et après, sur le banc,
  selon un protocole écrit (plusieurs passages, médiane). Chaque changement est essayé seul et gardé seulement s'il
  fait gagner sans rien abîmer. R-18 est coché seulement si 2,5 s est atteint ; sinon la ligne dit les chiffres et ce
  qui reste, et ce qui ne dépend que du serveur va au propriétaire.

## Périmètre et exclusions

- Dans le périmètre : `apps/web` ; `packages/sdk` (fonctions pour des routes qui existent déjà) ; `packages/ui` pour les
  réglages d'images que la mesure garderait ; `scripts/e2e/browser` (nouvelles specs, `support.mjs`, `measure.mjs`) ;
  la documentation (cette feature, le plan, la refonte, la feuille de route).
- Hors périmètre :
  - le serveur (`apps/api`, `apps/worker`, Prisma, `infra/`) : les besoins vont au propriétaire, dans le plan ;
  - « Se déconnecter de tous les appareils » (F-05, retiré à la demande de l'utilisateur, FEAT-045-Q24) ;
  - l'application client Expo (`apps/mobile`, après le pilote) : elle pose encore « Quel compte voulez-vous créer ? »
    (SPEC-022-01 R5), à aligner à son tour ;
  - l'application livreur et la console restaurant : rien à retirer aujourd'hui, revu avec leur portail ;
  - retrouver un paiement commencé sur un autre téléphone (il faudrait une route) ;
  - vider la rue, l'autre précision ou le nom d'une adresse (il faudrait que le serveur accepte `null`) ;
  - les écrans des deux consoles et de l'application livreur dans la vérification de largeur (R-25 : avec leurs
    portails, FEAT-045-Q07, Q22) ;
  - `scripts/e2e/browser/run.mjs` (la PR #78 du propriétaire le change) ;
  - les textes légaux (F-03, attend A-08) et les essais sur de vrais téléphones (F-01, par l'utilisateur).

## Critères d'acceptation

- **FEAT-045-AC01** — Aucune page du site n'invite à devenir livreur ou à inscrire un restaurant (accueil, « À propos »,
  « Mon profil » d'un client), et la page Compte comme « Mon profil » n'ont qu'une façon de se déconnecter.
  _(v2, 2026-12-25 : remplace « Se déconnecter de tous les appareils », retiré — FEAT-045-Q24, Q25.)_
- **FEAT-045-AC02** — « Créer un compte » ouvre le formulaire du client, sans question sur le type de compte ; les liens
  d'inscription de l'application livreur et de la console restaurant ouvrent toujours leur formulaire, en deux étapes,
  et, pour un compte déjà connecté, seulement le formulaire de ce rôle dans « Mon profil ». _(v2, 2026-12-25 —
  FEAT-045-Q25, Q26.)_
- **FEAT-045-AC03** — Pendant un paiement mobile money en attente, « Choisir un autre moyen de paiement » (panier et page
  de la commande) passe par l'avertissement, annule les paiements mobile money en attente de la commande, puis propose
  les moyens que la commande permet à ce moment-là.
- **FEAT-045-AC04** — Le lien n'apparaît pas après « J'ai payé » pour un paiement de la commande, un tel paiement n'est
  jamais annulé, et aucun paiement en espèces n'est annulé.
- **FEAT-045-AC05** — Après un rechargement, la page de la commande retrouve dans ce navigateur le paiement mobile money
  en attente et permet d'en changer.
- **FEAT-045-AC06** — Payé entre-temps, délai passé, réseau coupé, double toucher : le client lit une phrase française,
  une seule demande part, et le site ne crée jamais un second paiement pour une commande déjà payée.
- **FEAT-045-AC07** — Vider « Instructions de livraison (facultatif) » en modifiant une adresse les efface.
- **FEAT-045-AC08** — Un lien vers une page qui n'existe pas fait échouer la vérification des types du site et sa
  construction.
- **FEAT-045-AC09** — `pnpm test:e2e` vérifie l'absence de débordement aux 7 tailles d'essai sur les pages du compte et
  celles des visiteurs du site.
- **FEAT-045-AC10** — `pnpm test:e2e` vérifie, le serveur injoignable, la phrase française dans les quatre applications
  et l'absence de « Failed to fetch ».
- **FEAT-045-AC11** — La vitesse est mesurée avant et après selon un protocole écrit ; seuls les changements mesurés comme
  utiles sont gardés ; la ligne R-18 dit le profil, les médianes et ce qui reste, et n'est cochée que si 2,5 s est
  atteint.

## Dépendances et contraintes

- Frontend seulement, avec les routes d'aujourd'hui : `POST /v1/payments/:id/cancel`,
  `POST /v1/payments`, `GET /v1/payments/:id`, `GET /v1/payments/methods-for-order/:orderId`,
  `PATCH /v1/users/me/addresses/:id`. Chaque appel passe par le SDK (`packages/sdk`), jamais directement.
- Règles du README : idempotence (chaque annulation a sa propre `Idempotency-Key`, la même pour ses nouveaux essais) ;
  `PaymentProvider` (le site décide sur les capacités d'un moyen de paiement, jamais sur le nom d'un opérateur) ;
  l'argent en unités mineures (`bigint` côté serveur, chaîne dans le JSON).
- Specs touchées d'autres features, chacune avec une version de plus : SPEC-028-02 (R8 et SC08 : passer aux espèces
  annule d'abord les paiements mobile money) ; pour le site des clients seulement, SPEC-022-01 (plus de choix du
  type), SPEC-022-08 (le formulaire de « Mon profil » seulement par le lien d'un autre portail), SPEC-029-04 (deux
  étapes), SPEC-031-03 (« À propos »), SPEC-043-01 (plus de bande), SPEC-044-05 (le formulaire ouvert par ce lien),
  SPEC-023-05 (« Créer un compte » venu de ce lien ouvre le formulaire de ce type) et SPEC-029-01 (plus de cartes des
  types de compte). SPEC-027-01 ne change plus (sa version 3 pour F-05 est retirée).
- PR ouvertes du propriétaire : #78 (`run.mjs` : on n'y touche pas), #79 et #80 (version et journal : notre 0.52.0 se
  met après elles), #81 (`PLAN-DE-SUIVI.md` réécrit : on ne coche que nos lignes). `pnpm audit` échoue sur `main`
  jusqu'à la fusion de #80.
- Banc d'essai : Docker, une base et un Redis à part, les fournisseurs factices de `run.mjs` (le `.env` de développement
  envoie de vrais e-mails) ; pour F-06, les numéros marchands de test (`MOBILE_MONEY_WALLETS`) et les deux opérateurs
  ouverts dans la base du banc seulement.

## Questions ouvertes

- Le profil de réseau de R-18 : `docs/03-architecture-frontend-web.md` fixe « LCP < 2,5 s sur 4G lente émulée », alors
  que la ligne R-18 compare avec la 3G lente réelle (1,5 s ajoutée à chaque demande), où la page d'un restaurant ne peut
  pas passer sous 4 s. Les deux profils sont mesurés ; la question revient à l'utilisateur avec les chiffres avant de
  cocher R-18 (FEAT-045-Q12).

## Références visuelles

Captures de l'état actuel (`main` 0.51.1, `769d4e6`) à prendre sur le banc d'essai (base neuve, données de
démonstration, deux opérateurs mobile money ouverts sur le banc), avant tout changement. Pas de référence « attendu » :
l'état attendu est défini par les réponses, les critères et les specs, comme pour FEAT-041 à FEAT-044 ; les captures de
la réalisation seront montrées à la fin.

| ID             | Source                                 | Objet                             | Nature | Écran / route / état                                | Viewport | Annotations                                                                                         | Critères                     | Autorité   |
| -------------- | -------------------------------------- | --------------------------------- | ------ | --------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------- | ---------------------------- | ---------- |
| FEAT-045-VIS01 | assets/actuel-compte-390.png           | Page Compte, téléphone            | actuel | `/compte`, client connecté                          | 390×844  | Mes adresses, Mon profil, Conditions d'utilisation, puis « Déconnexion » seule — reste ainsi (Q24)  | FEAT-045-AC01                | contextuel |
| FEAT-045-VIS02 | assets/actuel-profil-bas-1366.png      | Bas de « Mon profil », ordinateur | actuel | `/profil`, client connecté, en bas de la page       | 1366×768 | la carte « Travailler avec DJAFAT » (elle part, Q25), puis « Se déconnecter » seul (il reste, Q24)  | FEAT-045-AC01                | contextuel |
| FEAT-045-VIS03 | assets/actuel-panier-mm-390.png        | Étape « Payez votre commande »    | actuel | `/panier`, Airtel Money coché, paiement en attente  | 390×844  | instructions, « J'ai payé », « Choisir un autre moyen de paiement » (aucune annulation aujourd'hui) | FEAT-045-AC03, FEAT-045-AC04 | contextuel |
| FEAT-045-VIS04 | assets/actuel-commande-mm-390.png      | Page de la commande, à payer      | actuel | `/commandes/[id]`, « À payer », mobile money montré | 390×844  | « Payer avec … », instructions, « J'ai payé » ; aucun retour possible vers les moyens de paiement   | FEAT-045-AC03, FEAT-045-AC05 | contextuel |
| FEAT-045-VIS05 | assets/actuel-adresse-modifier-390.png | Modifier une adresse              | actuel | `/adresses`, « Modifier » sur « Domicile »          | 390×844  | « Instructions de livraison (facultatif) » : le vider puis « Enregistrer » garde l'ancien texte     | FEAT-045-AC07                | contextuel |
