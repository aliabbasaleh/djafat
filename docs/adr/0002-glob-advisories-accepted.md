# ADR-0002 — Acceptation temporaire de deux avis de sécurité `glob`

## 1. Title

Acceptation temporaire de `GHSA-ph72-6qx5-m2gq` et `GHSA-w4g8-mp59-hhc3` (`glob`) dans la référence d'audit, faute de correction compatible avec Expo SDK 53.

## 2. Status

**Accepté — temporaire, avec date de réexamen.** Dette de sécurité assumée explicitement, pas une décision d'architecture.

Cet ADR est une **décision de sécurité**. Il suit la convention `docs/adr/NNNN-titre.md` déclarée dans
[`docs/13-structure-git-et-dossiers.md`](../13-structure-git-et-dossiers.md) §106, faute d'un autre
emplacement pour une décision tracée dans le dépôt. Il ne modifie aucune décision verrouillée
`A1…A9` ni aucun `AD-01…AD-14` de [`docs/15-audit-corrections.md`](../15-audit-corrections.md).

## 3. Date

**2026-12-31** — analyse et décision, sur la branche `fix/audit-cumulative-0-58-10` (PR #99, tête `a931159`, version 0.58.11).
Exceptions inscrites dans la référence d'audit le **2027-01-01** (version 0.58.12).

## 4. Context

Deux avis publiés contre un arbre de dépendances inchangé maintiennent `pnpm audit --prod` en échec sur la PR #99. Les sept autres avis de la même vague ont été corrigés par six surcharges `pnpm` (version 0.58.11) ; ces deux-là ne l'ont pas été.

| Avis                  | CVE             | Sévérité | Plage vulnérable       | Corrigé en  | Condition de déclenchement                                                                                          |
| --------------------- | --------------- | -------- | ---------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| `GHSA-ph72-6qx5-m2gq` | CVE-2026-162270 | medium   | `>= 10.4.0, <= 15.0.4` | **15.0.5**  | motif `ignore` construit à partir d'un nom de dossier non échappé, **uniquement avec `includeChildMatches: false`** |
| `GHSA-w4g8-mp59-hhc3` | CVE-2026-162268 | low      | `>= 9.2.0, < 15.0.14`  | **15.0.14** | contournement de `childrenIgnored()` pour des préfixes de chemin littéraux dans un motif `ignore`                   |

Le point qui commande tout le reste : la clé de comparaison de
[`scripts/pipeline/check-audit.mjs`](../../scripts/pipeline/check-audit.mjs) ligne 25 est
`` `${a.github_advisory_id ?? a.id}|${a.module_name}` `` — **elle ne porte pas la version**. Un avis
ne disparaît donc du contrôle que lorsque **toutes** les versions vulnérables du paquet quittent la
clôture de production. Corriger une seule des deux instances ne change rien au résultat.

## 5. Les instances vulnérables et leurs chemins de dépendances

Cinq versions de `glob` sont installées. Deux sont dans la clôture de production et dans la plage des avis.

| Version      | Parents directs                                                                                                                                                                                                 | Importateurs de production                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **`10.5.0`** | `@expo/cli@0.24.24`, `@expo/config@11.0.13`, `@expo/config-plugins@10.1.2`, `@expo/fingerprint@0.13.4`, `@expo/metro-config@0.20.18`, `expo-modules-autolinking@2.1.15`, `sucrase@3.35.0`, `test-exclude@7.0.2` | **apps/courier, apps/mobile** (via `expo ~53.0.9`, déclaré en `dependencies`) |
| **`14.0.9`** | `@fastify/static@10.1.11`                                                                                                                                                                                       | **apps/api**                                                                  |
| `11.1.0`     | `rimraf@6.0.1`                                                                                                                                                                                                  | aucun — développement seulement                                               |
| `13.0.6`     | `@nestjs/cli@11.0.24`                                                                                                                                                                                           | aucun — développement seulement                                               |
| `7.2.3`      | —                                                                                                                                                                                                               | hors plage des deux avis                                                      |

`@fastify/static` n'est enregistré par aucun fichier de `apps/api/src` : il n'est présent que comme
**dépendance de pair de `@nestjs/swagger@11.4.8`**, qui s'en sert pour servir les ressources de
Swagger UI.

Un troisième avis `glob` est déjà accepté dans la référence depuis le 2026-12-04 :
`GHSA-3g3m-2fjr-6pw4|glob`. Il n'est pas concerné par cet ADR et n'est pas modifié.

## 6. Usage réel de `glob` par consommateur de production

| Consommateur               | API appelée                                                                     | Compatible glob 15 ?            |
| -------------------------- | ------------------------------------------------------------------------------- | ------------------------------- |
| `@fastify/static`          | `glob('**/**', { cwd, absolute, follow, nodir, dot, ignore })` — `index.js:194` | **oui** — `glob()` est conservé |
| `expo-modules-autolinking` | **`glob.stream()` ×2** — `build/fileUtils.js:22` et `:42`                       | **non** — supprimé en 15        |
| `@expo/cli`                | **`globStream(...).on('error', …)` ×1** — `build/src/utils/glob.js:30`          | **non** — supprimé en 15        |
| `@expo/config-plugins`     | `globSync` ×13                                                                  | oui                             |
| `@expo/metro-config`       | `globSync` ×1                                                                   | oui                             |
| `test-exclude`             | `globSync`                                                                      | oui                             |
| `sucrase`                  | `require('glob')` dans `dist/cli.js` seulement                                  | oui                             |
| `@expo/config`             | aucun appel                                                                     | sans objet                      |
| `@expo/fingerprint`        | aucun appel                                                                     | sans objet                      |

Les deux appels `glob.stream` d'`expo-modules-autolinking` servent l'**autolinking natif Android** :
`globMatchFunctorFirstAsync('**/*Package.{java,kt}', …)` et
`globMatchFunctorAllAsync('**/*.{js,jsx,ts,tsx}', …)`, appelés depuis
`build/reactNativeConfig/androidResolver.js` lignes 103, 111 et 169. **Ce n'est pas du code mort.**
Celui de `@expo/cli` l'est en revanche : `anyMatchAsync` n'a aucun appelant dans le code publié.

Le code du dépôt lui-même **n'importe `glob` nulle part** (`apps/`, `packages/`, `scripts/`,
`infra/`), et n'emploie `includeChildMatches` nulle part.

