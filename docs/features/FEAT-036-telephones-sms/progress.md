# FEAT-036 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                        |
| ----------------------- | ------ | ---------- | ------------------------------------------------------------------------------------------------------------ |
| Intake                  | fait   | 2026-12-13 | Une série de quatre questions à choix ; captures de l'état actuel (VIS01, VIS02)                             |
| Confirmation            | fait   | 2026-12-13 | « Yes, build directly » : pas de maquette                                                                    |
| Specs                   | fait   | 2026-12-13 | SPEC-036-01 et 02 ; SPEC-036-03 v2 après Chrome (R4 : le nombre sur l'onglet pour la finance)                |
| Grill-me                | fait   | 2026-12-13 | Q01 à Q04 tranchées, Q05 à Q09 hypothèses ; aucune question bloquante                                        |
| Tests dérivés des specs | fait   | 2026-12-13 | SDK `sms-gateways.spec.ts` (3), admin `lib/sms-gateways.spec.ts` (9)                                         |
| Implémentation          | fait   | 2026-12-13 | Onglet « Téléphones SMS », « Ajouter un téléphone », SMS mis de côté, ligne de l'Accueil, nombre de l'onglet |
| Vérification visuelle   | fait   | 2026-12-13 | Chrome sur la construction de production, environnement privé, téléphone simulé ; `assets/exec-*.png`        |

## Environnement et données

Environnement privé de FEAT-035 (API 3101, console admin 3202, base `djafat_f035`, Redis 12). La clé
`SMS_GATEWAY_ENCRYPTION_KEY` manquait : l'API répondait 503 « SMS ingestion is not configured on this server » à « Ajouter
un téléphone » — une clé de test y a été mise (jamais affichée), et l'écran dit maintenant ce cas en français. Un script a
enregistré deux téléphones par l'API (« Téléphone Airtel 1 », « Téléphone Tigo (pas encore branché) ») puis envoyé quatre
SMS signés (HMAC-SHA256 de « horodatage.corps ») à la route du téléphone : expéditeur inconnu, message non compris, un
transfert lu et enregistré, un solde incohérent (mis en quarantaine).

## Vérification (Chrome, construction de production)

| Scénario                | Résultat                                                                                                                                                                                                                                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-036-03-SC01 / SC02 | Accueil admin : « 1 téléphone SMS silencieux », « Voir » ouvre `/admin/finance?onglet=telephones` (`exec-accueil-silencieux.png`) ; après l'ajout d'un téléphone, « 2 téléphones SMS silencieux »                                                                                                               |
| SPEC-036-01-SC01 / SC02 | « Téléphone Airtel 1 », Airtel Money, « il y a 2 min », « Actif » ; « Téléphone Tigo… », « Jamais », « Silencieux » (`exec-telephones.png`)                                                                                                                                                                     |
| SPEC-036-01-SC03 / SC04 | « Ajouter » à vide : les deux erreurs ; Moov Money → « Cet opérateur n'est pas actif sur DJAFAT. » (`exec-ajout-operateur-inactif.png`)                                                                                                                                                                         |
| SPEC-036-01-SC05        | « Téléphone Airtel 2 » ajouté : identifiant, secret (32 caractères, masqué avant la capture), adresse absolue, corps, signature, « Copier » ; « Terminer » inactif ; Échap refusé avec « … avant de fermer » ; coché puis « Terminer » : « « Téléphone Airtel 2 » ajouté. » (`exec-reglages-secret-masque.png`) |
| SPEC-036-02-SC01        | « SMS mis de côté (3) » : « Solde incohérent », « Message non compris », « Expéditeur inconnu », l'heure, le téléphone, l'expéditeur, le texte entier                                                                                                                                                           |
| SPEC-036-02-SC03        | « Saisir un reçu » : opérateur `airtel_money`, « Reçu le » 17:38 (heure du SMS à N'Djamena), les trois autres vides ; enregistré : « Reçu enregistré » (`exec-recu-depuis-sms.png`)                                                                                                                             |
| SPEC-036-02-SC02        | routes bloquées : « Impossible de charger les téléphones » et « Réessayer »                                                                                                                                                                                                                                     |
| SPEC-036-01-SC06        | 390 px : aucun défilement de côté (`exec-telephones-telephone.png`)                                                                                                                                                                                                                                             |
| SPEC-036-03-SC03        | compte support : pas de ligne (il arrive sur « Commande par téléphone ») ; routes bloquées : pas de ligne                                                                                                                                                                                                       |
| SPEC-036-03-SC04        | compte finance : `/admin` mène à la page Finance ; l'onglet porte « 3 », lu « 3 téléphones silencieux » (`exec-finance-compte-finance.png`)                                                                                                                                                                     |

## Trouvé dans Chrome et corrigé

- Une API sans `SMS_GATEWAY_ENCRYPTION_KEY` répond 503 avec le même code qu'un opérateur inconnu : l'écran disait « Cet
  opérateur n'est pas actif ». Il dit maintenant que les téléphones SMS ne sont pas réglés sur le serveur. Besoin B-82.
- Un compte finance n'a pas d'Accueil : le nombre de téléphones silencieux est aussi sur l'onglet (SPEC-036-03 v2).
