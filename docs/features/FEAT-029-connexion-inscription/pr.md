# feat: version 0.35.0, connexion et inscription refondues, « Paramètres » de l'admin, démo avec de vraies photos (FEAT-029, FEAT-030, FEAT-031)

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. Une seule pull request pour
les trois features, à la demande de l'utilisateur (« commit, push and merge as
well as once »).
-->

## Objectif

- **FEAT-029** — phase 3 de la refonte : connexion et inscription des quatre écrans (site, consoles admin et
  restaurant, application livreur), erreurs dites pendant la saisie, aides à la saisie, transitions.
- **FEAT-030** — la page « Paramètres » de la console admin : mobile money, papiers de la société DJAFAT (RCCM, NIF),
  règles des commandes, contacts. Interfaces seulement : elle appelle des routes **proposées** au propriétaire du dépôt
  et, tant qu'elles n'existent pas, le dit.
- **FEAT-031** — la démonstration : vraies photos de plats libres de droits (CC0) et plats en plus dans les données
  d'essai, quatre restaurants par ligne sur ordinateur, pied de page de cinq liens et leurs pages.

## Avant / après

|                                 | Avant (0.34.0)                                                           | Après (0.35.0)                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Connexion, ordinateur           | une colonne étroite (site) ; une carte centrée (consoles)                | deux panneaux : une photo de plat, puis le formulaire ; ligne d'aide WhatsApp (sauf admin)                 |
| Erreurs                         | toutes à l'envoi, texte rouge sans icône                                 | en quittant un champ, effacées dès que c'est corrigé ; à l'envoi, « N points à corriger » ; icône et texte |
| Code reçu                       | un champ                                                                 | six cases sur un seul champ (remplissage du téléphone, collage), envoi au 6e chiffre                       |
| Mot de passe                    | « 👁 Afficher » ; règles dites en cas d'erreur                           | œil dessiné, règles cochées pendant la saisie, « Majuscules activées »                                     |
| Inscription livreur, restaurant | un long formulaire                                                       | « Étape 2 sur 3 » (vous) puis « Étape 3 sur 3 » (votre activité, votre restaurant)                         |
| Console admin                   | pas de paramètres                                                        | « Paramètres » dans « Réglages » ; enregistrer demande le code de la double authentification               |
| Accueil                         | « Ouverts » puis « Fermés » : 3 + 1 ou 2 + 2 ; une colonne sur téléphone | une grille, les ouverts d'abord : 4 par ligne sur ordinateur, 3 sur tablette, 2 sur téléphone              |
| Photos de la démo               | images grises `placehold.co`                                             | vraies photos de plats ; Poisson braisé, Shawarma poulet, Jus d'orange en plus                             |
| Pied de page                    | logo, phrase, trois colonnes, « Bientôt »                                | cinq liens : Confidentialité, Conditions d'utilisation, Accessibilité, À propos, Contact                   |

## Specs et critères couverts

FEAT-029 : SPEC-029-01@2, 02@2, 03@2, 04@2 — 33 scénarios (27 tests, 4 Chrome, 2 revue). FEAT-030 : SPEC-030-01@1,
02@2, 03@1 — 15 scénarios (11 tests, 2 Chrome, 2 revue). FEAT-031 : SPEC-031-01@1, 02@1, 03@1 — 8 scénarios (3 tests,
4 base privée ou Chrome, 1 revue). Toutes `implemented` ; matrices sans erreur.

## Changements d'architecture

- **SDK** : `form-checks` (le moment des messages, pur) ; aides de `account-form` ; `api.admin.settings` (routes
  proposées, SPEC-030-03).
- **Kit** : `CodeInput`, `PasswordInput`, `ErrorSummary`, `AuthScreen`, `HelpLine`, `StepIn`, `SuccessCheck` ; l'icône
  du message dans `Input` ; onze icônes Lucide ; la grille des restaurants à 2 / 3 / 4 colonnes.
- **Site** : connexion et inscription réécrites ; pied de page `SiteFooter` ; pages `/confidentialite`,
  `/accessibilite`, `/a-propos`, `/contact` ; accueil à une grille ; `pd.w.org` permis pour `next/image`.
- **Consoles** : `/login` en deux panneaux ; double authentification en six cases ; page « Paramètres ».
- **Application livreur** : `CodeBoxes`, `FormBits`, photo sur fenêtre large.
- **Déploiement** : le numéro des commandes va aussi à la console restaurant et à l'application livreur.
- **Données d'essai** : `apps/api/prisma/seed.ts` (photos, trois plats, une catégorie ; une base déjà remplie garde
  toute photo envoyée). Aucune logique du serveur, aucune migration.

## Vérifications exécutées

`verify --full` sur une base neuve et isolée : voir `verification.md` (rapport collé dans `review.md`). Chrome sur les
constructions de production (environnement privé) : les quatre écrans de connexion aux 7 tailles, l'inscription, la
double authentification, la page « Paramètres » (attente, puis parcours complet avec des réponses simulées), l'accueil
aux 7 tailles, les pages du pied de page ; détails dans les `progress.md`.

## Captures

`assets/exec-*.png` des trois dossiers, face aux maquettes faisant foi (FEAT-029-VIS05 à VIS08, FEAT-030-VIS02 à VIS04).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide.

## Risques, exceptions, limites

- FEAT-030 n'enregistre rien tant que le propriétaire n'a pas ajouté les routes (liste dans `docs/ROADMAP.md`).
- Les photos de la démo viennent du CDN du WordPress Photo Directory ; au déploiement de démonstration, relancer le
  remplissage.
- « Confidentialité » est un texte provisoire, comme les « Conditions d'utilisation ».
- Pas essayé sur un vrai téléphone ni avec un lecteur d'écran.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
