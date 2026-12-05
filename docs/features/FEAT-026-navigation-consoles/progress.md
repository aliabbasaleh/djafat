# FEAT-026 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                          |
| ----------------------- | ------ | ---------- | -------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-04 | code actuel mesuré (0.31.0) ; maquettes posées sur les vrais écrans ; feature confirmée le 2026-12-05          |
| Specs                   | fait   | 2026-12-05 | SPEC-026-01 (structure commune), -02 (restaurant), -03 (admin), -04 (livreur) ; 02 et 04 en v2                 |
| Grill-me                | fait   | 2026-12-05 | aucune question bloquante ; hypothèses FEAT-026-Q01 à Q16 (Q13 à Q16 vues en construisant)                     |
| Brief                   | fait   | 2026-12-05 | specs épinglées : 01@1, 02@2, 03@1, 04@2                                                                       |
| Tests dérivés des specs | fait   | 2026-12-05 | 43 nouveaux tests citant les scénarios (kit 16, restaurant 5, admin 10, livreur 12) ; 2 tests FEAT-025 adaptés |
| Implémentation          | fait   | 2026-12-05 | `AppShell` du kit ; consoles restaurant et admin ; onglets du livreur ; interfaces seulement                   |
| Vérification visuelle   | fait   | 2026-12-05 | constructions de production, environnement privé ; 21 captures `assets/exec-*` ; écarts corrigés               |
| Revue qualité           | fait   | 2026-12-05 | `review.md` : 3 majeurs et 7 mineurs corrigés, notes laissées avec leur raison ; aucun bloquant                |
| PR                      | prête  | 2026-12-05 | `pr.md` ; `verify --full` sans nouvel échec (`verification.md`) ; à publier quand l'utilisateur le demande     |

## Intake (2026-12-04)

Branche `feat/navigation-consoles-build`, partie de `main` à `54e03fb` (0.31.1). Code actuel :

- AC01-AC03 : en-tête du kit (`packages/ui/src/navigation/Header.tsx`), liens cachés sous 905 px
  (`Navigation.module.css:107`) ; consoles `apps/restaurant/src/app/restaurant/layout.tsx:12-22`,
  `apps/admin/src/app/admin/layout.tsx:18-33`. Mesuré le 2026-12-04 sur 0.31.0 (constructions de production,
  environnement privé) : un seul lien visible de 320 à 768 px ; 9 (restaurant) et 13 (admin) dès 1024 px ; pages admin
  de 1334 px dans 1024 et 1427 px dans 1366.
- AC04 : filtre par rôle et `isAllowedPath` (`admin/layout.tsx:59-65`, `lib/admin-nav.ts`).
- AC05 : aucun compteur aujourd'hui ; données existantes : `GET /orders?status=placed` (`total`),
  `GET /admin/applications` (`counts`), `GET /admin/refunds`, `GET /admin/payouts?status=requested`.
- AC06, AC07 : application livreur empilée (`apps/courier/app/(app)/_layout.tsx`, `Stack`) ; accueil avec
  « Déconnexion » et deux liens ; courses dans « Mes gains » (`earnings.tsx:164`).