## 7. Disponibilité amont

| Paquet                     | Version actuelle         | Première version sans `glob`, ou avec un `glob` corrigé            | Coût              |
| -------------------------- | ------------------------ | ------------------------------------------------------------------ | ----------------- |
| `@fastify/static`          | 10.1.11 (`glob ^14.0.0`) | **12.0.0-rc.0** (`glob ^15.0.0`) ; 11.0.0 stable reste en `^14`    | **pré-version**   |
| `expo-modules-autolinking` | 2.1.15 (`glob ^10.4.2`)  | 3.0.28 = SDK 54 — plus aucune dépendance `glob`                    | SDK majeur        |
| `@expo/cli`                | 0.24.24 (`glob ^10.4.2`) | SDK 54/55/56 → `^13.0.0`, SDK 57 → `^14.0.3`, **58.1.27 → aucune** | **5 SDK majeurs** |
| `@expo/config-plugins`     | 10.1.2                   | 58.0.15 — aucune                                                   | SDK majeur        |
| `@expo/metro-config`       | 0.20.18                  | 58.0.29 — aucune                                                   | SDK majeur        |
| `sucrase`                  | 3.35.0                   | 3.35.1 — aucune                                                    | correctif mineur  |

Les versions intermédiaires d'Expo **ne résolvent rien** : SDK 54 à 57 remplacent `glob ^10` par
`^13` ou `^14`, tous deux dans la plage des deux avis. Seul le **SDK 58** élimine `glob` de
`@expo/cli`. Le dépôt est en SDK 53 avec `react-native 0.79.2` et `react 19.0.0`.

## 8. Solutions étudiées et raisons du rejet

| Solution                                                 | Efficacité sur l'audit                                              | Raison du rejet                                                                                                   |
| -------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Surcharge sélective `"@fastify/static>glob": "^15.0.14"` | **nulle** — `glob@10.5.0` reste en production, la clé ne change pas | inopérante par construction (clé sans version, §4)                                                                |
| Surcharge globale `glob` → 15                            | totale                                                              | **casse l'autolinking natif Android** (`glob.stream` supprimé) et laisse une `TypeError` latente dans `@expo/cli` |
| Correctif `pnpm patch` sur Expo + surcharge globale 15   | totale **si** le correctif tient                                    | **non validé** — voir §9                                                                                          |
| Montée vers Expo SDK 58                                  | totale                                                              | RN 0.79 → RN du SDK 58, deux applications, à 15 jours du pilote du 15 janv. 2027                                  |
| `@fastify/static@12.0.0-rc.0`                            | partielle — ne traite pas la chaîne Expo                            | pré-version dans l'API qui porte les commandes et les paiements                                                   |
| `sucrase@3.35.1`, `@fastify/static@10.1.12`              | **nulle** — ne change aucune clé                                    | du bruit dans le lockfile sans gain ; non retenu                                                                  |

