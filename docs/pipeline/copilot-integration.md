# Pipeline de développement agentique — intégration GitHub Copilot

Intégré le 2026-12-13, en extension du pipeline **Claude Code** déjà en place
(`docs/pipeline/README.md`, 2026-11-06). Aucun runtime d'agent, client de
modèle, orchestrateur, mémoire de session ni planificateur n'a été ajouté.
Copilot reste responsable de l'interaction avec le modèle, de l'exécution des
outils et du comportement de session ; ce harnais se limite à des fichiers de
personnalisation natifs et à une documentation de compatibilité. Le modèle
n'est fixé nulle part — y compris DeepSeek, s'il est configuré côté
utilisateur : aucun identifiant de modèle, endpoint ou secret n'est codé en
dur ici.

**Ce document ne duplique aucune politique.** Chaque fichier Copilot pointe
vers la même source que Claude Code (`.claude/skills/feature-*/SKILL.md`,
`docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md`) —
une seule source par règle, deux points d'entrée.

## 1. Constat avant intégration (section 1-2 du cahier des charges)

Avant toute modification, le dépôt avait déjà :

- un pipeline Feature → Specs → Brief → Grill-me → Tests ↔ Implémentation →
  Review → PR entièrement natif Claude Code (`.claude/skills/`,
  `.claude/agents/spec-reviewer.md`, `CLAUDE.md`) ;
- une politique d'architecture Clean-Architecture-adaptée documentée et
  **appliquée** (`docs/pipeline/architecture-policy.md`,
  `scripts/pipeline/architecture/policy.mjs`, `dependency-cruiser`,
  `packages/eslint-config/api-boundaries.js`) ;
- des contrôles qualité déterministes déjà étendus
  (`docs/pipeline/quality-rules.md` : `switch-exhaustiveness-check`,
  `reportUnusedDisableDirectives`, règles React hooks, interdiction de
  `localStorage`/`fetch` direct dans les composants) ;
- un validateur de specs/traçabilité (`scripts/pipeline/check-specs.mjs`) qui
  détecte déjà exactement ce que la section 12 du cahier des charges demande :
  IDs dupliqués, références cassées, images locales manquantes, scénarios non
  couverts par un test ;
- une référence de dette (`scripts/pipeline/baselines/*.json`) et un
  orchestrateur de vérification qui classe chaque résultat
  (`scripts/pipeline/verify.mjs` : pass / nouvel échec / échec préexistant /
  ignoré / indisponible) ;
- une CI qui lance déjà `check:specs`, `check:hygiene`, `check:arch`,
  `check:pipeline` dans le job existant (`.github/workflows/ci.yml`, job
  `check`), sans job dupliqué ;
- un exemple de validation rétrospective déjà produit sur un comportement
  réel : `docs/features/FEAT-001-restaurant-closed-order-guard/` (commit
  `cc3b207`), avec tous ses artefacts complets.
- **aucun** fichier Copilot natif (`.github/copilot-instructions.md`,
  `.github/instructions/`, `.github/prompts/`, `.github/agents/`) n'existait.

Ce constat a déterminé le périmètre réel de ce travail : **exposer** ce
pipeline à Copilot via ses formats natifs, pas le reconstruire.

## 2. Fichiers ajoutés

