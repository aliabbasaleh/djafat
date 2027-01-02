---
feature: FEAT-030
specs: [SPEC-030-01@1, SPEC-030-02@2, SPEC-030-03@3, SPEC-030-04@1]
---

# FEAT-030 — Brief d'exécution

## Sources

- Feature : `feature.md` — Specs : `specs/SPEC-030-01.md` à `SPEC-030-03.md` (v1) — Clarifications : Q01 à Q07.
- Références visuelles : FEAT-030-VIS02 à VIS04 (attendu, faisant foi) ; VIS01 (actuel).
- Règles : `CLAUDE.md`, `docs/pipeline/architecture-policy.md`, README « Règles non négociables » (montants en chaînes
  d'unités mineures, aucun secret), interfaces seulement.

## Fichiers concernés et abstractions à réutiliser

| Fichier                                                                                                | Rôle actuel                               | Changement prévu                                                                                                                                                                                   | Couche          |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `packages/sdk/src/admin.ts`                                                                            | Client des routes `/admin/*`              | + `settings` : `get`, `updateMobileMoney`, `updateCompany`, `uploadCompanyDocument`, `companyDocumentLink`, `updateOrderRules`, `updateContacts` ; types `AdminSettings`… (_nouveau_, SPEC-030-03) | client HTTP     |
| `apps/admin/src/lib/admin-nav.ts`                                                                      | Menu de la console                        | + « Paramètres » (`/admin/settings`, `settings`) dans « Réglages », administrateurs complets                                                                                                       | logique cliente |
| `apps/admin/src/lib/settings.ts` (nouveau)                                                             | —                                         | Mise en forme (montants, frais, numéros, dates de N'Djamena), attente (404), formulaires → demandes, messages, avertissement du numéro marchand, fichiers, erreurs du serveur                      | logique cliente |
| `apps/admin/src/app/admin/settings/page.tsx`, `SettingsSections.tsx`, `settings.module.css` (nouveaux) | —                                         | La page, ses quatre parties, les formulaires, `useStepUp`, l'attente                                                                                                                               | présentation    |
| `docs/ROADMAP.md`                                                                                      | Liste du propriétaire (ligne « backend ») | + les routes de SPEC-030-03                                                                                                                                                                        | documentation   |

Abstractions réutilisées : `useStepUp` (`apps/admin/src/components/StepUp.tsx`, 428 → code), `phoneFieldError` et
`phoneForSending` (règles `mobile_money` et `contact`), `form-checks` (FEAT-029), kit `Input`, `Switch`, `Button`,
`Alert`, `Badge`, `CodeInput` (FEAT-029), `photoContentType`-like envoi binaire (`packages/sdk/src/applications.ts`).

## Stratégie de test dérivée des specs

| Scénario                | Niveau      | Fichier de test                           | Oracle (ce que la spec exige)                                                                                                                         |
| ----------------------- | ----------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| SPEC-030-01-SC01        | pur         | `apps/admin/src/lib/admin-nav.spec.ts`    | « Paramètres » dernière entrée de « Réglages » pour un administrateur ; absent pour support et finance ; `/admin/settings` non permis pour eux        |
| SPEC-030-01-SC02        | pur         | `apps/admin/src/lib/settings.spec.ts`     | « Actif », « +235 60 00 00 10 », « 1 % », « 500 000 FCFA », « non configurée » ; « Inactif », « à renseigner »                                        |
| SPEC-030-01-SC03        | pur         | `settings.spec.ts`                        | « Modifié le 6 déc. 2026 à 15:02 par Awa Mahamat »                                                                                                    |
| SPEC-030-01-SC04        | pur         | `settings.spec.ts`                        | 404 → attente ; autre erreur → « Les paramètres n'ont pas pu être chargés. »                                                                          |
| SPEC-030-01-SC05        | Chrome      | `progress.md`                             | attente puis parties, 7 tailles, largeur = fenêtre                                                                                                    |
| SPEC-030-02-SC01 à SC06 | pur         | `settings.spec.ts`                        | corps envoyés (`+23560000011`, 150, « 500000 », 900…), messages de R2, avertissement « Avant : +235 60 00 00 10. », fichier refusé, 422 sous le champ |
| SPEC-030-02-SC07        | Chrome      | `progress.md`                             | 428 → six cases → enregistré, « Paramètres enregistrés. »                                                                                             |
| SPEC-030-03-SC01        | client HTTP | `packages/sdk/src/admin-settings.spec.ts` | méthodes, chemins et corps des sept appels                                                                                                            |
| SPEC-030-03-SC02, SC03  | revue       | `review.md`                               | ligne du propriétaire ; aucun fichier backend                                                                                                         |

## Complément du 2 janvier 2027 — SPEC-030-04 (les contacts enregistrés)

Partie serveur comprise, à la demande de l'utilisateur ; les « interfaces seulement » plus haut valent pour la livraison
du 6 décembre 2026.

- Serveur : `platform` garde les contacts (`platform_settings`, une ligne, aucune migration) et les donne à tous
  (`GET /config/contacts`) ; `admin` les enregistre (`PUT /admin/settings/contacts`), sur le modèle de `order-rules`.
- SDK : `packages/sdk/src/contacts.ts` (le client, la règle « enregistré, sinon construction », une lecture partagée).
- Applications : `lib/use-contacts.ts` dans le site, la console restaurant et l'application livreur ; les écrans ne
  lisent plus les numéros de la construction eux-mêmes.

| Scénario                | Niveau                | Fichier de test                                                                               |
| ----------------------- | --------------------- | --------------------------------------------------------------------------------------------- |
| SPEC-030-04-SC01 à SC03 | HTTP, vraie base      | `apps/api/test/support-contacts.int.spec.ts`                                                  |
| SPEC-030-04-SC01 à SC03 | pur                   | `platform.service.spec.ts`, `admin-settings.service.spec.ts`, `admin-settings.schema.spec.ts` |
| SPEC-030-04-SC04        | pur, composant        | `packages/sdk/src/contacts.spec.ts`, `apps/web/src/app/contact/ContactWays.spec.tsx`          |
| SPEC-030-04-SC05        | navigateur (Chromium) | `scripts/e2e/browser/contacts.spec.mjs`                                                       |

## Commandes de vérification

```bash
pnpm verify:fast
pnpm --filter @djafat/sdk test
pnpm --filter @djafat/admin test
node scripts/pipeline/check-specs.mjs --matrix FEAT-030
node scripts/pipeline/verify.mjs --full --report docs/features/FEAT-030-parametres-admin/verification.md
```

## Critères de fin

- [ ] Chaque scénario lié à au moins un test qui cite son ID, et vert (ou preuve Chrome / revue)
- [ ] `pnpm verify` : aucun nouvel échec
- [ ] Revue (`/feature-review`) sans constat bloquant
- [ ] `progress.md` à jour, `pr.md` préparé
