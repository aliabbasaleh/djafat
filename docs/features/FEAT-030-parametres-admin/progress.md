# FEAT-030 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                      |
| ----------------------- | ------ | ---------- | ------------------------------------------------------------------------------------------ |
| Intake                  | fait   | 2026-12-06 | Questions à choix ; aucune route de paramètres dans l'API (recherche dans les contrôleurs) |
| Specs                   | fait   | 2026-12-06 | SPEC-030-01, 02 (v2), 03                                                                   |
| Grill-me                | fait   | 2026-12-06 | Q01, Q02 tranchées ; Q03 à Q07 hypothèses                                                  |
| Brief                   | fait   | 2026-12-06 | Épingle SPEC-030-01@1, 02@2, 03@1                                                          |
| Tests dérivés des specs | fait   | 2026-12-06 | 15 scénarios : 11 reliés à un test, 2 dans Chrome, 2 à la revue                            |
| Implémentation          | fait   | 2026-12-06 | SDK, menu, logique, page                                                                   |
| Vérification visuelle   | fait   | 2026-12-06 | Chrome, attente puis réponses simulées (ci-dessous)                                        |
| Revue qualité           | fait   | 2026-12-06 | `review.md`                                                                                |
| PR                      | fait   | 2026-12-06 | `pr.md` ; avec FEAT-029 et FEAT-031                                                        |

## Intake (2026-12-06)

- Recherche dans `apps/api/src` : aucune route `/admin/settings*`, rien n'écrit `platform_settings` ni
  `payment_provider_configs` ; les numéros marchands viennent de `MOBILE_MONEY_WALLETS` ; les papiers de la société
  DJAFAT n'existent nulle part.
- Réponses : papiers de DJAFAT ; les quatre parties ; la page et les routes décrites pour le propriétaire ; tout
  administrateur, avec le code.

## Tests (2026-12-06)

- `packages/sdk/src/admin-settings.spec.ts` (2) : les sept appels.
- `apps/admin/src/lib/settings.spec.ts` (10) : menu, mise en forme, attente, formulaires → demandes, messages,
  avertissement, fichiers, refus du serveur.
- `apps/admin/src/lib/admin-nav.spec.ts` : la liste du menu de FEAT-026 compte « Paramètres » (13 pages).

## Vérification visuelle (2026-12-06)

Console admin construite, super administrateur de l'environnement privé (`exec029.mjs`) :

- **Sans la route** (l'API privée répond 404) : l'encadré « L'enregistrement arrive avec la prochaine version du
  serveur… », les parties sans valeurs ; aux 7 tailles, largeur du document = fenêtre.
- **Réponses simulées** (interception des requêtes dans Chrome, aucun changement du serveur) : les quatre parties
  (390 et 1366) ; « Modifier » Airtel Money, numéro « 60 00 00 11 » → l'avertissement « … Avant : +235 60 00 00 10. » ; « Enregistrer » → 428 → « Confirmez avec votre code » en six cases → code → la demande repart avec
  `{"enabled":true,"merchantNumber":"+23560000011","feeBps":100,"maxAmountMinor":"500000"}` → « Paramètres
  enregistrés. » et le nouveau numéro.
- Captures : `assets/exec-parametres-ordinateur.png`, `exec-parametres-telephone.png`,
  `exec-parametres-attente-telephone.png`, `exec-parametres-modifier.png`, `exec-parametres-code.png`,
  `exec-parametres-enregistre.png`.

## Décisions

- SPEC-030-02 v2 : le scénario SC02 cite les vrais messages de la règle `mobile_money` (un fixe, un numéro étranger).
- Le test du menu de FEAT-026 (SPEC-026-03-SC01) compte maintenant « Paramètres » : c'est la nouvelle liste voulue
  par SPEC-030-01 R1, pas un test affaibli.

## Bloquants

- Les routes du serveur : liste du propriétaire (`docs/ROADMAP.md`). D'ici là, la page attend.

## Dernière vérification

Voir `verification.md`.

## Reste à faire

- Quand le propriétaire aura les routes : essai réel de bout en bout ; adapter si ses chemins diffèrent.
