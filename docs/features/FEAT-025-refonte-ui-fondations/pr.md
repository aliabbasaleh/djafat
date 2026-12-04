# feat(tokens,web,admin,restaurant,mobile): version 0.31.0, logo et couleurs DJAFAT (FEAT-025), correctifs de sécurité de l'API

<!--
Contenu de PR préparé LOCALEMENT par /feature-pr. La publication distante
(création de la PR sur GitHub) reste une étape humaine ou une intégration
DRAFT (docs/pipeline/draft-integrations.md).
-->

## Objectif

FEAT-025 — phase 0 de la refonte de l'interface : le logo et l'icône de `djafat/`, tels quels,
dans toutes les applications ; les couleurs du logo (orange et bleu marine) ; une vraie police,
Plus Jakarta Sans ; des icônes dessinées à la place des emoji ; une galerie de développement. Les
écrans, menus, textes et parcours ne changent pas, sauf deux corrections décidées à la revue et
signalées (marges et liens des consoles, FEAT-025-Q29 ; chargement de la police, FEAT-025-Q28).

Dans un commit à part (`0be864d`) : les correctifs des alertes de sécurité publiées début décembre,
sans lesquels la vérification `pnpm audit` échoue sur toute pull request, la nôtre comme les autres.

Remplace la #41 : même contenu, un commit réécrit. La recherche de secrets y prenait pour un secret la
clé d'exemple du standard WebSocket, écrite dans un test ; la clé est maintenant tirée au hasard.

## Avant / après

|                   | Avant                                                                                              | Après                                                                                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Logo              | mot « DJAFAT » écrit en texte orange                                                               | `djafat/logo.png` tel quel, sur blanc (24 à 40 px), lu par import relatif ; nom de la console à côté                                                                                                     |
| Icône             | ancien « D » (`icon.png` copié dans chaque application)                                            | `djafat/icon.png` tel quel : onglet 48 px, écran d'accueil 256 px, icône et écran de démarrage des applications Expo                                                                                     |
| Couleurs          | orange `#E8531B`, vert `#0E7C66`, fond crème                                                       | orange du logo `#FD6901`, bleu marine `#051C3C`, fond gris clair ; texte sur l'orange en bleu marine (5,81:1), texte orange en `#C44A00` (4,85:1), blanc sur rouge et vert ; nouveau rôle `text.inverse` |
| Police            | « Inter » nommée mais jamais chargée ; boutons et champs dans la police du système ; corps à 15 px | Plus Jakarta Sans servie et préchargée par chaque application (60 Ko, `display: optional`), boutons et champs compris ; corps à 16 px ; chiffres alignés                                                 |
| Icônes            | emoji (🔎 ⭐ 🍲 ⚠ 🏠 🛒 📍 👤…)                                                                   | 12 icônes Lucide dessinées (copiées avec leur licence), cachées aux lecteurs d'écran quand elles décorent                                                                                                |
| Contrôles choisis | orange avec texte blanc                                                                            | `text.brand` (orange foncé) avec texte blanc ; onglet actif de la barre du bas en gras                                                                                                                   |
| Focus             | contour orange de 2 px                                                                             | contour bleu marine de 3 px                                                                                                                                                                              |
| En-tête           | colonne de 240 px réservée à une recherche absente                                                 | liens alignés à droite ; console restaurant sans débordement ; console admin 1427 px dans 1366 (1610 avant)                                                                                              |
| Consoles          | contenu collé aux bords sur téléphone (production seulement) ; liens bleus du navigateur           | marges de 16 px (24 px dès 600 px) ; liens orange foncé                                                                                                                                                  |
| Galerie           | —                                                                                                  | `/galerie` en développement, 404 en production                                                                                                                                                           |

## Correctifs de sécurité (commit `0be864d`)

29 alertes ont été publiées après le 1er décembre sur des bibliothèques que `main` utilise déjà
(fichier de verrouillage inchangé). Constat `RT-02` et note `DEP-01` de l'audit (`docs_2/FINDINGS.md`).

