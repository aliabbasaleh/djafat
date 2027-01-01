# FEAT-052 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

`pnpm verify:fast` sur `e573386` et les modifications non commitées (0.61.0), le 2027-01-01, après la dernière modification du code : format, specs, hygiene, arch, lint (24 sur 24), typecheck (24 sur 24) et tests unitaires (24 sur 24) passent ; aucun nouvel échec, aucun préexistant.

`test:int`, sur deux bases privées neuves et un vrai PostgreSQL : les 19 fichiers passent, 267 essais. `check:audit` : aucun avis nouveau. Gitleaks sur les fichiers changés : rien.

Les 92 essais du navigateur, en un seul passage sur une base privée neuve et les constructions de production, comme en CI : 92 passent, aucun sauté. Les écrans du livreur ont été mesurés aussi avec une police aussi large que celle de Linux.

Pas lancé : `verify --full` en une seule commande (ses parties l'ont été une à une, `check:pipeline` et `prisma validate` compris) ; un vrai téléphone, une vraie tablette ; un vrai serveur d'e-mail.

## 2. Constats de revue

| #   | Sévérité         | Emplacement                                                        | Constat                                                                                                                                                                                                                                                        |
| --- | ---------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | majeur (corrigé) | `apps/api/src/modules/catalog/products-management.service.ts`      | Déjà sur `main` : un plat pouvait être rangé dans la section d'un autre restaurant, en donnant son identifiant. Refusé maintenant (404), avec un essai d'intégration.                                                                                          |
| 2   | majeur (corrigé) | `apps/api/src/modules/{catalog,couriers}`                          | Deux aides touchaient la base ou les fichiers privés du module `auth`, contre la politique d'architecture (`check:arch`). L'une est un `*.repository.ts`, l'autre un service exporté, `ApplicationNoticesService`.                                             |
| 3   | mineur (corrigé) | `apps/courier/components/BrandBar.tsx`                             | À 320 px, « Déconnexion » sortait de l'écran de 20 px. Trouvé par l’essai aux sept largeurs, puis une seconde fois avec une police aussi large que celle de Linux : sous 360 px, le logo est seul à gauche.                                                    |
| 4   | mineur (corrigé) | `scripts/e2e/browser/admin-alerts.spec.mjs`                        | Déjà sur `main` : ces essais échouent entre 22 h et 6 h, heure de N'Djamena, parce que la règle des espèces refuse un client tout neuf la nuit. Leurs clients ont maintenant un compte de 30 jours, comme le client de démonstration ; la règle ne change pas. |
| 5   | note             | `apps/restaurant/src/components/CategorySelect.tsx`                | La fenêtre qui passe 905 px pendant que la liste est ouverte la ferme, parce que le panneau change de forme ; rien de tapé n'est perdu.                                                                                                                        |
| 6   | note             | `apps/api/prisma/migrations/0046_menu_category_kind/migration.sql` | Son commentaire parle d'une liste dans `@djafat/core` ; la `0047` l'a mise en base. Laissé tel quel : la base locale de l'utilisateur a déjà cette migration.                                                                                                  |
| 7   | note             | `apps/api/prisma/category-types.ts`                                | Au déploiement, une section qui porte déjà le nom d'une catégorie (« Pizzas ») la prend toute seule ; les autres attendent le restaurant.                                                                                                                      |
| 8   | note             | `packages/sdk` et l'application client                             | `apps/mobile` reçoit `icon` et ne la montre pas encore.                                                                                                                                                                                                        |
| 9   | note             | `POST /menu-categories`                                            | Un ancien onglet de la console, ouvert avant la mise à jour, ne peut plus créer de catégorie : le serveur refuse son nom libre (400). Recharger la page suffit.                                                                                                |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; les mots de l'utilisateur relus un par un.
- **Régressions** : tous les essais du navigateur, sur les constructions de production ; les six specs changées le disent.
- **Dépendances** : les règles pures dans `packages/core` et les `lib/` ; `catalog` ne dépend ni de `orders` ni de `payments` ;
  aucune baseline changée, aucune dépendance ajoutée (les dessins sont copiés de Lucide, déjà utilisé, licence ISC).
- **Sécurité** : l'écriture des catégories demande un rôle admin et s'écrit au journal ; l'icône vient d'une liste fermée, jamais
  d'une adresse ; l'adresse e-mail n'est pas dans les journaux.
- **Accessibilité** : la liste au clavier, le focus sur les titres, les étapes dites en mots, 44 px pour chaque bouton.
- **Données** : les données de référence n'écrivent que ce qui manque : un nom changé ou une catégorie masquée par un admin le reste
  au déploiement suivant.

## 3. Verdict

Prêt pour les essais de l'utilisateur, puis pour une PR. Une relecture par quelqu'un d'autre reste utile, surtout pour la partie
serveur (B-108).