| Fichier                                                | Rôle                                                                                                                                                                                           |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.github/copilot-instructions.md`                      | instructions dépôt entier, toujours chargées — équivalent concis de `CLAUDE.md` pour Copilot                                                                                                   |
| `.github/instructions/backend.instructions.md`         | `applyTo: apps/api/**,apps/worker/**,packages/core/**,packages/types/**`                                                                                                                       |
| `.github/instructions/frontend.instructions.md`        | `applyTo: apps/web/**,apps/admin/**,apps/restaurant/**`                                                                                                                                        |
| `.github/instructions/mobile.instructions.md`          | `applyTo: apps/mobile/**,apps/courier/**`                                                                                                                                                      |
| `.github/instructions/packages.instructions.md`        | `applyTo: packages/**`                                                                                                                                                                         |
| `.github/prompts/feature-*.prompt.md` (11 fichiers)    | un par skill Claude Code — chacun pointe vers le `SKILL.md` correspondant via un lien relatif                                                                                                  |
| `.github/agents/djafat-reviewer.agent.md`              | agent personnalisé en lecture seule, miroir du sous-agent `spec-reviewer`                                                                                                                      |
| `scripts/pipeline/check-copilot-harness.mjs`           | **seul code neuf du pipeline** : valide ce harnais lui-même (front-matter requis, liens vers les `SKILL.md` non cassés) — même famille que `check-specs.mjs`, ne le remplace ni ne le duplique |
| `scripts/pipeline/test/check-copilot-harness.test.mjs` | fixtures positives/négatives de ce nouveau contrôle (§7)                                                                                                                                       |
| `docs/pipeline/copilot-integration.md`                 | ce document                                                                                                                                                                                    |

`pnpm check:copilot` est câblé dans `verify.mjs` (aux côtés de `specs`/
`hygiene`/`arch`, même catégorie « graphe complet, toujours exécuté ») et dans
le job CI existant `check` (`.github/workflows/ci.yml`) — pas de job
supplémentaire, même installation, même cache.

Rien d'existant n'a été remplacé ni réécrit : `CLAUDE.md`, `.claude/`,
`scripts/pipeline/` (hors les deux fichiers neufs ci-dessus), `docs/pipeline/README.md`,
`docs/pipeline/architecture-policy.md`, `docs/pipeline/quality-rules.md`, la
CI, les baselines sont inchangés.

## 3. Formats vérifiés contre la documentation officielle (2026-12-13)

Le cahier des charges exige explicitement de vérifier les formats réels plutôt
que de les supposer — ce qui a été fait (recherche documentaire, pas
d'exécution dans une session Copilot réelle, voir §5) :

| Format                                    | Emplacement                              | Champs front-matter confirmés                                                                                     | Surfaces confirmées                                                                                                                |
| ----------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Instructions dépôt entier                 | `.github/copilot-instructions.md`        | aucun requis (markdown brut)                                                                                      | VS Code Copilot Chat **et** Copilot sur github.com (Chat, agent cloud, revue de code)                                              |
| Instructions par chemin                   | `.github/instructions/*.instructions.md` | `applyTo` (glob)                                                                                                  | VS Code ; sur github.com, **uniquement** l'agent cloud et la revue de code (pas confirmé pour Copilot Chat web)                    |
| Fichiers prompt réutilisables             | `.github/prompts/*.prompt.md`            | `name`, `description`, `argument-hint`, `agent` (`ask`\|`agent`\|`plan`\|agent personnalisé), `model`, `tools`    | VS Code uniquement — non mentionné dans la documentation github.com                                                                |
| Agents personnalisés (ex. « chat modes ») | `.github/agents/*.agent.md`              | `name`, `description`, `tools`, `model`, `model-policy`, `user-invocable`, `handoffs`, `disable-model-invocation` | VS Code uniquement, confirmé                                                                                                       |
| Référence vers un autre fichier           | lien markdown relatif, ou `#file:~/...`  | —                                                                                                                 | fonctionne dans les deux cas pour tout type de fichier (pas seulement `.prompt.md`) — utilisé ici pour pointer vers les `SKILL.md` |
| Hooks de cycle de vie                     | —                                        | —                                                                                                                 | **aucun mécanisme documenté** sur aucune des surfaces consultées (voir §4)                                                         |

Sources consultées : documentation VS Code (`code.visualstudio.com/docs/copilot/customization/*`)
et documentation GitHub Copilot (`docs.github.com/.../add-repository-instructions`).
Copilot CLI n'a pas de documentation dédiée consultée séparément : son
comportement vis-à-vis de ces formats est **non vérifié**, pas supposé
identique à VS Code.

## 4. Hooks — écart assumé, pas d'invention

Claude Code a un mécanisme de hooks réel (`.claude/settings.json` :
`PostToolUse`, `Stop`), utilisé ici par `scripts/pipeline/hooks/post-edit.mjs`
et `stop.mjs`. **Aucune documentation officielle Copilot (VS Code ou
github.com) ne décrit un mécanisme équivalent** — ni pour un hook après
édition, ni pour un hook de fin de session. Plutôt que d'inventer un faux
hook, ce harnais :

- documente l'écart explicitement (`.github/copilot-instructions.md`
  §"Compatibilité note", `.github/prompts/feature-implement.prompt.md`) ;
- fournit l'entrée manuelle équivalente — les mêmes commandes que les hooks
  appellent déjà, à exécuter soi-même : `pnpm verify:fast` après une édition,
  `pnpm verify` avant revue/PR ;
- ne touche pas aux hooks existants, qui continuent de servir les sessions
  Claude Code sans changement.

Si Copilot introduit un mécanisme de hook documenté dans une version future,
le point d'extension est `scripts/pipeline/hooks/` : les scripts existants
acceptent déjà un JSON sur stdin et n'ont ni état ni dépendance à Claude Code
dans leur logique propre (`lib.mjs`) — seul le point de branchement
(`.claude/settings.json`) est spécifique à ce harnais.

## 5. Vérifié structurellement vs testé en session réelle — distinction obligatoire

| Élément                                                                                                                                         | Statut                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Syntaxe front-matter de chaque fichier (`applyTo`, `agent`, `tools`…)                                                                           | **validée structurellement** contre la documentation officielle (§3), et **réellement vérifiée par outillage** : `pnpm check:copilot` (résultats au §7) |
| Liens relatifs vers les `SKILL.md`                                                                                                              | **réellement vérifiés par outillage** — `pnpm check:copilot` résout chaque lien, pas seulement relu à la main                                           |
| `pnpm check:specs`, `check:arch`, `check:hygiene`, `check:copilot`, `check:pipeline` sur le dépôt avec ces nouveaux fichiers                    | **réellement exécutés** dans cette session (résultats au §6-§7) — preuve réelle, pas une supposition                                                    |
| Découverte effective de `.github/copilot-instructions.md`/`instructions/`/`prompts/`/`agents/` par une session Copilot Chat réelle dans VS Code | **non vérifiée** — aucun environnement Copilot Chat n'était disponible dans cette session pour l'ouvrir et observer le chargement réel                  |
| Fonctionnement du lien `#file:`/markdown relatif dans un vrai prompt exécuté par Copilot                                                        | **non vérifié** — confirmé uniquement par la documentation                                                                                              |
| Comportement de `.github/agents/djafat-reviewer.agent.md` (outils réellement restreints, invocation `/djafat-reviewer`)                         | **non vérifié**                                                                                                                                         |
| Compatibilité Copilot CLI et agent cloud github.com                                                                                             | **non vérifiée** au-delà de ce que la documentation affirme explicitement (§3)                                                                          |

**Ne pas confondre** « ce fichier respecte le schéma documenté » et « ce
fichier a été vu fonctionner dans Copilot ». Le second n'a pas pu être
produit dans cet environnement (pas de session Copilot Chat accessible ici) ;
il reste à faire par l'utilisateur ou son collègue dans leur propre VS Code.

## 6. Validation rétrospective (section 16 — aucune nouvelle fonctionnalité métier)

Exercice réalisé sur un comportement **déjà livré**, exactement comme
l'exige la section 16 : `docs/features/FEAT-001-restaurant-closed-order-guard/`
(déjà marqué `type: retrospective` depuis le 2026-11-06, commit `cc3b207`).
Aucune fonctionnalité n'a été ajoutée pour cette démonstration.

Commandes réellement exécutées dans cette session, sur le dépôt avec les
fichiers Copilot ajoutés :

```
$ pnpm check:specs
check-specs: 0 error(s), 147 warning(s)        # warnings préexistants (preuve manuelle/review), inchangés
EXIT 0

$ node scripts/pipeline/check-specs.mjs --matrix FEAT-001
| FEAT-001-AC01 | SPEC-001-01@1 (implemented) | SPEC-001-01-SC01 | apps/api/.../checkout-address-selection.spec.ts |
| FEAT-001-AC05 | SPEC-001-02@1 (implemented) | SPEC-001-02-SC01 | packages/core/.../restaurant-availability.spec.ts |
…
```

La matrice résout chaque critère vers un test réel ou une preuve manuelle
explicite — exactement la chaîne `feature → spec → scénario → test` que la
section 12 exige, et qui fonctionne de façon identique que l'agent qui
l'invoque soit Claude Code ou Copilot, puisque c'est le même script.

`/feature-resume` (ou le prompt Copilot équivalent) sur FEAT-001 conclurait :
specs `implemented`, `review.md` sans constat bloquant, `pr.md` présent — rien
à reprendre. C'est le comportement attendu pour une feature déjà terminée.

## 7. Contrôles d'architecture et de qualité — preuve, pas affirmation

Exécutés réellement dans cette session (worktree `Djafat-wt-copilot-harness`,
packages construits au préalable) :

| Commande                                                               | Résultat réel                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check:arch`                                                      | `0 error(s), 0 warning(s)` — 4 constats préexistants référencés tolérés (inchangés)                                                                                                                                                                                                                                                                                                                 |
| `pnpm check:hygiene`                                                   | `0 error(s), 0 warning(s)` — 3 constats préexistants référencés tolérés (inchangés)                                                                                                                                                                                                                                                                                                                 |
| `pnpm check:specs`                                                     | `0 error(s), 147 warning(s)` (warnings préexistants, « preuve manuelle/review »)                                                                                                                                                                                                                                                                                                                    |
| `pnpm check:copilot`                                                   | `0 error(s), 0 warning(s)` sur le dépôt réel                                                                                                                                                                                                                                                                                                                                                        |
| `node --test scripts/pipeline/test/*.test.mjs` (hors `hooks.test.mjs`) | **78/78 PASS** (dont les 5 nouvelles fixtures positives/négatives de `check-copilot-harness.test.mjs`) — positifs ET négatifs par règle d'architecture, de qualité et du harnais Copilot lui-même, prouvant que la détection fonctionne dans les deux sens                                                                                                                                          |
| `hooks.test.mjs` seul                                                  | **10 échecs, `EPERM: symlink`** — Windows sans mode développeur/droits admin dans cet environnement : un prérequis d'isolation de fixture (lier `node_modules` dans un dossier temporaire) échoue avant même de tester la logique des hooks. Préexistant, environnemental, sans rapport avec les fichiers ajoutés ici (`hooks.test.mjs` ne teste que les hooks Claude Code existants, non modifiés) |

Ceci couvre directement la section 9 : specs invalides rejetées, violations
d'architecture détectées, motifs valides acceptés, codes de sortie non nuls
sur échec — tous déjà prouvés par les fixtures existantes, réexécutées ici
sans aucune modification de leur contenu.

## 8. Dette existante — inchangée, pas masquée

Ce travail ne touche à aucune des entrées de
`scripts/pipeline/baselines/*.json` ni au reste de la dette documentée dans
`docs/pipeline/README.md` §6 (cycles `auth`, `eslint-disable` sans
justification, échecs connus `mobile#build`/`courier#build`, avis `pnpm
audit`). Elles restent telles quelles ; ce harnais les hérite sans les
masquer ni les réparer.

## 9. Comment invoquer le pipeline depuis Copilot

Dans VS Code Copilot Chat : taper `/feature-intake`, `/feature-specs`, etc.
(liste complète dans `.github/copilot-instructions.md` §"Feature pipeline").
Chaque prompt opère sur les mêmes dossiers `docs/features/FEAT-NNN-*/` que
Claude Code — une session peut commencer sous l'un et continuer sous l'autre,
`/feature-resume` (ou son équivalent Copilot) lit l'état depuis les artefacts,
jamais depuis une mémoire de session.

## 10. Comment maintenir ce harnais

- **Modifier une étape du pipeline** : éditer le `SKILL.md` correspondant
  (source unique) ; mettre à jour le `.prompt.md` Copilot seulement si le
  résumé qu'il en donne devient inexact — jamais pour dupliquer un détail déjà
  dans le skill.
- **Ajouter une règle d'architecture ou de qualité** : suivre
  `docs/pipeline/README.md` §7 (inchangé) ; ce harnais Copilot n'a rien à
  modifier, les deux instructions scopées (`backend`/`frontend`) le citent déjà
  par référence.
- **Après toute modification de l'outillage de ce pipeline** (Claude ou
  Copilot) : `pnpm check:pipeline`, puis `pnpm verify`.
- **Si Copilot documente un jour un mécanisme de hook** : voir §4.

## 11. Intégrations futures (DRAFT, inchangé)

Sandbox, Jira/pièces jointes, contexte GitHub, publication de PR : aucun
changement par rapport à `docs/pipeline/draft-integrations.md`. Rien n'est
connecté ; ce harnais ne provisionne aucune infrastructure et n'ajoute aucun
identifiant.

## 12. Hors périmètre, laissé comme travail séparé

- Vérification en session Copilot Chat réelle (§5) — à faire par
  l'utilisateur ou son collègue dans leur propre VS Code, puisqu'aucun
  environnement Copilot n'était accessible dans cette session.
- Compatibilité Copilot CLI et agent cloud github.com au-delà de ce que leur
  documentation affirme déjà explicitement.
- FU-ARCH-01 (cycles `auth`) et les autres éléments de dette de
  `docs/pipeline/README.md` §6 : non touchés, toujours hors périmètre de ce
  travail.
- Extension du classement des couches aux paquets `sdk`/`ui`/`i18n`/`tokens`/
  `validation`/`config`/`testing` (`architecture-policy.md` §7) : gap
  documenté préexistant, pas introduit ni résolu ici.
