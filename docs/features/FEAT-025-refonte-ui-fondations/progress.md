# FEAT-025 — Avancement

<!--
Journal ordinaire (pas un moteur de workflow) : c'est ce que lit
/feature-resume pour reprendre. Mettre à jour à la fin de chaque étape.
Un résultat de vérification n'est valable que pour le commit indiqué :
après toute modification de code, spec, capture ou config qualité, relancer.
-->

| Étape                   | Statut                         | Date       | Notes                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------- | ------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait                           | 2026-11-29 | `pnpm check:specs` sans erreur ; 7 références ouvertes ; chaque critère relié au code ci-dessous                                                                                                                                                                                                                                                           |
| Specs                   | fait                           | 2026-11-29 | SPEC-025-01 à 06 (draft, v1) ; les 10 critères couverts ; 15 scénarios à preuve manuelle ou revue (mesures dans le navigateur, téléphone Android, diff)                                                                                                                                                                                                    |
| Grill-me                | fait                           | 2026-11-29 | aucune question bloquante ; Q16 retenu (`lucide-react`) ; Q17 à Q22 ajoutées (colonne de recherche vide de l'en-tête, débordement de la console restaurant déjà présent, logo unique sur « Mon compte », logo plein format dans l'application livreur web, 16 px dans Expo, tests changés) ; specs passées en clarified (v1)                               |
| Brief                   | fait (régénéré après grill-me) | 2026-11-29 | épingle SPEC-025-01 à 06 @1 (clarified) ; faits vérifiés dans Next.js 15.5 ; tests par paquet (cache turbo)                                                                                                                                                                                                                                                |
| Tests dérivés des specs | fait                           | 2026-11-29 | écrits avant le code, par paquet : `tokens` (valeurs, contraste, contrôles des sources), `ui` (rendu, styles, invariants), `web` (invariants, galerie), consoles et applications Expo (invariants, `app.config`)                                                                                                                                           |
| Implémentation          | fait                           | 2026-12-01 | jetons du logo, logo et icône depuis `djafat/`, police, icônes copiées de Lucide, galerie, en-tête sans colonne vide ; puis corrections de la vérification visuelle (ordre des feuilles de style, largeurs en `em`) et de la revue (contrastes, contrôles de sélection, police des boutons et champs, chargement `optional`, marges et liens des consoles) |
| Vérification visuelle   | fait                           | 2026-12-01 | 17 pages × 7 tailles, 34 planches avant/après dans `assets/`, styles calculés de 36 pages comparés à `main` en production, galerie en développement, police réelle par élément, sauts de mise en page ; téléphone Android : handoff                                                                                                                        |
| Revue qualité           | fait                           | 2026-12-01 | `review.md` : 2 bloquants, 8 majeurs et 12 mineurs corrigés et vérifiés ; 1 mineur laissé (m10, raison donnée), des notes et deux handoffs (téléphones)                                                                                                                                                                                                    |
| PR                      | pull request vers `main`       | 2026-12-04 | demandée par l'utilisateur (« commit, push and deploy ») ; `pr.md` ; version 0.31.0 ; synchronisation S-064 de `docs_2/`                                                                                                                                                                                                                                   |

## Intake (2026-11-29)

Branche `feat/refonte-ui-identite` (d'abord `feat/refonte-ui-fondations`, voir « Dernière
vérification »), partie de `main` à `639e4ce` (0.30.3). Feature confirmée par l'utilisateur le même jour (« Yes, continue with specs ») ; FEAT-025-Q06 tranchée (« With their
screens »).

### Code actuel, critère par critère

