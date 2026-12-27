# FEAT-046 — Avancement

<!--
Journal ordinaire (pas un moteur de workflow) : c'est ce que lit
/feature-resume pour reprendre. Mettre à jour à la fin de chaque étape.
Un résultat de vérification n'est valable que pour le commit indiqué :
après toute modification de code, spec, capture ou config qualité, relancer.
-->

| Étape                   | Statut | Date       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | ------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-26 | une série de quatre questions (« Questions, then build directly ») ; 7 captures de `main` 9473ae1 (0.52.1) prises sur le banc et ouvertes une à une (VIS01–VIS07)                                                                                                                                                                                                                                                                                          |
| Specs                   | fait   | 2026-12-27 | SPEC-046-01 à 07, `implemented` : 01 et 02 en v3, 03, 04 et 07 en v2 (Q32 à Q38, au banc et à la revue ; SC12 ajouté) ; les specs d'autres features changées par FEAT-046 en nouvelle version, une note datée chacune, leurs briefs réépinglés : SPEC-021-02 v4, 021-04 v2, 022-01 v5, 022-02 v5, 022-08 v8, 023-05 v4, 026-04 v4, 027-01 v3, 029-01 v4, 029-03 v3, 029-04 v5, 033-01 v2, 040-01 v2, 042-03 v3, 042-04 v2, 044-05 v4, 045-01 v4, 045-05 v4 |
| Grill-me                | fait   | 2026-12-27 | `clarifications.md` : Q01–Q04 tranchées (utilisateur) ; Q05–Q29 et Q31–Q38 hypothèses, à confirmer ; Q30 ouverte, non bloquante                                                                                                                                                                                                                                                                                                                            |
| Brief                   | fait   | 2026-12-27 | `brief.md` épingle 01@3, 02@3, 03@2, 04@2, 05@1, 06@1, 07@2 ; le tableau des fichiers et des essais refait sur ce qui est construit                                                                                                                                                                                                                                                                                                                        |
| Implémentation et tests | fait   | 2026-12-27 | après la revue : SDK 21 fichiers / 167 tests, application livreur 27 / 154, site 70 / 634, `tokens` 4 / 27, `ui` 39 / 175, tous verts ; vérification des types sans erreur                                                                                                                                                                                                                                                                                 |
| Banc                    | fait   | 2026-12-27 | sur la construction de la branche, base `djafat_e2e_046` : `courier-app`, `courier-signup`, `network-cut`, `served-like-production`, 23 tests verts ; puis `courier-app` seul après SPEC-046-01-SC12, 9 verts ; le 27 déc., après la revue, les 23 verts, ses vérifications nouvelles vues en échec (`review.md`). Quatre défauts trouvés et corrigés, trois erreurs d'essai corrigées (plus bas)                                                          |
| Visuel                  | fait   | 2026-12-27 | 15 captures de la branche (`assets/exec-*.png`), dont 5 reprises et 1 nouvelle le 27 déc. après la revue, ouvertes une à une et comparées aux 7 « actuel » (plus bas)                                                                                                                                                                                                                                                                                      |
| Revue qualité           | fait   | 2026-12-27 | `review.md` : `spec-reviewer` le 26 déc., aucun bloquant ni majeur ; 5 mineurs et 6 notes traités (11 b laissé, avec sa raison) ; `verify --full` le 27 déc. : les 13 vérifications passent (`verification.md`)                                                                                                                                                                                                                                            |
| PR                      | fait   | 2026-12-27 | `pr.md` ; avec l'accord de l'utilisateur (27 déc.) : `d8ac35a` (0.53.0), `main` 0.52.2 fusionné (`bb7123e`), S-126, la PR #83 ; sa première CI : deux nouveaux échecs de la branche (Windows : le `#!` du script de compression ; Linux : le champ du téléphone à 320 px), corrigés en 0.53.1 (`729ce82`, `9601d7b`) ; `verify --full` 13 sur 13 sur `9601d7b` ; fusion quand tout est vert                                                                |

## Point de départ

