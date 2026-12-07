# FEAT-031 — Revue qualité

Revue du 2026-12-06 sur `0a2dff4` + les modifications de la branche `feat/connexion-et-parametres`. **La partie jugement
est la mienne**, specs relues avant le diff.

## 1. Résultats déterministes

Le même passage que FEAT-029 : `verification.md` de ce dossier (rapport `verify --full`).

**verify:full** sur `0a2dff4` + modifications non commitées — 2026-12-06T21:09:53.793Z

| Vérification       | Résultat        | Détail                                                                            |
| ------------------ | --------------- | --------------------------------------------------------------------------------- |
| `format`           | ✅ pass         | 8s                                                                                |
| `specs`            | ✅ pass         | 0s                                                                                |
| `hygiene`          | ✅ pass         | 0s                                                                                |
| `arch`             | ✅ pass         | 2s                                                                                |
| `pipeline-tooling` | ✅ pass         | 2s                                                                                |
| `prisma`           | ✅ pass         | 1s                                                                                |
| `typecheck`        | ✅ pass         | 24/24 tasks ok                                                                    |
| `lint`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `test`             | ✅ pass         | 24/24 tasks ok                                                                    |
| `build`            | ✅ pass         | 16/16 tasks ok                                                                    |
| `audit`            | ✅ pass         | no advisory beyond the baseline                                                   |
| `test:int`         | ✅ pass         | 76s                                                                               |
| `e2e`              | ⚪ indisponible | no versioned E2E suite yet — the 19-step pilot is a manual runbook (docs/36 §6.4) |

**Verdict** : no new failure — NOT all green (0 pre-existing failure(s), 1 unavailable, 0 skipped)

Matrice `node scripts/pipeline/check-specs.mjs --matrix FEAT-031` : `check-specs: 0 error(s)` ; les 8 scénarios sont
reliés à un test (3), à la base privée ou à Chrome (4) ou à cette revue (1).

## 2. Constats de revue

| #   | Sévérité | Emplacement                 | Constat                                                                                                                                                                                                                          | Justification                               | Correction attendue                                      | Statut   |
| --- | -------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------- | -------- |
| R1  | note     | `apps/api/prisma/seed.ts`   | Un fichier de `apps/api` change : des données d'essai seulement, à la demande de l'utilisateur ; aucune logique du serveur.                                                                                                      | FEAT-031-Q05                                | —                                                        | conforme |
| R2  | —        | `seed.ts`, SPEC-031-01-SC03 | La mise à jour d'une base déjà remplie ne remplace qu'une image `placehold.co` ou absente ; une photo envoyée par un restaurant reste.                                                                                           | SPEC-031-01 R3                              | —                                                        | conforme |
| R3  | note     | accueil                     | La séparation « Ouverts maintenant » / « Fermés pour le moment » (0.30.0, branche du propriétaire) laisse la place à une seule grille ; les ouverts restent d'abord et un restaurant fermé garde son badge et sa photo atténuée. | Demande de l'utilisateur (quatre par ligne) | Dit au propriétaire dans le journal de `docs/ROADMAP.md` | conforme |
| R4  | note     | photos                      | Hébergées par le CDN du WordPress Photo Directory, comme les images d'essai l'étaient par `placehold.co` : si ce CDN ne répond pas, la carte garde son fond.                                                                     | FEAT-031-Q01                                | Gardé pour la démonstration                              | laissé   |
| R5  | note     | pages                       | « Confidentialité » est un texte provisoire (comme les « Conditions d'utilisation ») : il ne dit que ce que la plateforme fait aujourd'hui.                                                                                      | FEAT-031-Q02                                | À compléter par DJAFAT avant l'ouverture                 | laissé   |
| R6  | —        | accessibilité               | Pied de page : une navigation nommée, des liens de 44 px ; chaque page a un seul titre de niveau 1.                                                                                                                              | SPEC-031-03 « UI »                          | —                                                        | conforme |

## 3. Verdict

**Prêt pour la PR**. Au déploiement de démonstration, relancer le remplissage pour que le serveur prenne les photos.
