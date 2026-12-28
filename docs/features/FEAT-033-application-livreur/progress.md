# FEAT-033 — Avancement

| Étape                   | Statut   | Date       | Notes                                                                                                                           |
| ----------------------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait     | 2026-12-12 | Deux séries de questions à choix ; captures de l'état actuel (VIS01 à VIS08)                                                    |
| Confirmation            | fait     | 2026-12-12 | « Build directly » : pas de maquette ; captures d'exécution à la fin (FEAT-033-Q12)                                             |
| Specs                   | fait     | 2026-12-12 | SPEC-033-01 à 07 ; SPEC-026-04 v3 et SPEC-022-06 v5 suivent (offre plein écran, marques dessinées)                              |
| Grill-me                | fait     | 2026-12-12 | `clarifications.md` Q01 à Q12 tranchées, Q13 à Q28 hypothèses ; aucune question bloquante ouverte                               |
| Brief                   | fait     | 2026-12-12 | épingle SPEC-033-01 à 07 @1                                                                                                     |
| Tests dérivés des specs | fait     | 2026-12-12 | logique cliente `apps/courier/lib/*.spec.ts` (81 tests, dont `courier-emoji.spec.ts`) ; SPEC-026-04 v3 et SPEC-022-06 v5 suivis |
| Implémentation          | fait     | 2026-12-12 | Accueil, offre plein écran qui sonne, livraison en 4 étapes avec carte, signalement, Gains, Courses, Profil, icônes dessinées   |
| Vérification visuelle   | fait     | 2026-12-12 | Chrome sur la construction web, environnement privé ; captures `assets/exec-*.png`                                              |
| Revue qualité           | fait     | 2026-12-12 | `spec-reviewer` : 2 majeurs, 10 mineurs, 8 notes, aucun bloquant ; corrigés et revérifiés (`review.md`)                         |
| PR                      | en cours | 2026-12-12 | « Commit push and merge » ; PR #54 : Windows a échoué sur le test des émojis (chemins en `\`), corrigé en 0.39.1                |

## Intake (2026-12-12)

