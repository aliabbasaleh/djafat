# FEAT-026 — Revue qualité

<!--
Produit par /feature-review (sous-agent spec-reviewer, contexte neuf).
Deux parties séparées : ce que les OUTILS ont mesuré (déterministe) et ce que
la REVUE juge (avis argumenté). Ne jamais présenter un avis comme une mesure.
-->

Revue du 2026-12-05 sur `54e03fb` + les modifications non commitées de la branche `feat/navigation-consoles-build`.
Le sous-agent `spec-reviewer` (contexte neuf, lecture seule) a été lancé ; il s'est arrêté deux fois avant de rendre
ses constats — la limite d'usage du compte, puis un arrêt demandé par l'utilisateur — après avoir seulement établi
qu'aucun fichier backend n'est dans le diff. **La partie jugement est donc la mienne**, comme `/feature-review` le
prévoit quand le sous-agent n'est pas disponible : specs relues avant le diff, chaque constat vérifié dans le code.
Une seconde lecture indépendante reste à faire à la revue de la pull request. Constats V : vérification visuelle ;
R : revue.

## 1. Résultats déterministes

Rapport `verify` collé tel quel (`verification.md`), base de données neuve et isolée (`djafat_s067`), Redis 11,
fournisseurs simulés, `NODE_ENV` retiré :

**verify:full** sur `54e03fb` + modifications non commitées — 2026-12-05T15:19:48.389Z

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
| `test:int`         | ✅ pass         | 75s                                                                               |
| `e2e`              | ⚪ indisponible | no versioned E2E suite yet — the 19-step pilot is a manual runbook (docs/36 §6.4) |

**Verdict** : no new failure — NOT all green (0 pre-existing failure(s), 1 unavailable, 0 skipped)

Matrice `node scripts/pipeline/check-specs.mjs --matrix FEAT-026` : `check-specs: 0 error(s)` ; chaque scénario des
quatre specs est relié à un test, ou porte `[evidence: manual]` / `[evidence: review]` (mesures dans `progress.md`,
« Vérification visuelle », et ce document).

Mesures dans un vrai navigateur (Chrome sans interface, constructions de production de la branche, environnement privé ;
détail dans `progress.md`) : 20 pages × 7 tailles sans page plus large que la fenêtre ; formes du menu à chaque taille ;
clavier (focus dans les panneaux, retour au bouton, « Aller au contenu ») ; compteurs ; une commande arrivant pendant la
page Menu (le compteur monte en 1,0 et 1,9 s) ; rôles support et finance ; les onglets du livreur avec une offre et une
livraison réelles. 21 captures `assets/exec-*`.

## 2. Constats de revue

Statut : **corrigé** (vérifié après correction), **laissé** (raison donnée), **conforme** (point contrôlé, rien à changer).