- **API, temps réel** : avec `engine.io` 6.6.10, une demande de WebSocket sur une adresse inconnue,
  coupée net, arrêtait l'API quand on la joignait directement (reproduit sur une copie privée ; une
  seule demande, sans compte). Derrière Caddy 2.8.4, comme en production, 600 demandes coupées ne
  l'ont pas arrêtée. Corrigé par `engine.io` 6.6.13 et `ws` 8.23.1. Nouveau test d'intégration
  `realtime-broken-connection.int.spec.ts` : il échoue avec l'ancienne version.
- **Outils** : `ws` 7.5.14 et 6.2.7, `cross-spawn` 7.1.2, `terser` 5.51.4, `node-forge` 1.4.4,
  `tar` 7.5.24. Aucun autre paquet ne bouge dans le fichier de verrouillage.
- **Acceptées, avec leur raison dans `scripts/pipeline/baselines/audit.json`** : 19 alertes sur `tar`
  (corrigées seulement dans la version 8, que l'outil d'Expo SDK 53 ne sait pas utiliser ; `tar` ne
  sert qu'à préparer les applications sur un poste de développement, jamais sur le serveur) et une sur
  `minimatch` (une fonction que personne n'appelle). Elles partiront avec la mise à jour d'Expo.

## Specs et critères couverts

Six specs, toutes `implemented` : SPEC-025-01@2, SPEC-025-02@4, SPEC-025-03@2, SPEC-025-04@3,
SPEC-025-05@2, SPEC-025-06@3 (`node scripts/pipeline/check-specs.mjs --matrix FEAT-025`) :

| Critère                      | Spec (version)              | Scénario         | Preuve                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | --------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FEAT-025-AC04                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC01 | `packages/tokens/src/tokens.spec.ts`                                                                                                                                                                                                                                                                                                                                      |
| FEAT-025-AC04                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC02 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/courier/lib/brand-invariants.spec.ts`<br>`apps/mobile/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/tokens/src/brand-scan.spec.ts`<br>`packages/ui/src/brand-invariants.spec.ts`                                 |
| FEAT-025-AC05                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC03 | `packages/ui/src/styles.spec.ts`                                                                                                                                                                                                                                                                                                                                          |
| FEAT-025-AC05                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC04 | `apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/styles.spec.ts`                                                                                                                                                                                                                                                                                           |
| FEAT-025-AC05                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC05 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC04, FEAT-025-AC06 | SPEC-025-01@2 (implemented) | SPEC-025-01-SC06 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/courier/lib/brand-invariants.spec.ts`<br>`apps/mobile/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/brand-invariants.spec.ts`                                                                             |
| FEAT-025-AC06                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC07 | `packages/tokens/src/contrast.spec.ts`                                                                                                                                                                                                                                                                                                                                    |
| FEAT-025-AC06                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC08 | `packages/tokens/src/contrast.spec.ts`                                                                                                                                                                                                                                                                                                                                    |
| FEAT-025-AC04                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC09 | `apps/web/src/lib/brand-invariants.spec.ts`                                                                                                                                                                                                                                                                                                                               |
| FEAT-025-AC04                | SPEC-025-01@2 (implemented) | SPEC-025-01-SC10 | _review_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC05, FEAT-025-AC06 | SPEC-025-01@2 (implemented) | SPEC-025-01-SC11 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/courier/lib/button-colours.spec.ts`<br>`apps/mobile/lib/button-colours.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/tokens/src/brand-scan.spec.ts`<br>`packages/ui/src/brand-invariants.spec.ts`<br>`packages/ui/src/styles.spec.ts` |
| FEAT-025-AC05, FEAT-025-AC06 | SPEC-025-01@2 (implemented) | SPEC-025-01-SC12 | `apps/courier/lib/brand-invariants.spec.ts`<br>`apps/mobile/lib/brand-invariants.spec.ts`<br>`packages/ui/src/styles.spec.ts`                                                                                                                                                                                                                                             |
| FEAT-025-AC01, FEAT-025-AC02 | SPEC-025-02@4 (implemented) | SPEC-025-02-SC01 | `packages/ui/src/brand/BrandLogo.spec.tsx`<br>`packages/ui/src/navigation/Footer.spec.tsx`<br>`packages/ui/src/navigation/Header.spec.tsx`                                                                                                                                                                                                                                |
| FEAT-025-AC01                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC02 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/navigation/Header.spec.tsx`                                                                                                                                                                                                                       |
| FEAT-025-AC01                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC03 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/courier/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/brand/AuthBrand.spec.tsx`                                                                                                                                                                          |
| FEAT-025-AC01                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC04 | `apps/web/src/lib/brand-invariants.spec.ts`                                                                                                                                                                                                                                                                                                                               |
| FEAT-025-AC02                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC05 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/courier/lib/brand-invariants.spec.ts`<br>`apps/mobile/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/brand-invariants.spec.ts`                                                                             |
| FEAT-025-AC02                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC06 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC03                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC07 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/brand/metadata.spec.ts`                                                                                                                                                                            |
| FEAT-025-AC03                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC08 | `apps/courier/lib/brand-invariants.spec.ts`<br>`apps/mobile/lib/brand-invariants.spec.ts`                                                                                                                                                                                                                                                                                 |
| FEAT-025-AC03                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC09 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC02                | SPEC-025-02@4 (implemented) | SPEC-025-02-SC10 | `packages/ui/src/brand/BrandLogo.spec.tsx`                                                                                                                                                                                                                                                                                                                                |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC01 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC02 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC03 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC04 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC05 | `packages/tokens/src/tokens.spec.ts`                                                                                                                                                                                                                                                                                                                                      |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC06 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC07                | SPEC-025-03@2 (implemented) | SPEC-025-03-SC07 | `apps/admin/src/lib/brand-invariants.spec.ts`<br>`apps/restaurant/src/lib/brand-invariants.spec.ts`<br>`apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/styles.spec.ts`                                                                                                                                                                                    |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC01 | `packages/ui/src/brand-invariants.spec.ts`<br>`packages/ui/src/feedback/EmptyState.spec.tsx`                                                                                                                                                                                                                                                                              |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC02 | `apps/web/src/lib/brand-invariants.spec.ts`<br>`packages/ui/src/navigation/Header.spec.tsx`                                                                                                                                                                                                                                                                               |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC03 | `packages/ui/src/icons/Icon.spec.tsx`                                                                                                                                                                                                                                                                                                                                     |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC04 | `packages/ui/src/icons/Icon.spec.tsx`                                                                                                                                                                                                                                                                                                                                     |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC05 | `packages/ui/src/navigation/MobileNav.spec.tsx`<br>`packages/ui/src/styles.spec.ts`                                                                                                                                                                                                                                                                                       |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC06 | `packages/ui/src/feedback/Greeting.spec.tsx`                                                                                                                                                                                                                                                                                                                              |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC07 | `packages/ui/src/feedback/EmptyState.spec.tsx`                                                                                                                                                                                                                                                                                                                            |
| FEAT-025-AC08                | SPEC-025-04@3 (implemented) | SPEC-025-04-SC08 | _review_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC09                | SPEC-025-05@2 (implemented) | SPEC-025-05-SC01 | `apps/web/src/app/galerie/page.spec.tsx`                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC09                | SPEC-025-05@2 (implemented) | SPEC-025-05-SC02 | `apps/web/src/app/galerie/page.spec.tsx`                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC09                | SPEC-025-05@2 (implemented) | SPEC-025-05-SC03 | `apps/web/src/app/galerie/page.spec.tsx`<br>`packages/tokens/src/contrast.spec.ts`                                                                                                                                                                                                                                                                                        |
| FEAT-025-AC09                | SPEC-025-05@2 (implemented) | SPEC-025-05-SC04 | `apps/web/src/app/galerie/page.spec.tsx`<br>`apps/web/src/lib/brand-invariants.spec.ts`                                                                                                                                                                                                                                                                                   |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC01 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC02 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC03 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC04 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC05 | _review_                                                                                                                                                                                                                                                                                                                                                                  |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC06 | `apps/admin/src/lib/kit-overrides.spec.ts`<br>`apps/restaurant/src/lib/kit-overrides.spec.ts`<br>`apps/web/src/lib/kit-overrides.spec.ts`<br>`packages/tokens/src/kit-overrides.spec.ts`                                                                                                                                                                                  |
| FEAT-025-AC10                | SPEC-025-06@3 (implemented) | SPEC-025-06-SC07 | _manual_                                                                                                                                                                                                                                                                                                                                                                  |

## Changements d'architecture

- Couches touchées : presentation (kit `@djafat/ui` : `Icon`, `BrandLogo`, `AuthBrand`, icônes
  d'onglet, styles ; mises en page et CSS des applications), domain (jetons `@djafat/tokens`),
  client-logic (couleurs des boutons des applications Expo dans des modules purs, contrôles des
  tests).
- Nouvelle entrée `@djafat/tokens/scan` : contraste, contrôles de sources, contrôle de l'ordre des
  feuilles de style. Utilisée par les tests et la galerie de développement ; absente des paquets
  servis (vérifié dans les morceaux du site et le paquet de l'application livreur).
- Aucune dépendance d'exécution ajoutée. `lucide` 1.73.0 en dépendance de développement de
  `@djafat/ui`, pour le test qui compare les icônes copiées à l'original. Police rangée dans
  `packages/ui/assets/fonts/plus-jakarta-sans/` avec sa licence SIL OFL.
- FEAT-025 n'ajoute ni ne retire aucune entrée de référence (celles de l'audit viennent du commit de
  sécurité, voir plus haut) ; aucun `eslint-disable`, `.only` ni `.skip`. Seul test existant modifié : `packages/tokens/src/tokens.spec.ts`, parce que l'exigence change
  (FEAT-025-Q14, Q21, Q24).
- Aucune route, donnée ni migration ; `@djafat/sdk`, argent, grand livre et autorisations non
  touchés.

## Vérifications exécutées

**verify:full** sur `0be864d` — 2026-12-04T13:28:39.027Z

| Vérification       | Résultat        | Détail                                                                            |
| ------------------ | --------------- | --------------------------------------------------------------------------------- |
| `format`           | ✅ pass         | 7s                                                                                |
| `specs`            | ✅ pass         | 0s                                                                                |
| `hygiene`          | ✅ pass         | 0s                                                                                |
| `arch`             | ✅ pass         | 1s                                                                                |
| `pipeline-tooling` | ✅ pass         | 2s                                                                                |
| `prisma`           | ✅ pass         | 1s                                                                                |
| `typecheck`        | ✅ pass         | 24/24 tasks ok                                                                    |
| `lint`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `test`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `build`            | ✅ pass         | 16/16 tasks ok                                                                    |
| `audit`            | ✅ pass         | no advisory beyond the baseline                                                   |
| `test:int`         | ✅ pass         | 73s                                                                               |
| `e2e`              | ⚪ indisponible | no versioned E2E suite yet — the 19-step pilot is a manual runbook (docs/36 §6.4) |

**Verdict** : no new failure — NOT all green (0 pre-existing failure(s), 1 unavailable, 0 skipped)

Lancé le 2026-12-04 dans une copie propre du commit `0be864d`, sur une base de données neuve et isolée
(`djafat_feat025`, Redis index 13), `.env` généré par `env-init` (SMS, e-mail et WhatsApp simulés),
`NODE_ENV` retiré. Classement : **aucun nouvel échec ; aucun échec préexistant ; 1 indisponible (`e2e`,
pas de suite versionnée) ; 0 ignoré.** Ce n'est donc pas « tout vert ». Après ce commit, seuls des
documents ont changé.

Répétition de la mise en ligne, dans des copies propres de la branche : les étapes de
`next.Dockerfile` (site et deux consoles), de `caddy.Dockerfile` (application livreur) et de
`api.Dockerfile` (API et worker). Tout se construit ; le site et les consoles servent leur page, le logo
et l'icône ; `/galerie` répond 404 ; l'API démarre (`/v1/health` répond 200) sans aucun paquet d'Expo.
Ces étapes ont tourné sur un Mac, pas dans Docker : l'image de l'API n'a pas pu y être construite, le
conteneur n'arrivant pas à joindre le registre npm (délai de connexion dépassé). `expo prebuild` crée le
projet Android des deux applications mobiles avec les outils mis à jour.

Vérification dans un vrai navigateur (Chrome sans interface, constructions de production ; détail
et chiffres dans `progress.md`, « Vérification visuelle ») : débordement aux 7 tailles, texte et
liens avant/après (34 sur 34), 175 logos, styles calculés de 36 pages comparés à `main` en
production (0 différence inattendue ; consoles : seulement les marges voulues), police réellement
utilisée par élément, aucun décalage à l'arrivée de la police sur réseau lent, logo bloqué, galerie
en développement. Revue : `review.md` (prêt pour PR).

## Captures

- Planches avant/après de 17 pages à 390 et 1366 px :
  `assets/exec-SPEC-025-06-SC04-<page>-<390|1366>.png` (« avant » : serveur de développement de
  `main` ; pour les consoles, il montre des marges que la production n'avait pas).
- Bandeau de suivi de commande en cours, avant/après :
  `assets/exec-SPEC-025-01-SC11-suivi-en-cours-390.png`.
- Galerie en développement : `assets/exec-SPEC-025-05-SC01-galerie-1366.png`, `…-390.png`.
- Cibles (attendu, faisant foi) : `assets/fondations-attendu-mobile.png`,
  `assets/fondations-attendu-desktop.png` (FEAT-025-VIS06, VIS07).

## Échecs préexistants

Aucun : `scripts/pipeline/baselines/known-failures.json` est vide (`tasks: {}`, `commands: {}`).

## Risques, exceptions, migrations, limites

- Changements visibles décidés à la revue, réversibles : marges et liens des consoles
  (FEAT-025-Q29) ; police chargée en `optional` : sur une première visite lente, la première page
  garde la police de repli, Plus Jakarta Sans sert dès la suivante (FEAT-025-Q28).
- À vérifier sur de vrais téléphones : masque rond de l'icône sur Android (SPEC-025-02-SC09), icône
  d'écran d'accueil sur iOS, aspect d'une première visite lente sur Android (pas d'Arial).
- Première visite lente : chiffres de la police de repli pas tout à fait alignés (Arial rapproche
  deux « 1 »).
- Console admin : l'en-tête déborde encore de 905 à environ 1440 px (phase 1, menu de douze liens).
- Connexion des consoles : la carte se recentre quand les moyens de connexion arrivent (0,035 et
  0,038, sous le budget de 0,1).
- Suivi de commande : étapes à venir atténuées, environ 3,9:1 sur l'orange (2,5:1 avant) ; à
  reprendre avec l'écran de suivi (phase 4).
- Application livreur dans le navigateur : le logo plein format (1,15 Mo) est chargé, mis en cache
  ensuite (FEAT-025-Q19). Applications Expo : police du système (FEAT-025-Q06) ; les emoji de leurs
  écrans changent avec leur phase (FEAT-025-Q12).
- Alertes acceptées (voir « Correctifs de sécurité ») : à retirer avec la mise à jour d'Expo.
- API jointe directement, sans proxy : quelques demandes coupées qui envoyaient aussi des données
  gardent leur connexion (3 sur 300 à l'essai). Derrière Caddy, aucune.
- Retour arrière : annuler le commit et reconstruire les applications ; aucune migration.
- Dans cette pull request aussi : version 0.31.0, ligne du journal et suite du plan dans
  `docs/ROADMAP.md`, synchronisation S-064 de `docs_2/`, note dans `docs/DESIGN-SPEC-EXTRACT.md` (la
  fiche du 6 novembre décrit l'ancienne palette).
- Mise en ligne : `git pull` et reconstruction des images (`infra/deploy/install.sh`) ; aucune
  migration, aucune nouvelle variable d'environnement.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
