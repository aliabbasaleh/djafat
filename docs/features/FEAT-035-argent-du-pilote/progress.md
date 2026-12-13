# FEAT-035 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                                                      |
| ----------------------- | ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Intake                  | fait   | 2026-12-13 | Deux séries de questions à choix ; captures de l'état actuel (VIS01 à VIS04) sur une copie de `main`                                       |
| Confirmation            | fait   | 2026-12-13 | « Yes, build directly » : pas de maquette ; captures d'exécution à la fin                                                                  |
| Specs                   | fait   | 2026-12-13 | SPEC-035-01 à 04 ; SPEC-035-04 v2 après Chrome (R7)                                                                                        |
| Grill-me                | fait   | 2026-12-13 | `clarifications.md` Q01 à Q09 tranchées, Q10 à Q16 hypothèses ; aucune question bloquante                                                  |
| Tests dérivés des specs | fait   | 2026-12-13 | SDK `courier-cash.spec.ts` (8), admin `receipts.spec.ts` (12) et `cash.spec.ts` (3), livreur `cash.spec.ts` (7), kit `Select.spec.tsx` (3) |
| Implémentation          | fait   | 2026-12-13 | Finance en deux onglets, reçus, versement d'un livreur, colonne « Espèces », Accueil et Gains du livreur                                   |
| Vérification visuelle   | fait   | 2026-12-13 | Chrome sur les constructions de production, environnement privé, données faites par l'API ; `assets/exec-*.png`                            |
| Revue qualité           | fait   | 2026-12-13 | Relecture du diff par l'agent (pas de relecteur indépendant lancé) : un défaut trouvé et corrigé (voir plus bas)                           |

## Base et environnement

Branche `feat/argent-du-pilote` depuis `0eb7736` (0.40.3). Environnement privé : copie de `main` (`nav035`), base
`djafat_f035` sur le Postgres de `djafat-latest` (55432), Redis index 12, fournisseurs SMS, e-mail et WhatsApp simulés,
API sur 3101, console admin (`next start`) sur 3202, application livreur web (`expo export`) sur 3204. Airtel Money et Tigo
Cash enregistrés (`MOBILE_MONEY_WALLETS`) et activés dans cette base seulement ; Moov Money non configuré (sert au refus
« opérateur inactif »). Plafond d'espèces mis à 8 000 FCFA dans cette base (`platform_settings`) pour atteindre le
blocage en deux livraisons.

Données faites par l'API, jamais par SQL sur l'argent : commandes payées en espèces livrées de bout en bout (client →
restaurant → livreur → code), une commande Airtel Money dont le client a donné le numéro de transaction avant que le
reçu soit saisi.

## Vérification (Chrome, constructions de production)