Branche `feat/livreur-finitions`, partie de `9473ae1` (`main` 0.52.1, la fusion de la PR #82), sans branche distante.
Un commit local avant le code : `6324c7d` (synchronisation docs_2 S-125). Le portail livreur est le deuxième des
quatre (site, livreur, admin, restaurant ; mémoire `djafat-portal-by-portal`). Aucun commit nouveau sur `main` le
2026-12-26 ; les PR ouvertes du propriétaire (#53, #58, #61, #65, #67, #78) ne touchent pas l'application livreur
(#78 change d'autres parties de `scripts/e2e/browser/run.mjs`).

## Mesures du départ (`main` 9473ae1, banc, 2026-12-26)

- Largeurs (R-25) : aux 7 tailles, la connexion, l'accueil, les courses, les gains, le profil et les papiers n'ont
  aucun texte ni aucune commande hors de la fenêtre ou de sa boîte ; seule la photo de la connexion, à 1024 px et
  plus, dépasse son volet, qui la coupe exprès. À 320 px, « WhatsApp » (81 px) et « Bientôt disponible » (99 px)
  tiennent dans leurs boutons de 140 px (FEAT-045-Q22 : rien à corriger, VIS07).
- La version web : un fichier JavaScript de 1 229 257 octets ; à la volée (zstd rapide) 372 031 ; compressé à l'avance
  301 139 en Brotli 11 (−19 %) et 316 621 en zstd 19 ; `index.html` 1 220 octets (Brotli 473, zstd 662) ;
  `metadata.json` 49 octets.
- Les quartiers : `GET /geo/neighbourhoods` en rend 28.
- Les codes du banc : 16 codes par SMS dans la suite du navigateur ; les numéros 001, 002 et 003 à 3 (Q26).

## Ce que le banc a trouvé (2026-12-26)

En écrivant puis en faisant tourner les essais du banc, quatre défauts de l'application, chacun corrigé et prouvé :

- **« Compte livreur créé » cassait la page web.** `AccessibilityInfo.sendAccessibilityEvent` n'existe pas dans
  react-native-web : après le bon code, l'écran restait blanc (« o.sendAccessibilityEvent is not a function »).
  Sur le web, le titre reçoit maintenant le focus directement (`tabindex="-1"`, puis `focus()`), comme
  `WhatsappLogin.tsx` ; sur le téléphone, rien ne change. SPEC-046-01-SC01 vérifie que le titre a le focus.
- **L'adresse d'un autre compte est refusée au code, pas avant** (Q35, lu dans le serveur). L'application disait
  en haut « Cette adresse e-mail a déjà un compte : connectez-vous. » ; elle revient à « Votre adresse e-mail »,
  « Cette adresse est déjà utilisée par un autre compte. » sous l'adresse, le curseur dessus (`emailCodeRefusal`).
  SPEC-046-02 v2, SC07.
- **Passer 905 px refaisait l'écran** (Q36) : la connexion avait deux arbres, avec et sans photo ; « Devenir livreur
  avec ce compte » repartait de sa première étape, tout ce qui était tapé perdu. Un seul arbre maintenant
  (`AuthSplit`). Le parcours B du banc le prouve : le nom tapé reste après les sept largeurs.
- **Les onglets du livreur ne disaient pas lequel est ouvert** aux lecteurs d'écran sur le web (défaut d'avant cette
  feature : react-native-web ignore `accessibilityState`) : `aria-selected` sur chaque onglet. Trouvé par
  SPEC-046-05-SC04 ; SPEC-026-04 v4.

Trouvé en construisant : sur `main`, la colonne de 480 px de la racine enfermait aussi la connexion, photo comprise,
contre SPEC-029-01 R1 (Q32) ; elle ne vaut plus que pour les écrans connectés. SPEC-046-01-SC12 le vérifie aux 7
tailles : à 1366 px, la photo occupe les 683 px de gauche, le formulaire commence à 816 px.

Trois erreurs dans les essais, corrigées vers la spec, jamais vers le code :

- la phrase de l'accueil attendue avec des apostrophes typographiques, quand SPEC-046-04 R5 (et l'écran) a des
  apostrophes droites ;
- SPEC-046-06-SC03 lisait `content-length`, absent en HTTP/2, puis la taille de Playwright, qui compte les trames :
  la taille reçue se lit maintenant dans le navigateur (`encodedBodySize`) et vaut celle de la copie `.br` ;
- SPEC-046-04-SC05 (« rien dans la console ») voyait les 404 de `GET /couriers/me/application` : le livreur de
  démonstration, créé par l'équipe, n'a pas de dossier (défaut d'avant, lu depuis FEAT-022). Seules ces lignes du
  navigateur, à cette adresse exacte, sont mises de côté ; tout ce que le script écrit compte.

## Mesures de la fin (branche, banc, 2026-12-26 ; tailles reprises le 2026-12-27, après la revue et en 0.53.1)

- La version web : le fichier JavaScript fait 1 268 883 octets en 0.53.1 (1 268 872 en 0.53.0 ; +3 %, les écrans de
  l'inscription et de « Devenir livreur ») ; ses copies, 309 737 octets en Brotli 11 et 325 548 en zstd 19 ;
  `index.html`, 473 et 662. Le banc envoie la copie Brotli telle quelle : 309 673 octets reçus (`encodedBodySize`) sur
  la construction de la 0.53.0, contre 372 031 compressés à la volée sur la construction de `main`. La compression prend environ 1,4 s de la construction.
- Largeurs (R-25) : aux 7 tailles, rien ne dépasse, ni sur les écrans de départ, ni sur la connexion et les deux
  étapes de l'inscription, ni, la fenêtre redimensionnée sur place, sur l'étape du code, « Compte livreur créé »,
  « Devenir livreur avec ce compte » et l'accueil avec la bannière.

## Captures (`assets/`, 2026-12-26 ; reprises le 2026-12-27, après la revue)

| Capture                                                              | Comparée à   | Ce qui change                                                                                                                                                                    |
| -------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `exec-connexion-390.png`                                             | VIS01        | rien à l'écran : « Devenir livreur » est au même endroit, il ouvre `/signup`                                                                                                     |
| `exec-connexion-320.png`                                             | VIS07        | rien : la rangée « SMS » / « WhatsApp » tient                                                                                                                                    |
| `exec-connexion-1366.png`, `exec-inscription-1366.png`               | —            | la photo sur la moitié gauche de la fenêtre, le formulaire à droite (Q32)                                                                                                        |
| `exec-inscription-etape1-390.png`, `exec-inscription-etape2-390.png` | VIS03, VIS04 | les champs du site, dans l'application : véhicule et quartier en boutons, la date tapée, « Lire les conditions d’utilisation », la phrase du code sous « Créer mon compte »      |
| `exec-inscription-etape2-rempli-390.png`                             | VIS04        | l'étape remplie (27 déc., après la revue) : la coche de la case des conditions dessinée, masquée des lecteurs d'écran ; « Moto » et le premier quartier choisis                  |
| `exec-inscription-code-390.png`, `exec-compte-cree-390.png`          | —            | le code, puis la coche dessinée, la liste du dossier d'une moto et « Compléter mon dossier »                                                                                     |
| `exec-devenir-livreur-390.png`, `exec-devenir-adresse-390.png`       | VIS02        | le refus remplacé par « Devenir livreur avec ce compte » : le compte client de démonstration (son adresse d'abord), puis un compte créé par un code SMS (son nom et son adresse) |
| `exec-site-inscription-livreur-390.png`                              | VIS03        | sur le site, l'ancien lien ouvre le formulaire du client                                                                                                                         |
| `exec-accueil-en-ligne-390.png`                                      | VIS05        | la nouvelle phrase de l'écran allumé                                                                                                                                             |
| `exec-accueil-coupure-390.png`, `exec-accueil-retour-390.png`        | VIS06        | l'écran et l'interrupteur gardés, la bannière en haut, la phrase sous l'interrupteur ; puis « De nouveau en ligne »                                                              |

Le 27 déc., après les corrections de la revue, `exec-connexion-390.png`, les deux étapes de l'inscription et les deux
« Devenir livreur » ont été reprises et ouvertes une à une : rien ne change à l'écran (le focus donné aux titres ne se
voit pas, « Afficher » garde sa place) ; `exec-inscription-etape2-rempli-390.png` est nouvelle.

Le salut « 👋 » de l'accueil est l'exception permise par SPEC-033-07 (le test des émoji le garde).

## Preuves à la main, après cette PR

- SPEC-046-04-SC07 : l'écran allumé sur un vrai téléphone Android, avec F-50 (la nouvelle construction).
- SPEC-046-01 R8, SPEC-046-02 R8 : le bouton « Retour » d'Android, avec F-50 ; le modèle des étapes est prouvé par
  SPEC-046-01-SC10 et SPEC-046-02-SC09.
- SPEC-046-01 « UI », SPEC-046-02 « UI » (Q38) : avec TalkBack, le titre de l'étape qui s'ouvre lu d'abord, et un
  choix à corriger qui prend le focus (`sendAccessibilityEvent`, prouvé dans le navigateur seulement), avec F-50.
- SPEC-046-07 « UI » : « Afficher / Masquer » assez grand pour un doigt sur le téléphone (44 px de haut ; mesuré dans
  le navigateur seulement), avec F-50.
