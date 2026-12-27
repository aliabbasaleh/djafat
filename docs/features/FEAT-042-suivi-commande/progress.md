# FEAT-042 — Avancement

| Étape                   | Statut       | Date       | Notes                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Intake                  | fait         | 2026-12-19 | `feature.md` transcrit des réponses et confirmé (« Yes, build directly ») ; 7 captures « actuel » prises et lues (banc `pnpm test:e2e --serve`, `main` 0.48.1, base neuve) ; `check:specs` sans erreur hors specs.                                                                                                           |
| Specs                   | fait         | 2026-12-19 | SPEC-042-01 à 04, `clarified`, v1 ; chaque critère couvert.                                                                                                                                                                                                                                                                  |
| Grill-me                | fait         | 2026-12-19 | Q01 à Q08 tranchées par l’utilisateur ; Q09 à Q20 hypothèses (aucune bloquante) ; Q17 vérifiée (`workers: 1`).                                                                                                                                                                                                               |
| Brief                   | fait         | 2026-12-19 | Versions épinglées `@1` (écrit après le grill-me, sur les versions clarifiées), puis SPEC-042-02 `@2` (SC12, Q21).                                                                                                                                                                                                           |
| Tests dérivés des specs | fait         | 2026-12-19 | Écrits avant le code et vus en échec pour la bonne raison (modules absents, client sans `fetchImpl`, émoji présents), sauf ceux de `OrderBar` et `OfflineBanner`, écrits dans le même pas que leur code ; SC12 vérifié en retirant la règle (1 échec, rétablie). Navigateur : `scripts/e2e/browser/order-tracking.spec.mjs`. |
| Implémentation          | fait         | 2026-12-19 | `verify:fast` : tout passe (format, specs, hygiène, archi ; lint, typecheck, test:unit 13/13). Parcours du navigateur complet, base neuve, nouvelle construction : 12/12 (1er essai : 1 échec de mise en place du nouveau fichier, l'offre lue au mauvais champ, corrigée).                                                  |
| Captures (7 tailles)    | fait         | 2026-12-19 | 18 captures `assets/exec-*.png` lues (voir « Captures ») ; site construit avec le numéro des commandes pour voir l'aide.                                                                                                                                                                                                     |
| Revue qualité           | fait         | 2026-12-19 | `review.md` : 14 constats (2 majeurs, 6 mineurs, 6 notes), corrigés sauf n° 8 (accepté, FEAT-042-Q22), n° 13 (étape PR) et n° 14 (rien à changer) ; `verify --full` relancé après les corrections, tout passe (19:51 UTC).                                                                                                   |
| PR                      | fait (local) | 2026-12-19 | `pr.md` écrit ; version 0.49.0 ; `verify:fast` 19:56 UTC tout passe. Rien n'est commité ni envoyé : attend l'accord de l'utilisateur.                                                                                                                                                                                        |

## Décisions

- Sept réponses de l'utilisateur (FEAT-042-Q01 à Q07, toutes « Recommended » sauf « We do the banner only »), puis le
  document confirmé avec cinq choix de l'agent (FEAT-042-Q08) : voir l'en-tête de `feature.md`.
- Branche `feat/suivi-commande` depuis `a54395c` (`main`, 0.48.1) ; rien n'est envoyé sans l'accord de l'utilisateur.
- Étape 6 : quitter une page de suivi relit toujours la liste de la barre (FEAT-042-Q21, SPEC-042-02 v2, SC12) — sinon
  la barre manquait quelques secondes juste après « Commander ».
- Étape 6 : les icônes de la carte passent à l'orange foncé (`--djafat-color-text-brand`) : la règle de FEAT-025
  (SPEC-025-01-SC06, jamais l'orange vif en `color`) les a signalées.
- Étape 6 : la règle sans émoji compte aussi « ✓ » et « ✔ » (hors de `\p{Extended_Pictographic}`, nommés par
  SPEC-042-04 point 1) ; profil, téléphone et adresses passent à `circle-check`.
- Étape 6 : `lib/api.ts` passe au SDK une fonction qui appelle `globalThis.fetch(...)` à chaque demande (un `fetch` sans
  son objet est refusé par les navigateurs, « Illegal invocation » ; le test `lib/api.spec.ts` le vérifie).
- Aucune PR ouverte du propriétaire ne touche `apps/web`, `packages/ui` ni `packages/tokens` (#53, #58, #61, #65, #67
  inchangées depuis le 14 déc., vérifiées le 19 déc.).

## Intake

- Le suivi existe (`apps/web/src/app/commandes/[id]/page.tsx`) : l'étape et la ligne des 5 étapes
  (`components/OrderTracker.tsx`, 13 émoji), le code (`DeliveryCode`, déjà sous l'étape), le choix du paiement, le
  paiement à la porte, la carte (Leaflet chargé à part, `import('leaflet')`), l'annulation. Aucune aide.
- Pas de barre « Commande en cours » : la commande en cours n'apparaît que dans « Mes commandes » (VIS05).
- Le direct : `useRoomRealtime` (`lib/realtime.ts`) rejoint `order:{id}` et ne fait que relire. Aucun événement n'est
  envoyé dans `customer:{id}` (`apps/api/src/modules/realtime/domain-event-router.ts`) : la barre lit
  `GET /orders/mine` et suit la commande montrée par `order:{id}`.
- Une coupure : le SDK lève `ApiClientError` `status: 0`, `code: 'NETWORK'` (`packages/sdk/src/http.ts`) ; il accepte un
  `fetchImpl`, et `api.health()` existe : de quoi savoir quand une demande échoue faute de réseau et quand la connexion
  revient, sans changer le SDK.
- Les émoji que la règle de FEAT-041 (`lib/site-emoji.spec.ts`, `\p{Extended_Pictographic}`) trouverait sur tout
  `apps/web/src` : `OrderTracker`, `LiveMap` (dont « © » de la carte, du texte, à laisser), `DoorPayment`,
  `VoiceNoteRecorder` (dont deux « ▶ »), `adresses`, `not-found`, `WorkSection` (dans une expression qui l'enlève). Le
  site montre aussi ceux du SDK dans l'étape WhatsApp (`WHATSAPP_ICON`, ⏳ ✅ ⚠️ 🟢). Le « 👋 » du kit (`Greeting`) est
  sur l'accueil, refait dans la feature suivante.

## Captures (étape 7)

Banc `run.mjs --serve`, base neuve ; le site construit avec `NEXT_PUBLIC_DJAFAT_ORDER_NUMBER` (le numéro des commandes de
`docs/39`, Appeler retombe dessus) : sans numéro, le banc montre bien SPEC-042-01-SC06 (pas d'aide), vu au premier
tour. Les boutons ne montrent pas le numéro.
`measure.mjs` (Lighthouse, 3G lente) sur le même banc : accessibilité 100 sur les 10 pages, CLS 0,076 au plus (accueil),
comme FEAT-041 ; aucune commande en cours pendant la mesure (livrée par le script de captures) : le décalage unique de
la bande sur ordinateur, voulu par SPEC-042-02 (« la page descend une fois »), n'y est pas mesuré. Captures pleine page : les onglets, fixés en bas de l'écran, y paraissent
au milieu.

| Capture                                                               | Ce qu'elle montre                                                                                                     | Résultat                                                                                                                     |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `exec-suivi-acceptee-{390,1366}.png`                                  | SPEC-042-01 : l'étape en titre avec la toque, l'aide sous l'étape                                                     | conforme (VIS01, VIS02) ; pas de barre sur la page de suivi                                                                  |
| `exec-suivi-en-route-{320,360,390,768,1024,1366,1920}.png`            | SPEC-042-01-SC04, SPEC-042-04-SC05 : l'étape, le code, la carte aux icônes dessinées, l'aide                          | conforme (VIS03, VIS04) ; à 320 px le code tient, les deux boutons d'aide passent l'un sous l'autre                          |
| `exec-restaurant-barre-{390,1366}.png`                                | SPEC-042-02-SC10 : « Voir le panier » au-dessus de la barre, la barre au-dessus des onglets ; la bande sous la rangée | conforme (les photos manquent dans la base du banc, hors sujet)                                                              |
| `exec-commandes-390.png`                                              | SPEC-042-02-SC04 : la barre sur « Mes commandes »                                                                     | conforme (VIS05)                                                                                                             |
| `exec-hors-connexion-{390,1366}.png`, `exec-de-retour-{390,1366}.png` | SPEC-042-03-SC08 : le bandeau sous la rangée, la page dessous ; « De nouveau en ligne » en vert                       | conforme                                                                                                                     |
| `exec-introuvable-390.png`                                            | SPEC-042-04 : les couverts dessinés                                                                                   | conforme (VIS06)                                                                                                             |
| `exec-adresses-390.png`                                               | SPEC-042-04 : la liste                                                                                                | conforme (VIS07) ; l'adresse du banc n'a ni indication ni note vocale : leurs icônes sont vérifiées par `site-emoji.spec.ts` |