| Critère | Existe  | Où (fichier:ligne)                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC01    | non     | Mot écrit en texte : `packages/ui/src/navigation/Header.tsx:39-40` (prop `wordmark`), `Footer.tsx:30` ; valeurs `apps/web/src/app/layout.tsx:36,43` (« DJAFAT »), `apps/admin/src/app/admin/layout.tsx:79`, `apps/restaurant/src/app/restaurant/layout.tsx:54`. Écrans de connexion : `apps/admin/src/app/login/page.tsx:267`, `apps/restaurant/src/app/login/page.tsx:271`, `apps/courier/app/(auth)/login.tsx:314` ; « Mon compte » sans logo, `apps/web/src/app/compte/page.tsx:88`. |
| AC02    | non     | `djafat/logo.png` (2023×777) et `djafat/icon.png` (1254×1254), RGB opaque sur fond blanc ; aucun fichier du code ne les lit.                                                                                                                                                                                                                                                                                                                                                            |
| AC03    | non     | Anciennes icônes `apps/{web,admin,restaurant}/src/app/icon.png` (9 018 octets, ancien « D ») ; ni `icon`, ni écran de démarrage, ni `web.favicon` dans `apps/mobile/app.config.ts` et `apps/courier/app.config.ts`.                                                                                                                                                                                                                                                                     |
| AC04    | non     | `packages/tokens/src/tokens.json` (`brand.primary` `#E8531B`, `accent.secondary` `#0E7C66`, `bg.canvas` `#FBF7F2`) ; en dur : `apps/web/src/app/layout.tsx:17` (`themeColor`), `apps/web/src/app/globals.css:51,55`, `apps/web/src/components/LiveMap.tsx:83`, `apps/web/src/components/courier-rider-icon.ts:12-19`.                                                                                                                                                                   |
| AC05    | partiel | Boutons : `packages/ui/src/buttons/Button.module.css:54-62` (blanc sur `brand.primary`) ; focus 2 px `focus-ring` (= orange) aux lignes 25 et 114.                                                                                                                                                                                                                                                                                                                                      |
| AC06    | non     | Aucun test de contraste ; `packages/tokens/src/tokens.spec.ts:26-28` fige les valeurs du Bloc 2 (`#E8531B`, `#C43D0C`, `#F3EDE4`).                                                                                                                                                                                                                                                                                                                                                      |
| AC07    | non     | `tokens.json:77` nomme « Inter » sans la charger (aucun `next/font` ni `@font-face`) ; corps à 15 px (`tokens.json:83`, `apps/web/src/app/globals.css:25`) ; consoles : style en ligne dans `apps/admin/src/app/layout.tsx` et `apps/restaurant/src/app/layout.tsx`, sans taille de corps.                                                                                                                                                                                              |
| AC08    | non     | Emoji dans `@djafat/ui` : `form/SearchInput.tsx:23`, `catalog/ProductCard.tsx:47,89`, `catalog/RestaurantCard.tsx:76`, `feedback/Alert.tsx:9`, `feedback/EmptyState.tsx:14`, `feedback/ErrorState.tsx:22` ; barre d'onglets `apps/web/src/app/layout.tsx` (prop `icon: string`, `MobileNav.tsx:10`) ; `apps/web/src/components/CartIndicator.tsx` (👤).                                                                                                                                 |
| AC09    | non     | Pas de page de galerie dans `apps/web/src/app`.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| AC10    | —       | Référence : captures du 2026-11-29 ; aucun débordement sur le site client à 360, 390, 820 et 1366 px ; console admin à 1610 px de large dans une fenêtre de 1366 px (menu, phase 1).                                                                                                                                                                                                                                                                                                    |

### Références visuelles

Toutes ouvertes avec l'outil de lecture le 2026-11-29 :

- VIS01 à VIS05 (actuel, contextuel) : conformes à leurs annotations (mot écrit en texte, emoji,
  boutons blancs sur `#E8531B`, formulaire sans logo, « DJAFAT Livreur »).
- VIS06 et VIS07 (attendu, faisant foi) : maquettes approuvées par l'utilisateur avec la feature ;
  mise en page d'aujourd'hui gardée, logo de `djafat/` sur blanc, couleurs du logo, police, icônes.

