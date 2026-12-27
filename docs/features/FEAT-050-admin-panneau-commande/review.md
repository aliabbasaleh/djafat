# FEAT-050 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

`verify --full` sur `288f2fa` + modifications non commitées, 2026-12-27 17:42 UTC (`verification.md`) : 13 vérifications sur 13 passent (format, specs, hygiene, arch, pipeline-tooling, prisma, typecheck 24/24, lint 24/24, test 24/24, build 16/16, audit, test:int 76s, e2e 651s). Aucun nouvel échec, aucun préexistant, rien de sauté ni d'indisponible. Après ce passage, seuls des documents ont changé ; `pnpm verify:fast` les a vus.

`check-specs --matrix FEAT-050` : 0 erreur ; 20 scénarios, 19 prouvés par des tests, SPEC-050-05-SC02 (le plan) relu ici.

Hors `verify` : le panneau, l'historique ouvert, mesuré avec Verdana forcée (la largeur des polices Linux) aux 7 tailles :
rien ne sort. Une vraie commande ouverte sur le vrai serveur : 404 sur les deux routes, et le panneau d'avant, sans erreur.

## 2. Constats de revue

| #   | Sévérité         | Emplacement                           | Constat                                                                                                                                                                         |
| --- | ---------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | mineur (corrigé) | `OrderSections.module.css`            | « Voir l'historique » touchait le texte au-dessus : un espace ajouté.                                                                                                           |
| 2   | mineur (corrigé) | `apps/admin/src/lib/labels.ts`        | Le serveur écrit aussi `processing` et `succeeded` pour un remboursement : sans mots, le panneau aurait montré le code.                                                         |
| 3   | note             | `docs/40`, PR #89                     | Les parties nouvelles sont essayées avec les réponses du contrat, pas avec le vrai serveur, qui n'a pas les routes. F-40 n'est pas cochée ; à essayer quand B-22 est fusionnée. |
| 4   | note             | `merchant-wallet-payment.provider.ts` | Un portefeuille marchand refuse un remboursement (`refund: false`, 409) : à régler avec le propriétaire avant le bouton de F-34.                                                |
| 5   | note             | `order-reading.ts`                    | Une page restée ouverte pendant que le serveur reçoit les routes garde le panneau d'avant jusqu'à son rechargement (Q05).                                                       |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; les trois réponses de l'utilisateur y sont, rien de plus.
- **Régressions** : l'annulation, les plats et les montants ne changent pas ; les essais du panneau de FEAT-049 passent.
- **Dépendances** : les règles dans `lib/`, sans React ; rien dans `apps/api`, le worker, Prisma, `packages/core`,
  `packages/types` ; aucune baseline changée, aucune dépendance ajoutée.
- **Sécurité** : le serveur décide de ce que chacun lit ; la référence de l'opérateur n'est pas envoyée au support, et la
  console l'affiche seulement si elle la reçoit ; `doorTransferClaim` (le numéro du payeur) n'est pas lu ; rien n'est gardé
  dans le navigateur. Les textes des clients sont affichés comme du texte.
- **Argent** : montants reçus en unités mineures, mis en forme par `formatMoney` ; aucun calcul.
- **Visuel et accessibilité** : six captures d'exécution (320, 390 et 1366 px) ; `aria-expanded`, une liste ordonnée, un lien
  de 44 px, la copie annoncée sans déplacer le focus.
- **Plan (SPEC-050-05-SC02)** : F-40 dit que l'écran est écrit et attend B-22, sans être cochée ; F-34 et B-22 complétées ;
  0.57.0 dans `package.json` et le journal.

## 3. Verdict

**Prêt pour la PR.** Aucun constat bloquant ou majeur ouvert. Limites : la revue est celle de l'auteur ; les parties nouvelles
n'ont jamais lu un vrai serveur ; aucun essai sur un vrai téléphone.