| #   | Sévérité | Emplacement                                                                      | Constat                                                                                                                                     | Justification                                                       | Correction attendue                                                            | Statut                                                                                                           |
| --- | -------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| R1  | majeur   | `apps/courier/components/CourierTabBar.tsx`                                      | Après une lecture des données en échec, la barre et le repère de l'Accueil gardaient l'offre ou la livraison de la lecture précédente.      | SPEC-026-04 « Erreurs et cas limites » : en erreur, pas de barre    | Barre et repère seulement quand les données sont lues (`state === 'ready'`)    | **corrigé** ; `liveBar` sans offre ni livraison rend `null` (`tabs.spec.ts`)                                     |
| R2  | mineur   | `apps/admin/src/lib/admin-nav.ts`                                                | La règle des rôles (« administrateur = `admin` ou `super_admin` ») était recopiée au lieu de venir de `auth-storage.ts`, qui sert la porte. | Une règle, un seul endroit (`docs/pipeline/architecture-policy.md`) | `adminGroups` et `accountRole` appellent `isFullAdmin` et `isFinance`          | **corrigé** ; 43 tests admin passent                                                                             |
| R3  | majeur   | `apps/restaurant/src/app/restaurant/profile/page.tsx`, `lib/restaurant-shell.ts` | Après « Fermer maintenant », le menu disait encore « Ouvert » à côté d'une page « En pause », jusqu'au changement de page.                  | SPEC-026-02 R2 (vu en construisant)                                 | La page Profil signale le changement ; le menu relit `GET /restaurants/me`     | **corrigé** (FEAT-026-Q13, SPEC-026-02 v2) ; Chrome : « Ouvert » → « En pause » → « Ouvert » aussitôt            |
| V1  | mineur   | `packages/ui/src/navigation/AppShell.module.css` (colonne étroite)               | À 1024 px, « Commandes » était coupé en « Command… ».                                                                                       | FEAT-026-VIS04 ; SPEC-026-01 R2                                     | Cases plus larges                                                              | **corrigé** ; mesuré : aucun nom coupé                                                                           |
| V2  | mineur   | idem                                                                             | Le point de l'état était retiré dans la colonne étroite.                                                                                    | FEAT-026-VIS04                                                      | Garder le point, texte de 11 px pour « Indisponible »                          | **corrigé**                                                                                                      |
| V3  | mineur   | `packages/ui/src/navigation/AppShell.tsx` (panneaux)                             | Les panneaux n'avaient pas le rôle sous le nom, et « Déconnexion » était un petit lien.                                                     | FEAT-026-VIS03 ; SPEC-026-01 R8 (cibles de 44 px)                   | Rôle sous le nom ; « Déconnexion » en ligne de 48 px                           | **corrigé** ; mesuré : rôle affiché, ligne de 48 px                                                              |
| V4  | note     | `packages/ui/src/overlay/Drawer.tsx`, `Overlay.module.css`                       | Le panneau du bas n'avait pas de poignée et sa croix était un caractère « × ».                                                              | FEAT-026-VIS03                                                      | Poignée dessinée ; icône `x` de Lucide                                         | **corrigé** (seul `AppShell` utilise `Drawer`)                                                                   |
| V5  | mineur   | `AppShell.module.css` (`.skip`)                                                  | L'ombre du lien « Aller au contenu », caché, se voyait en haut de la page.                                                                  | SPEC-026-01 R7 (visible quand il a le focus)                        | Ombre seulement avec le focus                                                  | **corrigé**                                                                                                      |
| V6  | mineur   | `AppShell.module.css` (panneaux)                                                 | Sur un téléphone de 390 × 844, le panneau « Menu » de l'admin coupait « Déconnexion ».                                                      | FEAT-026-VIS03 ; R8 (44 px suffisent)                               | Entrées de 44 px                                                               | **corrigé** ; mesuré : bas de la ligne à 823 px sur 844 ; à 360 × 740 le panneau défile (12 pages)               |
| V7  | mineur   | `apps/courier/lib/tabs.ts`                                                       | Le lieu de la barre du livreur était le nom donné à l'adresse (« Maison »), qui n'apprend rien au livreur.                                  | SPEC-026-04 R6 ; FEAT-026-VIS06                                     | L'adresse de livraison d'abord (le quartier en tête), le nom ensuite           | **corrigé** (FEAT-026-Q14) ; Chrome : « Chez Fatimé → Moursal, Près du marché »                                  |
| V8  | note     | constructions locales                                                            | `next build` réutilisait `.next/cache` et livrait l'ancien kit (erreur React 130) ; `expo export` gardait l'ancienne adresse de l'API.      | outillage, pas du code                                              | Supprimer `.next` avant une construction de vérification ; `--clear` pour Expo | **laissé** : la CI et le serveur construisent à neuf ; noté dans `progress.md` et `pr.md`                        |
| R4  | note     | `AppShell.tsx` (`<aside>`)                                                       | Le menu latéral est dans un `<aside>` (région complémentaire).                                                                              | régions ARIA                                                        | —                                                                              | **laissé** : la navigation dedans est nommée « Navigation principale »                                           |
| R5  | note     | `apps/courier/lib/tabs-routes.spec.ts` (SC03)                                    | Le test de SC03 lit le texte source de Gains au lieu d'un rendu.                                                                            | les tests vérifient la spec                                         | —                                                                              | **laissé** : pas de rendu React Native dans les tests du livreur ; preuve réelle dans Chrome (`progress.md`)     |
| R6  | note     | `apps/admin/src/lib/admin-nav.ts` (`readAdminCounts`)                            | Le nombre des demandes lit toute la file des restaurants pour en garder deux nombres.                                                       | sobriété                                                            | Une route de comptage                                                          | **laissé** : interfaces seulement ; sur la liste du backend (propriétaire du dépôt)                              |
| R7  | note     | `apps/restaurant/src/app/restaurant/layout.tsx`                                  | La page des commandes et le menu ont chacun leur abonnement temps réel.                                                                     | FEAT-026-Q03                                                        | Les réunir                                                                     | **laissé** : en phase 4, qui refait cette page                                                                   |
| R8  | note     | `AppShell.tsx` (nom court)                                                       | Une entrée dont le nom court diffère de son nom n'aurait pas son texte visible dans son nom accessible (WCAG 2.5.3).                        | accessibilité                                                       | —                                                                              | **laissé** : aucune console n'en a dans la colonne étroite (noms du restaurant courts, admin sans colonne)       |
| R9  | note     | diff                                                                             | Aucun fichier de `apps/api`, `apps/worker`, `packages/core`, `packages/sdk` ni migration.                                                   | FEAT-026-AC12, SPEC-026-02-SC06                                     | —                                                                              | **conforme** (constaté aussi par le sous-agent)                                                                  |
| R10 | note     | `apps/{admin,restaurant}/src/lib/brand-invariants.spec.ts`                       | Deux tests FEAT-025 lisaient `logoHref` ; ils lisent `homeHref`.                                                                            | SPEC-025-02-SC02                                                    | —                                                                              | **conforme** : même lien ; son nom « DJAFAT … — accueil » est aussi vérifié par `AppShell.spec.tsx` (SC01, SC06) |
| R11 | note     | `apps/courier/lib/courier-live.tsx`                                              | Le chargement déplacé de l'accueil n'a plus d'exception de lint : il dépend de `signOut`, qui garde son identité.                           | FU-REACT-01                                                         | —                                                                              | **conforme**                                                                                                     |

Axes couverts : exactitude fonctionnelle vs specs · régressions (porte et redirection de l'admin, porte du restaurant,
redirection vers l'inscription du livreur, position envoyée en ligne, abonnements temps réel, retour de la livraison
par `dismissTo`) · sens des dépendances (`check:arch`) · placement des responsabilités · sécurité et autorisations
(lectures des compteurs limitées aux pages visibles ; l'API décide toujours) · adéquation des tests · abstractions
superflues · critères visuels et accessibilité.

## 3. Verdict

**Prêt pour PR.** Aucun constat bloquant ; les trois majeurs et les mineurs sont corrigés et vérifiés, les notes sont
laissées avec leur raison. Limites connues : l'application livreur n'a été essayée que dans sa construction web (pas
sur un vrai téléphone, annonce VoiceOver non écoutée) ; la lecture indépendante du sous-agent n'a pas abouti, la revue
de la pull request en tient lieu.