Aucune capture ne définit seule une règle : chaque point visible est écrit dans un critère.

### Points pour les specs et le grill-me

- **Dépendance d'icônes** : `docs/21` §11 demande de justifier toute nouvelle dépendance, et
  `@djafat/ui` n'en a aucune hors React et Next. `lucide-react` (ISC, nommé par `docs/10`) ou une
  quinzaine d'icônes SVG copiées de Lucide avec leur licence : à trancher (hypothèse technique).
- **Jetons « par ajouts seulement »** (`docs/21` §5, §14.1) : cette feature garde les noms et change
  les valeurs ; le test « Bloc 2 keys are unchanged » suit les nouvelles valeurs (FEAT-025-Q14).
- **Lecture des fichiers de `djafat/`** : `@djafat/ui` est compilé par `tsc` dans `dist/` ;
  importer un PNG hors du paquet demande un mécanisme (composant qui reçoit l'image importée par
  l'application, ou chemin résolu à la construction). Expo : `metro.config.js` surveille déjà la
  racine du dépôt (`watchFolders`).
- **Police** : servie par `next/font/local` dans les trois applications Next.js (FEAT-025-Q13) ;
  budget de `docs/03` (CLS < 0,1).
- **Hors de la feature, déjà constaté** : `docs/features/README.md` n'a pas de ligne pour FEAT-024.

## Implémentation (2026-11-29)

- **Icônes copiées plutôt que dépendance** (précise FEAT-025-Q16) : `lucide-react` 1.73.0 a été
  installé puis retiré. Sa version CommonJS (celle qu'un `require` du kit compilé atteint) crée un
  contexte React sans `"use client"` : risque de casse au rendu serveur, comme `/_not-found` au Bloc 3.
  Le paquet `lucide` (données seules) aurait mis les ~1 600 icônes dans chaque page, le kit étant
  compilé en CommonJS. Les 12 icônes de la phase sont donc copiées dans
  `packages/ui/src/icons/icon-nodes.ts` avec la licence ISC de Lucide (et la licence MIT de Feather
  qu'elle inclut) ; `lucide` 1.73.0 reste en dépendance de développement pour un test qui compare
  chaque copie à l'original. Aucune dépendance d'exécution ajoutée (`docs/21` §11).
- **Police** : fichier variable officiel `PlusJakartaSans[wght].woff2` (60 612 octets, graisses 200
  à 800, 721 glyphes, tous les caractères français testés présents, fonction `tnum` présente),
  rangé dans `packages/ui/assets/fonts/plus-jakarta-sans/` avec `OFL.txt`.
- **Environnement** : `whatsappAnnouncer` manquait dans `@djafat/sdk` compilé de cette copie (ancien
  `dist`) ; `turbo run build --filter='./packages/*'` l'a reconstruit. Rien à voir avec le code de la
  feature.
- **Écart de spec corrigé avant les tests** : SPEC-025-02 SC01 (v2) garde la mention « © 2026
  DJAFAT » du bas du pied de page.

## Vérification visuelle (2026-11-29 au 2026-12-01)

Avant : `djafat-latest` (`main` à `639e4ce`, serveurs de développement 3000 à 3004). Après : cette
branche construite en production (`next start` 3100, 3102, 3103 ; application livreur exportée,
servie sur 3104), API de test 3101 sur la même base (fournisseurs simulés). Pour SC07 et R8, `main`
a aussi été construit en production dans un worktree temporaire (3200, 3202, 3203), retiré
ensuite. Chrome sans interface piloté par le protocole DevTools ; pages connectées avec les comptes
de test (code SMS simulé). Scripts hors dépôt, dans le dossier de travail de la session
(SPEC-025-06 H1). Toutes les mesures ci-dessous portent sur la construction finale.

| Scénario         | Mesure                                                                                                                                            | Résultat                                                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-025-06-SC01 | largeur du document, 17 pages × 7 tailles (119 mesures)                                                                                           | aucun débordement, sauf l'en-tête de la console admin connectée : 1334 px à 1024 et 1427 px à 1366, contre 1517 et 1610 px avant ; tient à 1920 px (exception R5)                                                                                                                                                                                             |
| SPEC-025-06-SC02 | texte visible avant et après, 390 et 1366 px                                                                                                      | 34 sur 34 identiques, hors changements de R1 (suivi de commande compris)                                                                                                                                                                                                                                                                                      |
| SPEC-025-06-SC03 | liens de l'en-tête, des onglets et du pied de page                                                                                                | 34 sur 34 identiques (libellés, destinations, ordre)                                                                                                                                                                                                                                                                                                          |
| SPEC-025-06-SC04 | 34 planches `assets/exec-SPEC-025-06-SC04-<page>-<390\|1366>.png` (17 pages)                                                                      | chaque page ouverte au moins une fois sur la construction finale : seuls les changements de R1. Les « avant » viennent du serveur de développement de `main` ; pour les consoles, il montre des marges que la production n'avait pas (voir FEAT-025-Q29)                                                                                                      |
| SPEC-025-06-SC07 | styles calculés (retraits, marges, écarts, largeurs maximales, affichage, grille), 36 pages × 390, 1024, 1366 px, `main` et branche en production | 0 différence inattendue ; voulues : en-tête de R7, icônes, largeurs qui suivent la police. Après la correction des consoles, leurs 24 pages × 3 largeurs refaites : seule différence, la marge latérale de `<main>` (0 → 16 px à 390, 0 → 24 px à 1024 et 1366). Pages de détail des candidatures non couvertes (aucune candidature dans les données de test) |
| SPEC-025-01-SC05 | focus au clavier (Tab), site, connexion admin, console restaurant                                                                                 | contour bleu marine de 3 px, décalé de 2 px ; onglets à l'intérieur (−3 px, R5) ; le champ de recherche porte le sien sur son cadre                                                                                                                                                                                                                           |
| SPEC-025-01-SC11 | bandeau de suivi « en cours » (classe d'état retirée dans le navigateur, rien d'écrit) : `assets/exec-SPEC-025-01-SC11-suivi-en-cours-390.png`    | avant : blanc sur `#E8531B` ; après : bleu marine `rgb(5, 28, 60)` sur `rgb(253, 105, 1)` (5,81:1), marques en `currentColor`                                                                                                                                                                                                                                 |
| SPEC-025-02-SC06 | 175 logos mesurés                                                                                                                                 | hauteurs 24, 26, 28, 32, 40 px ; rapport 2,593 à 2,613 (fichier : 2,604) ; toujours sur fond blanc                                                                                                                                                                                                                                                            |
| SPEC-025-02-SC07 | icônes d'onglet                                                                                                                                   | 48 px (936 octets) et 256 px (6 182 octets), WebP, 200, dans les trois applications                                                                                                                                                                                                                                                                           |
| SPEC-025-02-SC09 | « D » entier dans le masque rond d'Android                                                                                                        | non vérifiable ici : handoff, vrai téléphone Android                                                                                                                                                                                                                                                                                                          |
| SPEC-025-02-SC10 | requête du logo bloquée                                                                                                                           | boîte gardée : 72,6 × 28 px (390) et 83 × 32 px (1366) dans l'en-tête du site ; connexion admin 104 × 40 px (104,5 chargé), titre immobile                                                                                                                                                                                                                    |
| SPEC-025-03-SC01 | police réellement utilisée par élément (`CSS.getPlatformFontsForNode`), connexion normale                                                         | titre, lien « Compte », boutons, champ de recherche et champs de connexion du site et de la console admin : Plus Jakarta Sans                                                                                                                                                                                                                                 |
| SPEC-025-03-SC02 | requêtes réseau                                                                                                                                   | un seul fichier woff2, servi et préchargé par chaque application ; aucune requête vers Google                                                                                                                                                                                                                                                                 |
| SPEC-025-03-SC03 | accueil invité, réseau lent (150 ms, 200 ko/s, processeur ×4), 3 passages à 390 px, puis 320, 360, 768 px                                         | aucun décalage (chargement `optional`, FEAT-025-Q28) ; accueil connecté : seul le décalage du salut, déjà présent sur `main`                                                                                                                                                                                                                                  |
| SPEC-025-03-SC04 | galerie en développement                                                                                                                          | `document.fonts.check` vrai ; la ligne d'accents dessinée entièrement en Plus Jakarta Sans (41 glyphes, aucune police de repli)                                                                                                                                                                                                                               |
| SPEC-025-03-SC06 | chiffres, connexion normale                                                                                                                       | « 1 111 » et « 8 888 » à 41,13 px tous deux, `tabular-nums` (première visite lente : voir les limites)                                                                                                                                                                                                                                                        |
| SPEC-025-05-SC01 | galerie en développement : `assets/exec-SPEC-025-05-SC01-galerie-{1366,390}.png`                                                                  | sections dans l'ordre (couleurs, texte, icônes, boutons, champs, logo et icône) ; logos à 24, 26, 28, 32 et 40 px                                                                                                                                                                                                                                             |
| SPEC-025-05-SC02 | `/galerie` en production                                                                                                                          | 404                                                                                                                                                                                                                                                                                                                                                           |

### Régression trouvée et corrigée : l'ordre des feuilles de style (SPEC-025-06 R8, FEAT-025-Q23)

La relecture des planches a montré `/restaurants` sans marge latérale à 390 px. Mesuré entre `main`
et la branche construits en production, à CSS de page inchangée : plusieurs pages posent sur
`Container`, `Text` ou `Stack` une classe qui redéclare, à la même spécificité, une propriété du
composant. Next.js fixe l'ordre des feuilles de style route par route, et les imports ajoutés aux
mises en page l'avaient inversé sur six pages du site. Correction : déclaration retirée là où le kit
l'emportait sur `main`, classe doublée là où la page l'emportait. Le contrôle de SC06 a d'abord
échoué sur le code non corrigé, avec 24 conflits (`app/restaurants/page.tsx:79 <Container> .main:
padding-right, padding-left`…) ; il est maintenant partagé (`@djafat/tokens/scan`) et passe dans les
trois applications Next.js.

### Consoles : marges sur téléphone et liens (FEAT-025-Q29)

Les planches finales ont montré que, sur `main` construit en production, le contenu des consoles
touche les bords de l'écran sur téléphone : le `padding: … 0 …` de leur mise en page l'emporte sur
les marges du `Container` en production seulement (le serveur de développement montre 16 px). La
règle « garder le rendu de production » (R8) gardait ce défaut ; les consoles prennent maintenant
les marges du `Container` (16 px, 24 px dès 600 px), et leurs liens le style du site (`text.brand`)
au lieu du bleu du navigateur. Changements visibles signalés à l'utilisateur.

### Arrivée de la police (SPEC-025-03 SC03, FEAT-025-Q28)

Les largeurs en `ch` des états vides et du pied de page sont passées en `em` (mêmes largeurs
finales). Une fois les boutons et les champs passés à la police de la marque, l'arrivée de la police
en `display: swap` décalait encore l'accueil de 0,0103 à 390 px ; une police de repli réglée pour le
français a fait pire (0,0266 à 360 px). Le chargement est donc `optional` : aucun décalage mesuré.

### Limites connues

- Téléphones : masque rond de l'icône sur Android (SC09), icône d'écran d'accueil sur iOS, aspect
  d'une première visite lente sur Android (pas d'Arial : police du système) — à voir sur de vrais
  appareils.
- Première visite lente : la page garde la police de repli (Arial ajustée) ; ses chiffres ne sont
  pas tout à fait alignés (Arial rapproche deux « 1 » : « 1 111 » 39,84 px, « 8 888 » 42,34 px).
  Dès la page suivante, Plus Jakarta Sans sert, en cache.
- Console admin : l'en-tête déborde encore de 905 à environ 1440 px (phase 1, menu de douze liens).
- Connexion des consoles : la carte se recentre quand les moyens de connexion arrivent (0,035 et
  0,038, sous le budget de 0,1).
- Suivi de commande : les étapes à venir sont atténuées (opacité 0,7, 12 px) : environ 3,9:1 sur
  l'orange, au lieu d'environ 2,5:1 avant ; à reprendre avec l'écran de suivi (phase 4).

### Écarts de documentation corrigés

- SPEC-025-04 : R1 et H1 décrivent les icônes copiées (FEAT-025-Q16 complétée, brief corrigé).
- `docs/10-design-system.md` : palette, police et icônes à jour.

## Décisions

- 2026-11-29 : feature confirmée telle qu'écrite, maquettes comprises ; police et icônes des
  applications Expo avec leurs écrans (FEAT-025-Q06).
- 2026-11-30 : une page ne dépend plus de l'ordre des feuilles de style ; la référence est `main`
  construit en production (FEAT-025-Q23, hypothèse technique).
- 2026-11-30 : revue — rôle `text.inverse`, contrôles de sélection en `text.brand`, boutons et champs
  dans la police de la page, chargement `optional`, contrôles de test dans `@djafat/tokens/scan`
  (FEAT-025-Q24 à Q28).
- 2026-12-01 : marges et liens des consoles (FEAT-025-Q29), changement visible signalé à
  l'utilisateur.

## Bloquants

- Aucun.

## Dernière vérification

`node scripts/pipeline/verify.mjs --full` à `0be864d` (2026-12-04, rapport dans `verification.md`),
dans une copie propre du commit, sur une base neuve et isolée (`djafat_feat025`, Redis index 13,
fournisseurs simulés, `NODE_ENV` retiré) : format, specs, hygiène, architecture, outillage du
pipeline, Prisma, typecheck 24/24, lint 24/24, tests 24/24, constructions 16/16, audit et tests
d'intégration (74 s) passent ; `e2e` indisponible (pas de suite versionnée). Aucun nouvel échec, aucun
échec préexistant : pas « tout vert » à cause de `e2e`.

Le même jour, à `034eaa2`, seul `audit` échouait : 29 alertes publiées après le 1er décembre sur des
bibliothèques de `main`. Elles sont traitées dans un commit à part (`0be864d`, audit `RT-02` et
`DEP-01`), hors du périmètre de FEAT-025 mais nécessaire pour que les vérifications de GitHub passent.

Première publication : PR #41, branche `feat/refonte-ui-fondations`. Tout y était vert sauf la recherche
de secrets, une fausse alerte : elle prenait pour un secret la clé d'exemple du standard WebSocket,
écrite dans le nouveau test. La clé est maintenant tirée au hasard à chaque exécution et le commit a été
réécrit, pour que la ligne n'entre jamais dans l'historique de `main` ; les commits corrigés sont sur
`feat/refonte-ui-identite`, dans une nouvelle pull request qui remplace la #41.

## Reste à faire

- Fait le 2026-12-04 : PR #42 fusionnée dans `main` (`c054317`), toutes les vérifications au vert ; serveur mis
  à jour le même jour par l'utilisateur, base sauvegardée avant. Vérifié de l'extérieur à 390 et 1366 px :
  accueil, restaurants, une fiche, « Mon compte » et les connexions admin, restaurant et livreur, sans erreur.
- Sur de vrais téléphones : masque rond de l'icône sur Android (SPEC-025-02-SC09), icône d'écran
  d'accueil sur iOS, première visite lente sur Android.
- Phases suivantes du plan de refonte : menu de la console admin (phase 1), écrans de
  connexion (phase 3), suivi de commande (phase 4).
