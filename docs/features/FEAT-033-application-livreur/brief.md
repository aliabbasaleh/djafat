---
feature: FEAT-033
# prettier-ignore
specs: [SPEC-033-01@1, SPEC-033-02@1, SPEC-033-03@1, SPEC-033-04@1, SPEC-033-05@1, SPEC-033-06@1, SPEC-033-07@1]
---

# FEAT-033 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-033-01.md` à `SPEC-033-07.md` (v1) — Décisions : `clarifications.md`
  (Q01 à Q12 tranchées par l’utilisateur le 2026-12-12, Q13 à Q28 hypothèses techniques)
- Specs plus anciennes touchées : SPEC-026-04 v3 (plus de barre ni de repère pour une offre ; le total du jour),
  SPEC-022-06 v5 (les marques du dossier dessinées)
- Références visuelles : FEAT-033-VIS01 à VIS08 (actuel) ; pas de maquette (« Build directly », FEAT-033-Q12)
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md` ; interfaces
  seulement (aucun fichier de `apps/api`, `apps/worker`, `packages/core`) ; l'argent en unités mineures (`BigInt`)

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                                       | Rôle actuel                                                 | Changement prévu                                                                                                                                                         | Couche       |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `packages/tokens/src/icons.ts`                                                                                                | icônes Lucide 1.73.0 copiées (`ICON_NODES`, `LUCIDE_NAMES`) | + `motorbike`, `car`, `footprints`, `play`, `minus`, `phone`, `door-open`                                                                                                | presentation |
| `apps/courier/package.json`, `app.config.ts`                                                                                  | dépendances, permissions Android                            | + `expo-audio` ~0.4.9 ; + `VIBRATE`                                                                                                                                      | composition  |
| `apps/courier/assets/chime.wav` (nouveau), `lib/assets.d.ts`                                                                  | — ; `*.png`, `*.jpg`                                        | le tintement de deux notes (880 puis 1 175 Hz) ; + `*.wav`                                                                                                               | presentation |
| `apps/courier/lib/ring.ts` (nouveau)                                                                                          | —                                                           | quand sonner : à l'arrivée, puis toutes les 4 s, une autre offre tout de suite, rien sinon (copie de `apps/restaurant/src/lib/ring.ts`, une offre au lieu des commandes) | client-logic |
| `apps/courier/lib/offer-alert.ts`, `offer-alert.web.ts` (nouveaux)                                                            | —                                                           | jouer le tintement et vibrer : `expo-audio` + `Vibration` ; Web Audio (comme `apps/restaurant/src/lib/sound.ts`) + `Vibration`                                           | adapter      |
| `apps/courier/lib/geo.ts` (nouveau)                                                                                           | —                                                           | distance en ligne droite, « ≈ 450 m », « ≈ 2,4 km »                                                                                                                      | client-logic |
| `apps/courier/lib/offer.ts` (nouveau)                                                                                         | —                                                           | ce que montre l'offre : temps, part de l'anneau, rouge sous 10 s, expirée, lieux, distances                                                                              | client-logic |
| `apps/courier/lib/home.ts` (nouveau)                                                                                          | —                                                           | l'interrupteur (allumé, inactif, phrase), l'attente, les tuiles, la livraison en cours                                                                                   | client-logic |
| `apps/courier/lib/steps.ts` (nouveau)                                                                                         | —                                                           | l'étape depuis le statut et l'arrivée gardée par le téléphone ; l'arrêt en cours, l'action                                                                               | client-logic |
| `apps/courier/lib/map.ts` (nouveau)                                                                                           | —                                                           | projection Web Mercator, échelle qui montre tous les points, tuiles visibles, place des points                                                                           | client-logic |
| `apps/courier/lib/problems.ts` (nouveau)                                                                                      | —                                                           | les quatre raisons, les messages, la raison envoyée                                                                                                                      | client-logic |
| `apps/courier/lib/earnings.ts` (nouveau)                                                                                      | —                                                           | tuiles, lignes du solde expliquées, retrait possible ou en cours                                                                                                         | client-logic |
| `apps/courier/lib/tabs.ts`                                                                                                    | onglets, barre (offre ou livraison), `tripsByDay`           | barre de la livraison seulement (SPEC-026-04 v3) ; chaque jour avec son total `BigInt`, le jour coupé d'une liste de 50                                                  | client-logic |
| `apps/courier/lib/application.ts`                                                                                             | libellés, `VEHICLE_MARKS` (émojis), `itemState` (✅ ⬜)     | icônes des véhicules et des états ; la phrase « en vérification » sans ⏳ (SPEC-022-06 v5)                                                                               | client-logic |
| `apps/courier/lib/location.ts`                                                                                                | envoi de la position, en ligne                              | + la dernière position lue par l'écran (`useLastPosition`)                                                                                                               | adapter      |
| `apps/courier/lib/courier-live.tsx`                                                                                           | profil, offre, livraison, horloge, lus dans les onglets     | + gains du jour, position ; monte dans `app/(app)/_layout.tsx` (FEAT-033-Q25)                                                                                            | client-logic |
| `apps/courier/app/(app)/_layout.tsx`                                                                                          | la porte de la session                                      | + les données partagées, l'offre par-dessus tout, la sonnerie                                                                                                            | composition  |
| `apps/courier/app/(app)/(tabs)/_layout.tsx`                                                                                   | onglets + données                                           | onglets ; relit au retour (SPEC-026-04 R8)                                                                                                                               | composition  |
| `apps/courier/app/(app)/(tabs)/home.tsx`                                                                                      | salut, bouton, carte de l'offre                             | l'interrupteur, l'attente, les tuiles, la livraison en cours d'abord                                                                                                     | presentation |
| `apps/courier/components/OfferScreen.tsx` (nouveau)                                                                           | —                                                           | l'offre en plein écran, l'anneau, Accepter, Refuser                                                                                                                      | presentation |
| `apps/courier/app/(app)/delivery.tsx`                                                                                         | deux états, code en champ, échec en texte libre             | quatre étapes, carte, appels, code en cases, signalement                                                                                                                 | presentation |
| `apps/courier/components/DeliveryMap.tsx`, `StepBar.tsx`, `ProblemSheet.tsx` (nouveaux)                                       | —                                                           | la carte dessinée, la barre d'étapes, la fenêtre du signalement                                                                                                          | presentation |
| `apps/courier/components/CodeBoxes.tsx`                                                                                       | six cases (connexion)                                       | `length` (6 par défaut, 4 pour la livraison)                                                                                                                             | presentation |
| `apps/courier/components/CourierTabBar.tsx`                                                                                   | onglets, barre d'une course, repère                         | sans barre ni repère d'offre                                                                                                                                             | presentation |
| `apps/courier/app/(app)/(tabs)/earnings.tsx`, `trips.tsx`, `profile.tsx`                                                      | Gains, Courses, Profil                                      | tuiles, solde expliqué ; total du jour ; carte d'identité                                                                                                                | presentation |
| `apps/courier/app/(app)/onboarding.tsx`, `papers.tsx`, `components/MobileMoneyCard.tsx`, `WhatsappLogin.tsx`, `BigButton.tsx` | émojis servant d'icônes                                     | icônes dessinées (`components/Icon.tsx`)                                                                                                                                 | presentation |

Réutilisés : `@djafat/sdk` (`api.courier.*`, types `DeliveryOffer`, `Delivery`, `CourierEarnings`, `CourierPayout`),
`lib/format.ts` (`formatMoney`, `secondsRemaining`, `formatCountdown`), `lib/idempotency.ts` (`newIdempotencyKey`),
`components/Icon.tsx`, `Screen`, `BigButton`, `Badge`, les jetons `@djafat/tokens`. Aucune nouvelle route, aucune
nouvelle arête entre modules ; `@djafat/core` n'est pas modifié.

## Stratégie de test dérivée des specs

| Scénario                     | Niveau         | Fichier de test                          | Oracle (ce que la spec exige)                                                                                                                                                        |
| ---------------------------- | -------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SPEC-033-01-SC01 à SC04      | logique client | `apps/courier/lib/home.spec.ts`          | « Hors ligne » et la phrase ; « En attente de commandes », « 3 », « 3 000 FCFA » ; la livraison d'abord, interrupteur inactif et sa phrase ; « Compte suspendu : contactez DJAFAT. » |
| SPEC-033-01-SC05             | Chrome         | —                                        | « En ligne » après le toucher                                                                                                                                                        |
| SPEC-033-02-SC01, SC03, SC04 | logique client | `apps/courier/lib/offer.spec.ts`         | « 0:26 », l'anneau à 26/30, les lieux, le gain ; rouge et « Plus que 8 secondes » ; « Offre expirée » ; « Nouveau client — appelez-le avant de partir »                              |
| SPEC-033-02-SC02             | logique client | `apps/courier/lib/offer.spec.ts`         | « Jusqu'au restaurant ≈ 450 m », « Restaurant → client ≈ 2,4 km » ; une ligne absente sans position                                                                                  |
| SPEC-033-02-SC05             | Chrome         | —                                        | l'offre couvre Gains ; « Accepter » ouvre la livraison                                                                                                                               |
| SPEC-033-03-SC01 à SC03      | logique client | `apps/courier/lib/ring.spec.ts`          | à 0, 4, 8 s, rien entre ; plus rien après la réponse ; une autre offre sonne tout de suite                                                                                           |
| SPEC-033-03-SC04             | téléphone      | —                                        | à essayer sur un téléphone Android (aucun ici)                                                                                                                                       |
| SPEC-033-04-SC01, SC02, SC04 | logique client | `apps/courier/lib/steps.spec.ts`         | « Étape 1 sur 4 » à « Étape 4 sur 4 » et leurs actions ; l'arrêt en cours et ses boutons ; confirmer actif au 4e chiffre                                                             |
| SPEC-033-04-SC03             | logique client | `apps/courier/lib/map.spec.ts`           | les trois points dans le cadre ; l'arrêt en cours en avant ; pas de carte sans coordonnées                                                                                           |
| SPEC-033-04-SC05             | Chrome         | —                                        | tuiles, points, « © OpenStreetMap », « Rapprocher »                                                                                                                                 |
| SPEC-033-05-SC01, SC02, SC04 | logique client | `apps/courier/lib/problems.spec.ts`      | « Choisissez une raison. », « Précisez la raison. », « 500 caractères au plus. » ; « Client injoignable », « Pneu crevé » ; avant la récupération, la phrase et pas d'échec          |
| SPEC-033-05-SC03             | Chrome         | —                                        | « Annuler » n'envoie rien ; « Déclarer l'échec » ramène à l'Accueil                                                                                                                  |
| SPEC-033-06-SC01 à SC03      | logique client | `apps/courier/lib/earnings.spec.ts`      | les tuiles et « Aucune course » ; les trois lignes, « Remettez d'abord vos espèces à DJAFAT. », pas de retrait ; « Retrait de 4 000 FCFA en préparation »                            |
| SPEC-033-06-SC04, SC05       | logique client | `apps/courier/lib/tabs.spec.ts`          | « 3 courses · 3 500 FCFA », « 1 course · 800 FCFA » ; « 2 courses affichées », « Seules les 50 dernières courses s'affichent. »                                                      |
| SPEC-033-07-SC01             | logique client | `apps/courier/lib/courier-emoji.spec.ts` | aucun pictogramme sauf « 👋 » ; `WHATSAPP_ICON` non lu                                                                                                                               |
| SPEC-033-07-SC02             | logique client | `apps/courier/lib/application.spec.ts`   | l'icône de la moto ; « Fait » et la coche, « À faire » et le cercle                                                                                                                  |
| SPEC-033-07-SC03, SC04       | Chrome         | —                                        | 320, 360, 390, 768 px sans débordement ; clavier et noms                                                                                                                             |
| SPEC-033-07-SC05             | revue          | —                                        | aucun fichier de `apps/api`, `apps/worker`, `packages/core`                                                                                                                          |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/courier test:unit
pnpm --filter @djafat/tokens test:unit
pnpm check:specs
pnpm check:audit
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-033-application-livreur/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