Base : `979fe4b` (0.38.0, PR #52 fusionnée : la phase 4 et les trois branches du propriétaire), branche
`feat/application-livreur`. Captures sur la version web de l'application livreur (`expo export --platform web`),
environnement privé (base `djafat_nav`, Redis 12, fournisseurs simulés), livreur de test +23566000002.

Ce qui existe, par critère :

| Critère | Aujourd'hui                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC01    | `app/(app)/(tabs)/home.tsx` : salut avec 👋, badge d'état et un bouton « Passer en ligne / hors ligne » ; « En attente d'une course… » ; aucune donnée du jour          |
| AC02    | carte de l'offre dans l'Accueil, badge « Nouvelle course — 0:26 » ; barre « Nouvelle course · m:ss » sur les autres onglets (SPEC-026-04 R6) ; pas de distance          |
| AC03    | aucun son ni vibration                                                                                                                                                  |
| AC04    | `app/(app)/delivery.tsx` : « Direction le restaurant / le client », adresse, téléphone en texte, portail, note vocale (version web) ; pas de carte                      |
| AC05    | le code dans un champ texte de 4 chiffres ; refus : « Code invalide — vérifiez-le auprès du client. »                                                                   |
| AC06    | « Signaler un problème » : un champ libre et « Confirmer l'échec »                                                                                                      |
| AC07    | `earnings.tsx` : semaine en grand, une ligne pour aujourd'hui, « Espèces encaissées à reverser − … » sans explication ; `trips.tsx` par jour avec le nombre, sans total |
| AC08    | Profil (initiales, nom, numéro, papiers, véhicule, déconnexion) ; inscription et papiers avec ✅ ⬜ ⏳ 📷 ❔ 🛵                                                         |
| AC09    | 14 lignes avec un émoji (13 servant d'icônes, plus le salut 👋) ; la connexion WhatsApp affiche ⏳ ⚠️ 🟢 du SDK                                                         |
| AC10    | —                                                                                                                                                                       |

Écarts relevés (pour le propriétaire du dépôt, interfaces seulement) : le montant en espèces à encaisser n'est pas
dans la course (`DeliveryContext`) ; l'arrivée au restaurant et chez le client n'a pas d'état sur le serveur.

## Décisions

- Le salut « 👋 » reste : règle de FEAT-025 confirmée par l'utilisateur (FEAT-033-Q21). `feature.md` (transcrit par
  l'agent) disait « aucun émoji » : aligné sur « aucun émoji ne sert d'icône » le 2026-12-12, comme la phase 4.
- La carte : tuiles posées par l'application, sans Leaflet ni vue web (FEAT-033-Q16). `feature.md` citait
  `react-native-webview` et `leaflet` (choix technique de l'agent, pas de l'utilisateur) : corrigé le 2026-12-12.
- Specs plus anciennes : SPEC-026-04 v3 (R6 sans offre, R7 retirée, R3 avec le total) et SPEC-022-06 v5 (marques
  dessinées) ; leurs briefs épinglent les nouvelles versions.

- La carte est posée par l'application (tuiles OpenStreetMap en images), pas de Leaflet ni de vue web (FEAT-033-Q16).
- Une course seulement proposée (`courier_assigned`) n'est pas « en cours » (FEAT-033-Q27) — vu dans Chrome : sans ce
  filtre, l'Accueil sous l'offre disait « Livraison en cours ».
- Avant la récupération, le serveur refuse tout échec (409, vu dans Chrome) : la fenêtre l'explique et propose
  d'appeler le restaurant ; « Restaurant fermé ou commande pas prête » quitte la liste (FEAT-033-Q28).
- Le retrait garde son minimum de 2 000 FCFA (FEAT-014) ; les tuiles du jour sont lues à l'ouverture de l'Accueil.

## Vérification dans Chrome (2026-12-12)

Construction web (`expo export --platform web`, API privée sur 3101), Chrome sans fenêtre, 390×844, position simulée à
450 m du restaurant, permission de position accordée. Résultats du dernier passage complet :

| Vérification                                                    | Résultat                                                                                                                                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accueil hors ligne → interrupteur → en ligne (SPEC-033-01-SC05) | « Hors ligne » puis « En ligne », `aria-checked` vrai, serveur `online`                                                                                                                           |
| Accueil pendant une livraison                                   | la livraison d'abord, interrupteur coché et inactif, « Terminez la livraison… »                                                                                                                   |
| Sous une offre                                                  | l'Accueil dit « En attente de commandes » (pas de « Livraison en cours »)                                                                                                                         |
| Offre sur l'onglet Gains (SPEC-033-02-SC05)                     | la fenêtre « Nouvelle course » couvre Gains ; distances « ≈ 450 m », « ≈ 200 m »                                                                                                                  |
| Sonnerie (SPEC-033-03)                                          | vibration et deux notes à 0 ; 3,7 ; 7,7 s ; plus rien après « Accepter » (6 puis 6)                                                                                                               |
| Temps court                                                     | rouge, « Plus que 9 secondes »                                                                                                                                                                    |
| « Accepter » / « Refuser »                                      | la livraison s'ouvre ; l'offre refusée se ferme, le serveur la note `rejected`                                                                                                                    |
| Étapes 1 → 4 (SPEC-033-04)                                      | « Étape 1 sur 4 » à « Étape 4 sur 4 », tuiles chargées (6/6), « Rapprocher »                                                                                                                      |
| Code (SPEC-033-04-SC04)                                         | inactif à 3 chiffres ; faux : « Code invalide — vérifiez-le auprès du client. » ; bon : `delivered`, retour à l'Accueil                                                                           |
| Signalement (SPEC-033-05)                                       | « Choisissez une raison. », « Précisez la raison. », confirmation, « Annuler » n'envoie rien, Échap ferme ; avant la récupération, la phrase sans raison ; après, `failed / Client injoignable`   |
| Tailles (SPEC-033-07-SC03)                                      | Accueil, Gains, offre, livraison, Courses, Profil : rien de plus large que la fenêtre à 320, 360, 390, 768 px                                                                                     |
| Clavier et noms (SPEC-033-07-SC04)                              | chaque arrêt a un nom (interrupteur, onglets, boutons de la carte, appels, raisons)                                                                                                               |
| Émojis                                                          | aucun affiché, sauf le salut « 👋 »                                                                                                                                                               |
| Offre restée sans réponse (revue, FEAT-033-Q29)                 | l'écran de l'offre part 31 s après l'offre ; l'Accueil revient à « En attente de commandes », interrupteur actif, 36 s après ; serveur `online`, position toujours envoyée ; plus aucune sonnerie |
| Rythme de la sonnerie après correction                          | 0 ; 4,1 ; 8,0 s (avant : 4,8 s, une seconde de trop quand les minuteries dérivent)                                                                                                                |
| Tuiles lentes                                                   | une tuile a mis 36 s à venir du serveur d'OpenStreetMap : fond gris, points, position et adresse restent (`exec-livraison-tuiles-lentes.png`)                                                     |

Non vérifiable ici : la sonnerie et la vibration sur un vrai téléphone (`expo-audio`, `Vibration`, permission
`VIBRATE`) et l'en-tête des tuiles sur téléphone — à essayer sur un téléphone Android avec une nouvelle version de
l'application (module natif ajouté).

Données de test (base privée seulement) : livraisons annulées et offres fermées entre les essais, le blocage
d'espèces du livreur de test levé, un candidat livreur de test doté du rôle `courier` et d'une moto pour la capture
de l'inscription.

## Liste pour le propriétaire du dépôt (serveur)

- ~~Le montant en espèces à encaisser chez le client n'est pas dans la course (`DeliveryContext`) (FEAT-033-Q15).~~
  **fait (B-10)** : `DeliveryContext.amountToCollect`, backend livré (branche `feat/b10-cod-amount-to-collect`) ;
  ticket frontend F-53 transmis.
- Aucune route « arrivé au restaurant » (`courier_arrived_restaurant` existe dans la machine d'états) : le livreur ne
  peut signaler aucun problème avant la récupération (FEAT-033-Q28).
- Les offres quand l'application est fermée demandent des notifications envoyées par le serveur.
- L'événement de l'offre expirée (`offer_expired`) n'a pas de `courierId` : rien n'arrive au salon du livreur, qui ne
  revient à l'attente qu'en relisant (FEAT-033-Q29).
- Des messages d'erreur en anglais (`DELIVERY_INVALID_STATE`, « Cannot go offline with an active delivery… ») seraient
  montrés tels quels.
- Les tuiles d'OpenStreetMap à l'échelle de tous les livreurs : la règle d'usage du serveur gratuit limite un usage
  intensif ; un fournisseur de tuiles sera à choisir.

## Bloquants

- Aucun.

## Dernière vérification

À faire après l'implémentation.

## Reste à faire

- Pousser, fusionner sur des vérifications vertes (Linux et Windows), supprimer la branche.
- Sur un vrai téléphone : sonnerie, vibration, en-tête des tuiles, `Modal`, clavier de l'iPhone, manifeste Android.