- Images : VIS01 et VIS02 (actuel) et VIS03 à VIS06 (attendu) ouvertes et inspectées ; les maquettes sont des
  captures des vrais écrans de 0.31.0 avec la navigation dessinée par-dessus (scripts de l'environnement privé).

## Implémentation (2026-12-05)

- **Kit** (`packages/ui`) : `AppShell` (barre du haut, onglets et « Plus », bouton « Menu », colonne étroite, menu
  latéral, panneaux), logique pure `shell-nav.ts` ; `Drawer` gagne le côté `bottom` (poignée dessinée, croix Lucide,
  bouton de 44 px au toucher) ; les dessins Lucide passent dans `@djafat/tokens/icons`, partagés avec le livreur.
- **Restaurant** : `restaurant-nav.ts` (entrées, état, nombre de commandes nouvelles), `restaurant-shell.ts` (signal
  « relire le nom et l'état », appelé par la page Profil, FEAT-026-Q13), structure dans `restaurant/layout.tsx`.
- **Admin** : `admin-nav.ts` (groupes par métier filtrés par rôle, première page permise, compteurs lus seulement
  pour les pages visibles, libellé du compte), structure dans `admin/layout.tsx` ; `StepUpProvider` inchangé.
- **Livreur** : groupe `(tabs)` (Accueil, Courses, Gains, Profil), `CourierTabBar` (onglets et barre d'une course),
  `courier-live.tsx` (un chargement, un abonnement temps réel, position envoyée en ligne quel que soit l'onglet),
  `tabs.ts` (logique pure), `Icon` (`react-native-svg` 15.11.2), colonne de 480 px sur le web ; la livraison
  terminée revient aux onglets restés ouverts (`dismissTo`, FEAT-026-Q16).
- **Tests existants modifiés** (exigence inchangée) : les deux `brand-invariants.spec.ts` (FEAT-025, SPEC-025-02-SC02)
  lisaient la propriété `logoHref` de l'ancien en-tête ; le même lien s'appelle `homeHref` dans `AppShell`.
- **Exception de lint retirée** : le chargement déplacé de l'accueil (FU-REACT-01) dépend maintenant de `signOut`,
  qui garde son identité (`auth-context.tsx`) ; aucune exception ajoutée.
- **Aucun fichier** de `apps/api`, `apps/worker`, `packages/core`, `packages/sdk` ni de migration.

## Vérification visuelle (2026-12-05)

Constructions de production de la branche (`next build`, `expo export --platform web`), servies sur 3202, 3203 et 3204
devant l'API privée (3101, base `djafat_nav`, Redis 12, fournisseurs simulés). Captures : `assets/exec-*` (21).

| Scénario                     | Résultat observé                                                                                                                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-026-01-SC10, AC08, AC09 | 20 pages (8 restaurant, 12 admin) × 320, 360, 390, 768, 1024, 1366, 1920 : largeur du document = fenêtre partout ; fin de page visible au-dessus des onglets partout ; toute page à 2 gestes au plus             |
| SPEC-026-01 formes           | restaurant : onglets de 320 à 768, colonne de 96 px à 1024, menu de 256 px à 1366 et 1920 ; admin : bouton « Menu » de 320 à 768, menu de 256 px dès 1024                                                        |
| SPEC-026-01-SC02, SC04       | clavier : Entrée sur « Plus » met le focus dans le panneau, Tab y reste (9 essais), Échap le ferme et rend le focus à « Plus » ; « Fermer » du panneau admin le rend à « Menu »                                  |
| SPEC-026-01-SC09             | premier Tab : « Aller au contenu », visible ; Entrée : focus sur `#contenu`                                                                                                                                      |
| SPEC-026-02-SC03             | « 2 » sur « Commandes » à toutes les tailles                                                                                                                                                                     |
| SPEC-026-02-SC04             | page Menu ouverte : une commande passée par l'API fait apparaître « 1 » en 1,0 s ; une seconde fait passer de 1 à 2 en 1,9 s ; sans recharger                                                                    |
| SPEC-026-02 R2 (Q13)         | Profil : « Fermer maintenant » → le menu dit « En pause » aussitôt ; « Rouvrir le restaurant » → « Ouvert »                                                                                                      |
| SPEC-026-03-SC05, SC08       | 3 / 1 / 1, lus « Demandes, 3 demandes à vérifier »… ; 1024 et 1366 : largeur = fenêtre ; 1366 × 650 : les 12 pages sans défilement, la personne visible                                                          |
| SPEC-026-03-SC02 à SC04      | support ouvrant `/admin/applications` → `/admin/phone-order`, groupe Opérations seul ; finance → `/admin/finance`, Finance et Réglages, seul le compteur des remboursements lu                                   |
| SPEC-026-04-SC01 à SC04      | quatre onglets ; « Aujourd'hui · 3 courses », « Hier · 4 courses » ; Gains sans la liste ; Profil : nom, numéro, « Mes papiers », « Déconnexion » (livreur créé par l'équipe : pas de ligne Véhicule)            |
| SPEC-026-04-SC05, SC07       | offre sur Courses : « Nouvelle course · 0:30 » qui décompte, l'onglet Accueil lu « Accueil, une course vous attend », « Voir » ouvre l'Accueil et sa carte ; livraison : « Livraison en cours » et « Reprendre » |
| SPEC-026-04-SC08, SC09       | papiers et livraison sans onglets ; 1366 : colonne de 480 px centrée (gauche 443 px), largeur = fenêtre                                                                                                          |

Écarts avec les maquettes trouvés puis corrigés : nom « Commandes » coupé dans la colonne étroite ; point de l'état
retiré dans la colonne ; panneaux sans le rôle sous le nom ni la ligne « Déconnexion » ; poignée et croix du panneau du
bas ; ombre du lien d'évitement visible en haut de page ; panneau admin trop haut pour 390 × 844 (entrées de 44 px) ;
lieu de la barre du livreur lu dans le nom de l'adresse (« Maison ») au lieu de l'adresse (FEAT-026-Q14). Écart gardé :
le repère de l'onglet Accueil est un point, VIS06 montre « 1 » (FEAT-026-Q15).

Non vérifié ici : l'application livreur sur de vrais téléphones (iOS, Android) et l'annonce de la barre par VoiceOver
(seule la construction web est essayée) ; à faire sur un téléphone avant la mise en ligne de l'application.

Vu en passant, hors de cette feature : 404 de `GET /restaurants/me/application` et `/couriers/me/application` pour les
comptes d'essai sans inscription (attendus) ; un 403 quand le support ouvre `/admin/applications` (la page se charge
une fois avant la redirection, comme avant) ; dans les données d'essai, le répartiteur a assigné une livraison au
livreur sans acceptation, et le drapeau « espèces » bloque les offres jusqu'à un versement (logique serveur).

Piège de construction locale (outillage, pas du code) : après un changement de `packages/ui`, `next build` réutilisait
`.next/cache` et livrait l'ancien kit (erreur React 130) ; supprimer le `.next` de l'application avant de construire.
`expo export` garde l'ancienne `EXPO_PUBLIC_API_BASE_URL` sans `--clear`. La CI et le serveur construisent à neuf.

## Décisions

- Livraison en deux parties (utilisateur, 2026-12-04) ; interfaces seulement (utilisateur, 2026-12-04).
- « build it » (utilisateur, 2026-12-05).
- Hypothèses techniques : `clarifications.md` (FEAT-026-Q01 à Q16).

## Bloquants

- Aucun.

## Dernière vérification

`verify --full` le 2026-12-05 (15:19 UTC) sur `54e03fb` + modifications non commitées, base `djafat_s067` neuve,
Redis 11, fournisseurs simulés : aucun nouvel échec, « NOT all green » (E2E indisponible) — `verification.md`.

## Reste à faire

- Commit, push et pull request quand l'utilisateur le demande : avant, l'activité du propriétaire sur GitHub, `pnpm
check:audit` le jour même, gitleaks 8.24.3 sur les commits ; la synchronisation d'audit de notre commit (S-068 :
  `FE-12` corrigé sur la branche, vérifié dans Chrome).
- Essayer l'application livreur sur un vrai téléphone (iOS et Android), annonce VoiceOver comprise.