| Scénario         | Résultat                                                                                                                                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-035-01-SC01 | « Soldes » ouvert d'abord, contenu inchangé (`exec-finance-soldes.png`)                                                                                                                                                     |
| SPEC-035-01-SC03 | vide : la phrase de l'état vide (`exec-recus-vide.png`) ; lecture bloquée : « Impossible de charger les reçus » et « Réessayer »                                                                                            |
| SPEC-035-01-SC04 | « Enregistrer » à vide : « 4 points à corriger » et une erreur sous chaque champ, l'opérateur compris (`exec-recu-erreurs.png`)                                                                                             |
| SPEC-035-01-SC05 | reçu Airtel AIR-SC05-777 de 3 000 FCFA → « il a réglé une commande en attente » (`exec-recu-regle-une-commande.png`)                                                                                                        |
| SPEC-035-01-SC06 | reçu CASH-0002 de 4 000 FCFA → « il reste dans la liste », et il y est (`exec-recu-dans-la-liste.png`)                                                                                                                      |
| SPEC-035-01-SC07 | Moov Money → « Cet opérateur n'est pas actif sur DJAFAT. » sous l'opérateur (`exec-recu-operateur-inactif.png`) ; CASH-0002 de nouveau → « déjà enregistré » sous le numéro (`exec-recu-deja-enregistre.png`)               |
| SPEC-035-01-SC08 | la phrase du rapprochement automatique, aucun bouton de rapprochement à la main                                                                                                                                             |
| SPEC-035-01-SC09 | 390 px : reçus en cartes, panneau par le bas, aucun défilement de côté (`exec-recus-telephone.png`, `exec-recu-formulaire-telephone.png`)                                                                                   |
| SPEC-035-02-SC01 | livreur bloqué à 11 000 / 8 000 ; versement de CASH-0002 → « a encore 7 000 FCFA sur lui », le reçu quitte la liste, plus de « Bloqué » (`exec-versement-choix.png`, `exec-versement-fait.png`, `exec-livreurs-proche.png`) |
| SPEC-035-02-SC02 | dans la fenêtre : le livreur avec « 13 000 FCFA sur lui » et « moins que ce reçu » pour un reçu de 20 000                                                                                                                   |
| SPEC-035-02-SC03 | reçu de 20 000 pour 13 000 détenus → « Ce livreur a moins d'espèces sur lui que ce reçu. » (`exec-versement-refuse.png`)                                                                                                    |
| SPEC-035-02-SC04 | compte finance (+23566000006) : la phrase « Seul un administrateur… », aucun bouton (`exec-recus-compte-finance.png`) ; admin : le bouton, pas la phrase                                                                    |
| SPEC-035-03-SC01 | « 11 000 / 8 000 FCFA » et « Bloqué » (`exec-livreurs-bloque.png`) ; à 7 000 puis 7 500, en orange sans « Bloqué »                                                                                                          |
| SPEC-035-03-SC03 | lecture des espèces bloquée → « — » (`exec-livreurs-lecture-impossible.png`)                                                                                                                                                |
| SPEC-035-03-SC04 | 390 px : cartes avec « Espèces », aucun défilement de côté (`exec-livreurs-telephone.png`)                                                                                                                                  |
| SPEC-035-04-SC01 | bloqué : la bande, 11 000 puis 13 000 et 8 000 FCFA, la consigne, « Voir mes gains » ouvre Gains, « En attente de commandes » absent (`exec-livreur-accueil-bloque.png`)                                                    |
| SPEC-035-04-SC02 | 7 000 puis 7 500 sur 8 000 : la ligne « Bientôt au plafond » (`exec-livreur-accueil-proche.png`)                                                                                                                            |
| SPEC-035-04-SC03 | 2 000 sur 8 000 : rien ; lecture bloquée : ni bande ni carte (`exec-livreur-gains-lecture-impossible.png`)                                                                                                                  |
| SPEC-035-04-SC04 | Gains : barre rouge pleine bloqué, orange proche (`exec-livreur-gains-bloque.png`, `exec-livreur-gains-proche.png`)                                                                                                         |
| SPEC-035-04-SC05 | Accueil ouvert à 7 000 ; versement de 5 000 fait par l'API 14 s plus tard ; la ligne disparaît d'elle-même avant 78 s (`exec-livreur-accueil-apres-versement.png`)                                                          |
| SPEC-035-04-SC06 | 360 et 390 px, bloqué et proche : aucun débordement (`exec-livreur-accueil-bloque-360.png`, `exec-livreur-accueil-proche-360.png`)                                                                                          |

Les fichiers construits ont été vérifiés avant chaque passage : la route des reçus présente dans les morceaux de la
console, `couriers/me/cash` dans l'application web (piège du cache des constructions, FEAT-034).

## Trouvé dans Chrome et corrigé

- Le `Select` du kit n'affichait aucune erreur : « Choisissez l'opérateur. » et le refus « opérateur inactif » ne se
  voyaient pas. Le kit a maintenant `error` et `helpText` sur `Select`, comme `Input` (icône et texte, `aria-invalid`,
  annoncé) ; son test a aussi montré que l'aide cachée restait désignée — corrigé dans `Select` (même défaut laissé dans
  `Input`, noté au plan, F-73).
- Sous la bande rouge, « En attente de commandes — elle sonne quand une course arrive » disait le contraire : la carte
  ne s'affiche plus quand le livreur est bloqué (SPEC-035-04 R7, v2).
- L'icône de la ligne « Bientôt au plafond » était écrasée par le texte à côté : les icônes ne rétrécissent plus.

## Relecture du diff

- Pour un admin, « Seul un administrateur peut… » s'affichait un instant avant la lecture du compte : le bouton et la
  phrase attendent maintenant de connaître le rôle (revérifié dans Chrome pour un admin et un compte finance).
- Aucun montant n'est additionné par un écran ; le seuil de 80 % est une seule fonction du SDK en `bigint`.

## Vu en passant, hors de cette feature

- À 360 px, la tuile « Gains aujourd'hui » de l'application livreur coupe « 3 000 FC… » (`StatTile`, depuis
  FEAT-033) : plan F-74, constat d'audit.