## 9. Le correctif `pnpm patch` vers `glob.iterate` — piste **non validée**

glob 15 n'a supprimé **que** les variantes _stream_. Il conserve `globIterate`, `iterate`,
`globIterateSync` et `Glob#iterate()`, et `globIterate(pattern, { withFileTypes: false })` renvoie un
`AsyncIterableIterator<string>`. Or `expo-modules-autolinking` consomme son flux par
`for await (const file of globStream)`, où un itérateur asynchrone serait substituable à l'identique.
`globIterate` **existe déjà dans glob 10.5.0**, donc un tel correctif serait compatible avant comme
après la montée de version.

Cette piste **n'est pas retenue comme résolue**, pour quatre raisons cumulées :

1. `@expo/cli` utilise l'interface _émetteur d'événements_ du flux (`.on('error', …)`), que
   `globIterate` n'expose pas : ce n'est pas un échange de jetons mais une réécriture de la logique
   de promesse.
2. Le dépôt **n'a jamais utilisé de correctif `pnpm`** : aucun dossier `patches/`, aucune clé
   `patchedDependencies`. L'introduire est un choix d'outillage à part entière, à revalider à chaque
   montée d'Expo.
3. La seule validation qui compterait — l'autolinking natif Android réel — est **BLOQUÉE** sur les
   postes actuels : ni JDK (`java` absent du `PATH`) ni `ANDROID_HOME`.
4. `expo export --platform ios --platform android`, seule commande de construction du dépôt, **ne
   passe pas** par `androidResolver.js`. Même réussie, elle ne prouverait rien sur ce chemin de code.

Une tentative antérieure de forcer `glob` 15 a montré l'incompatibilité avec les API _stream_
d'Expo. **Cette incompatibilité n'est pas considérée comme résolue.**

## 10. Exposition réelle, et limites des vérifications

### Faits vérifiés

- `@fastify/static` appelle `glob` avec `ignore` mais **ne passe pas `includeChildMatches`**
  (`index.js:194`) ; la valeur par défaut de cette option est `true`.
- Le seul consommateur de `@fastify/static` dans l'API est `@nestjs/swagger`, et
  `SwaggerModule.setup` est à l'intérieur du garde `if (!config.isProduction)`
  ([`apps/api/src/main.ts`](../../apps/api/src/main.ts) ligne 61, appel ligne 68).
