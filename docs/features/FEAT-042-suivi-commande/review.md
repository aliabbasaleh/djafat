# FEAT-042 — Revue qualité

<!--
Produit par /feature-review (sous-agent spec-reviewer, contexte neuf).
Deux parties séparées : ce que les OUTILS ont mesuré (déterministe) et ce que
la REVUE juge (avis argumenté). Ne jamais présenter un avis comme une mesure.
-->

Revue du 19 déc. 2026 sur `a54395c` (`main`, 0.48.1) + changements non validés de la branche `feat/suivi-commande`.
Revue faite par le sous-agent `spec-reviewer` (lecture seule, contexte neuf), puis chaque constat vérifié et traité dans
cette session ; les outils ont été relancés après les corrections.

## 1. Résultats déterministes

`node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-042-suivi-commande/verification.md`, sur l'état
final du code et des specs (base isolée `djafat_e2e` recréée, Redis 13 vidé, secrets jetables et variables de la tâche
d'intégration de la CI, aucun `.env` ; le parcours du navigateur sur sa propre base `djafat_e2e_verify_e2e`, Redis 15),
rapport du 2026-12-19 à 19:51 UTC tel quel :

| Vérification       | Résultat | Détail                          |
| ------------------ | -------- | ------------------------------- |
| `format`           | ✅ pass  | 9s                              |
| `specs`            | ✅ pass  | 0s                              |
| `hygiene`          | ✅ pass  | 0s                              |
| `arch`             | ✅ pass  | 1s                              |
| `pipeline-tooling` | ✅ pass  | 2s                              |
| `prisma`           | ✅ pass  | 1s                              |
| `typecheck`        | ✅ pass  | 24/24 tasks ok                  |
| `lint`             | ✅ pass  | 24/24 tasks ok                  |
| `test`             | ✅ pass  | 24/24 tasks ok                  |
| `build`            | ✅ pass  | 16/16 tasks ok                  |
| `audit`            | ✅ pass  | no advisory beyond the baseline |
| `test:int`         | ✅ pass  | 72s                             |
| `e2e`              | ✅ pass  | 139s                            |

**Verdict** : all checks pass — aucun échec nouveau, aucun échec connu, rien de sauté ni d'indisponible.

`node scripts/pipeline/check-specs.mjs --matrix FEAT-042` : 0 erreur ; les 35 scénarios ont une preuve — 32 par un test,
SPEC-042-01-SC08 et SPEC-042-04-SC06 par la revue (ci-dessous), SPEC-042-04-SC07 à la main (`progress.md`, « Captures »).

Mesures faites à part, sur le banc (`run.mjs --serve`, base neuve) :

- Construction du site (`apps/web/.next`, `app-build-manifest.json`) : avant correction, le morceau de `socket.io-client`
  était dans `/layout` (toutes les pages) ; après, aucune page ne le charge d'avance — il est dans un morceau à part
  (`9809.*.js`, 41,4 Kio, 12,7 Kio compressé) chargé à l'ouverture d'un canal.
- Boutons de l'aide : 48 px de haut aux 7 tailles (320 à 1920 px), site construit avec le numéro des commandes.
- `measure.mjs` (Lighthouse, 3G lente, avant les corrections de revue) : accessibilité 100 sur les 10 pages, CLS 0,076
  au plus.

## 2. Constats de revue

| #   | Sévérité             | Emplacement                                                         | Constat                                                                                                                                                            | Justification                                                                                                | Correction attendue                                                     | Suite donnée                                                                                                                                                                                                                                         |
| --- | -------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | majeur               | `apps/web/src/lib/realtime.ts:4` (par `OrderBar` dans `SiteHeader`) | `socket.io-client` importé d'avance : la barre étant sur toutes les pages, son morceau (≈ 13 Kio compressés) passait dans `/layout`, visiteurs compris             | SPEC-042-02 point 1 (un visiteur ne coûte rien), FEAT-042-Q10 (données mobiles), SPEC-038-01 (layout allégé) | Charger socket.io à la demande                                          | **Corrigé** : `import('socket.io-client')` à l'ouverture d'un canal, câblage sorti du hook (`follow`) ; `lib/realtime.spec.tsx` (pas d'import d'avance, rien sans canal, rien si quitté avant chargement) ; vérifié dans la construction (ci-dessus) |
| 2   | majeur (préexistant) | `apps/web/src/components/LiveMap.tsx:86`                            | `bindTooltip(tracking.restaurant.name)` : Leaflet écrit une bulle texte en HTML ; le nom est saisi par le restaurateur — XSS stockée sur la page où vit la session | Sécurité (docs/20 §52) ; fichier touché par cette feature                                                    | Passer un élément au texte                                              | **Corrigé** : les deux bulles reçoivent un `<span>` rempli par `textContent` ; test `LiveMap.spec.tsx` avec `<img onerror>` dans le nom                                                                                                              |
| 3   | mineur               | `apps/web/src/components/OrderHelp.tsx:26,38`                       | Boutons de l'aide à 44 px (taille `md`)                                                                                                                            | SPEC-042-01 « UI » : 48 px au moins                                                                          | Taille `lg`                                                             | **Corrigé** : `size="lg"` ; mesuré 48 px aux 7 tailles sur le banc                                                                                                                                                                                   |
| 4   | mineur               | `apps/web/src/components/site/OrderBar.tsx:46,53`                   | L'exception « quitter un suivi relit » (SC12) décidée dans le composant                                                                                            | Brief (décision pure dans `lib/order-bar.ts`), politique d'architecture §6                                   | Toute la règle R2 dans `lib`                                            | **Corrigé** : `rereadOnNavigation({ previousPath, pathname, lastReadAt, now })` ; tests unitaires SC04, SC11, SC12                                                                                                                                   |
| 5   | mineur               | `OrderBar.tsx` et `lib/realtime.ts`                                 | Lectures inutiles : sur une page de suivi (arrivée, retour sur l'onglet) ; double lecture au chargement (lecture puis connexion du direct)                         | FEAT-042-Q10, SPEC-042-02 R2                                                                                 | Ne pas lire sur un suivi ; ignorer la connexion juste après une lecture | **Corrigé** : rien n'est lu sur un suivi ; le hook dit « connect » ou « event », la barre ignore une connexion moins de 2 s après une lecture (un événement relit toujours) ; SPEC-042-02 v3 ; tests                                                 |
| 6   | mineur               | `OrderBar.spec.tsx` (SC11)                                          | Le test ne montrait pas « le premier changement relit, le second non »                                                                                             | Le test doit vérifier le résultat du scénario                                                                | Refaire le test                                                         | **Corrigé** : lecture au départ, changement à 20 s (relit), à 30 s (non), à 50 s (relit)                                                                                                                                                             |
| 7   | mineur               | `apps/web/src/lib/icon-svg.ts:16`                                   | Trait de 2 au lieu de 1,75 (le kit) ; le test figeait la valeur du code                                                                                            | SPEC-042-01 point 5 (les icônes du kit)                                                                      | 1,75 ; comparer au rendu de `Icon`                                      | **Corrigé** : 1,75 ; le test compare attributs et formes au rendu de `Icon` du kit                                                                                                                                                                   |
| 8   | mineur               | `SiteHeader.tsx` / `OrderBar.tsx`                                   | Sur téléphone, la barre est en bas de l'écran mais dans `<header>` : au clavier, elle vient après la barre du haut                                                 | WCAG 2.4.3                                                                                                   | La rendre près des onglets, ou décider                                  | **Accepté** (FEAT-042-Q22) : un lien de statut global juste après la barre du haut garde un ordre qui a du sens ; à revoir après un essai au lecteur d'écran                                                                                         |
| 9   | note                 | `apps/web/src/lib/connectivity.ts:49-61`                            | Une vérification qui pend bloque les suivantes                                                                                                                     | SPEC-042-03 R4, SC05                                                                                         | Limite de temps                                                         | **Corrigé** : sans réponse après 10 s, coupure ; la suivante 15 s plus tard (SPEC-042-03 v2) ; test                                                                                                                                                  |
| 10  | note                 | `OrderBar.tsx:32-41`                                                | Une réponse plus ancienne arrivée en dernier l'emportait                                                                                                           | SPEC-042-02 R3                                                                                               | Compteur de lectures                                                    | **Corrigé** : seule la dernière lecture s'affiche ; test                                                                                                                                                                                             |
| 11  | note                 | `OrderBar.spec.tsx`, `lib/account.spec.ts`, `page.spec.tsx`         | Trois preuves manquantes : déconnexion (R4), rendu de la fin d'inscription (SC03), code de livraison absent du message                                             | SPEC-042-02 R4 ; SPEC-042-04 stratégie ; FEAT-042-Q09                                                        | Ajouter les trois                                                       | **Corrigé** : test « djafat:auth-changed » ; `SignupDone.spec.tsx` ; la page vérifie que le lien WhatsApp ne contient pas « 4821 »                                                                                                                   |
| 12  | note                 | `lib/support-contact.ts`, `OrderHelp.tsx`                           | (a) texte du message ≠ spec (apostrophe, point) ; (b) « Appeler » sans contrôle du numéro ; (c) nouvel onglet non annoncé                                          | SPEC-042-01 R2                                                                                               | Aligner ; contrôler ; annoncer                                          | **Corrigé** : (a) spec et Q09 alignées sur le texte ; (b) `callHref` exige 8 à 15 chiffres (la page Contact aussi) ; (c) « Écrire à DJAFAT sur WhatsApp (nouvel onglet) » — SPEC-042-01 v2                                                           |
| 13  | note                 | specs, `package.json`, `docs_2/*`                                   | Specs encore « clarified » ; 0.49.0, journal et cases de la refonte à faire ; `docs_2` dans l'arbre                                                                | `brief.md` « Critères de fin », CLAUDE.md                                                                    | À l'étape PR ; `docs_2` dans son propre commit                          | **À l'étape PR** (`pr.md`)                                                                                                                                                                                                                           |
| 14  | note                 | `OrderBar.module.css:64-76`                                         | Sur ordinateur, la bande pousse la page une fois (client avec commande en cours) ; `measure.mjs` mesure en visiteur                                                | Voulu par SPEC-042-02 « UI »                                                                                 | Rien                                                                    | Rien à faire (noté dans `progress.md`)                                                                                                                                                                                                               |

Preuves par la revue :

- **SPEC-042-01-SC08** (la carte chargée à part) : `LiveMap.tsx` n'importe Leaflet que par `import('leaflet')` (plus les
  types et la feuille de style) — confirmé.
- **SPEC-042-04-SC06** (le parcours reste vert) : `e2e` ✅ dans le rapport ci-dessus (12 tests, dont les 3 nouveaux et
  le parcours de commande avec la barre à l'écran).

Axes couverts : exactitude fonctionnelle vs specs · régressions · sens des dépendances · placement des responsabilités ·
sécurité et autorisations · adéquation des tests (testent la SPEC, pas l'implémentation) · abstractions superflues ·
critères visuels et accessibilité. Rien à signaler sur : le sens des dépendances (`lib` n'importe ni `app` ni
`components` ; `connectivity.ts` reçoit sa vérification, pas de cycle) ; les autres clients (aucun changement dans
`packages/sdk`, `core`, `types`, `apps/api`, `worker`, `mobile`, `courier` ; textes partagés avec Expo inchangés) ; les
autorisations (`/orders/mine` limité au jeton, `order:{id}` à son client) ; la vie privée (le message WhatsApp ne porte
que le code de la commande, `rel="noopener noreferrer"`).

## 3. Verdict

**Prêt pour la PR** : aucun constat bloquant ; les deux majeurs et cinq des six mineurs corrigés, le sixième (n° 8)
accepté et consigné (FEAT-042-Q22) ; les outils relancés après les corrections (rapport ci-dessus, `verify:fast` tout
vert à 19:46 UTC).

Limites connues : le décalage unique de la bande sur ordinateur (n° 14, voulu) n'est pas mesuré par Lighthouse ;
l'ordre au clavier sur téléphone (n° 8) reste à confirmer avec un vrai lecteur d'écran ; l'essai sur un vrai téléphone
reste à faire par l'utilisateur.