- Le code du dépôt n'importe pas `glob` et n'emploie pas `includeChildMatches` (§6).
- Les appels d'`expo-modules-autolinking` passent `ignore: ['**/node_modules/**']` sur l'arbre du
  dépôt lui-même, pendant la construction.

### Conclusions tirées de ces faits

- `GHSA-ph72-6qx5-m2gq` (medium) **ne s'applique pas à l'appel de `@fastify/static`** étudié, puisque
  cet avis exige `includeChildMatches: false`. Seul `GHSA-w4g8-mp59-hhc3`, de sévérité **faible**,
  reste théoriquement en jeu, l'option `ignore` étant bien utilisée.
- Le chemin de code vulnérable de l'API **n'est pas atteignable dans le service déployé**, Swagger
  étant désactivé en production.
- Côté Expo, `glob` ne s'exécute qu'au moment de la construction, sur un poste de développement ou un
  runner de CI, sur l'arbre du dépôt — aucun chemin n'a été identifié par lequel une donnée d'un
  client, d'un restaurant ou d'un livreur atteindrait `glob`.

### Limites

- Ce qui précède est **une lecture de code**, pas une preuve que le risque est nul. Aucun exploit n'a
  été écrit ni rejoué contre les versions installées.
- L'exploitabilité réelle de `glob@10.5.0` et `glob@14.0.9` n'a pas été vérifiée indépendamment des
  avis.
- Que `@nestjs/swagger` soit le **seul** consommateur de `@fastify/static` vient de la lecture du
  graphe pnpm et du code de `apps/api/src`, pas d'une instrumentation à l'exécution.
- Que les autres commandes Expo n'atteignent pas `androidResolver.js` vient de la lecture du code,
  commande par commande non rejouée.
- `pnpm audit` n'a **pas** pu être rejoué en local (point d'accès du registre muet) : le résultat de
  référence est celui de la CI.

## 11. Risque résiduel accepté

Une lecture de répertoire par `glob` peut, sur un motif `ignore` à préfixe littéral, parcourir des
entrées qu'elle aurait dû ignorer (`GHSA-w4g8-mp59-hhc3`, faible). Dans l'état du dépôt, les deux
emplacements concernés sont un outil de construction opérant sur l'arbre du dépôt, et un chemin
désactivé en production. Le risque accepté est donc celui d'un **écart de périmètre de parcours de
fichiers pendant une construction**, non celui d'une fuite de données ni d'une interruption de
service en production.

Ce risque est accepté **jusqu'au réexamen du §14**, et non indéfiniment.

## 12. Decision

Les deux clés suivantes sont ajoutées à
[`scripts/pipeline/baselines/audit.json`](../../scripts/pipeline/baselines/audit.json) :

```
GHSA-ph72-6qx5-m2gq|glob
GHSA-w4g8-mp59-hhc3|glob
```

Ce qui **n'est pas** accepté, et continue de faire échouer `check:audit` :

- tout autre avis `glob`, à l'exception de `GHSA-3g3m-2fjr-6pw4|glob` déjà accepté depuis le
  2026-12-04 pour un motif distinct ;
- tout nouvel avis sur un autre paquet, quelle que soit sa sévérité.

Le mécanisme de l'audit n'est pas modifié. Aucune autre exception n'est ajoutée, retirée ni réécrite ;
les onze exceptions `tar` du 2026-12-30 restent telles quelles.

## 13. Conditions de levée

Les deux clés sont retirées lorsque **toutes** ces conditions sont réunies :

1. `@fastify/static` 12 **stable** (hors pré-version) est adopté, retirant `glob@14` de la clôture de
   production de `apps/api` ;
2. **Expo SDK 58** est adopté, retirant `glob` de `@expo/cli` et des paquets `@expo/*` pour
   `apps/courier` et `apps/mobile` ;
3. les deux avis et les chemins de dépendances du §5 sont réexaminés sur l'arbre d'alors ;
4. la correction est **effectivement démontrée** : `pnpm audit --prod` ne rapporte plus ces deux clés.

Aucune de ces conditions n'est remplie à la date du §3. `check:audit` signale de lui-même une clé de
référence devenue absente (`report.warn`, `check-audit.mjs` ligne 105) : ce signal est le déclencheur
du retrait.

Une levée **partielle** n'est pas possible : la clé d'audit ne portant pas la version (§4), retirer
une seule des deux instances vulnérables ne rendrait pas le contrôle vert.

## 14. Réexamen

**Au plus tard le 2027-01-05**, en même temps que la revue des onze exceptions `tar` ajoutées le
2026-12-30, ou avant la mise en production du pilote si celle-ci vient plus tôt.

## 15. Consequences

- `pnpm audit` redevient vert sur la PR #99 sans qu'aucune version de dépendance ne change.
- La dette est désormais **explicite et datée** : trois paquets (`tar`, `glob`, plus les avis Expo
  historiques) attendent la même montée d'Expo.
- Le chantier « montée Expo SDK 58 » gagne une justification de sécurité supplémentaire, en plus de
  celle des onze exceptions `tar` (qui, elles, se lèvent dès le SDK 55).
- Si un nouvel avis `glob` paraît avant le réexamen, il fera échouer `check:audit` et devra être
  tranché séparément : cet ADR ne couvre que deux identifiants nommés.

## 16. Open questions

- La montée vers Expo SDK 58 est-elle planifiée avant ou après le pilote du 15 janv. 2027 ? Elle
  conditionne la levée de cette exception comme celle des onze exceptions `tar`.
- Faut-il introduire les correctifs `pnpm` (`patchedDependencies`) comme outil accepté du dépôt ? La
  réponse ouvre ou ferme définitivement la piste du §9.
- Faut-il un poste de construction doté d'un JDK et du SDK Android, sans lequel aucune validation de
  l'autolinking natif n'est possible (§9, limite 3) ?
