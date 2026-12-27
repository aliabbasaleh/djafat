# 40 — Contrats des listes et du panneau de commande, pour l'équipe (B-21, B-22, B-98)

> **Statut : contrat validé par le CTO le 27 déc. 2026, pas encore implémenté.** Il répond à la
> demande du frontend pour la console admin (`docs/PLAN-DE-SUIVI.md` §3.3 : B-21 → F-39, B-22 → F-40
> et F-47, B-98 → R-22). Le frontend peut brancher ses écrans dessus dès maintenant ; le backend
> l'implémente **après les P0** du plan (§6, étapes 1 à 4), dans l'ordre B-22, B-21, B-98. Rien ici
> ne change une route existante pour un client, un restaurant ou un livreur.

Ce qui a été lu dans le code de `main` (`99a5b11`, 0.55.2) avant d'écrire :

- Les quatre listes de l'équipe (`GET /admin/users`, `/admin/restaurants`, `/admin/couriers`,
  `/admin/orders`) sont paginées **par page** (`page`, `limit` de 1 à 50, 20 par défaut) et triées
  en dur par `createdAt` décroissant. Elles répondent `{ items, page, limit, total }`.
- `GET /admin/orders` ne filtre que par `status` et `restaurantId`.
- `OrderDto` (`GET /orders/:id`, partagé entre le client et l'équipe) ne contient ni le paiement, ni
  l'adresse de livraison, ni l'historique des états. `POST /payments/:id/refund` attend l'identifiant
  du **paiement** ; aucune route ne donne à l'équipe le paiement d'une commande.
- Les rôles `support`, `finance`, `admin` et `super_admin` ont déjà `orders:read` et `payments:read`
  (`apps/api/prisma/reference-data.ts`) : **aucune permission nouvelle**.

## 1. B-22 — Le panneau d'une commande : adresse, historique, paiement

Deux routes, une par module : `orders` ne lit jamais les tables de `payments` (règle du DAG,
`docs/pipeline/architecture-policy.md`), et `OrderDto`, que lit aussi le client, ne grossit pas.

### 1.1 `GET /v1/admin/orders/:id` (module `orders`)

- **Rôles** : `admin`, `super_admin`, `support`, `finance` ; permission `orders:read`.
- **Réponse 200** : tout `OrderDto`, plus :

```ts
{
  ...OrderDto,
  dropoff: {
    label: string | null;
    city: string | null;
    quartier: string | null;
    street: string | null;
    landmark: string | null;
    instructions: string | null;
    recipientPhone: string | null;
    doorHint: string | null;
    geocodeStatus: string; // 'pending' | 'ok' | 'manual' …, tel qu'en base
  };
  history: Array<{
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    actorRole: string | null;
    reason: string | null;
    at: string; // ISO 8601
  }>; // du plus ancien au plus récent
}
```

- `history` rend **toutes** les lignes de `order_status_history`, y compris celles où
  `fromStatus === toStatus` : ce sont des marqueurs (par exemple « payé à la porte », PR #61), pas
  des changements d'état. L'écran les affiche comme des événements, jamais comme une étape.
- **404** : la commande n'existe pas (code `NOT_FOUND`, comme `GET /orders/:id`).
- C'est aussi la place naturelle du `courierId` de **B-20** (PR #67, §12.5 de `docs/30`) : un champ
  réservé à l'équipe, sans élargir `OrderDto` pour le client. Ce choix est à reporter dans la #67
  quand elle sera rebasée (étape 2 du plan).

### 1.2 `GET /v1/admin/payments?orderId=<uuid>` (module `payments`)

- **Rôles** : `admin`, `super_admin`, `support`, `finance` ; permission `payments:read`.
- `orderId` est **obligatoire** (400 `VALIDATION_ERROR` sans lui) : cette route ne liste pas tous
  les paiements de la plateforme.
- **Réponse 200** : les paiements de la commande, **du plus récent au plus ancien** (une commande
  peut en avoir plusieurs : `attemptNo`). Une commande inconnue répond une liste vide, pas 404 :
  `payments` ne sait pas si une commande existe sans lire les tables d'`orders`.

```ts
{
  items: Array<{
    id: string; // à passer à POST /payments/:id/refund
    orderId: string;
    status: PaymentStatus;
    providerCode: string;
    methodCode: string;
    amount: MoneyJson;
    attemptNo: number;
    createdAt: string;
    updatedAt: string;
    refunds: Array<{
      id: string;
      status: string;
      amount: MoneyJson;
      reason: string;
      createdAt: string;
    }>;
    // Seulement pour admin, super_admin et finance ; absents (pas null) pour support :
    providerRef?: string | null;
    doorTransferClaim?: {
      transactionRef: string | null;
      payerPhone: string | null;
      at: string;
    } | null;
  }>;
}
```

- **Pourquoi deux niveaux** : `support` doit voir qu'une commande est payée, comment et combien,
  pour répondre au client ; la référence de l'opérateur et le téléphone du payeur ne servent qu'au
  rapprochement des reçus et au remboursement, qui sont réservés à `finance` et aux admins.
- Rembourser reste `POST /payments/:id/refund`, **inchangé** : `admin`, `super_admin`, `finance`,
  `payments:refund`, double authentification fraîche, `Idempotency-Key`. Le bouton « Rembourser »
  ne s'affiche que pour ces rôles, et la décision reste au serveur.

## 2. B-21 — Chercher une commande par numéro ou par date

Trois paramètres de plus sur `GET /v1/admin/orders`, combinés avec `status` et `restaurantId`
(toutes les conditions à la fois) :

| Paramètre | Format                   | Effet                                                                                                                                                                                                                 |
| --------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`    | texte, 1 à 20 caractères | La commande dont le numéro est exactement celui-là. Le serveur enlève les espaces, met en majuscules et accepte le numéro sans `DJF-` : `djf-1a2b3c4d5e`, `DJF 1A2B3C4D5E` et `1A2B3C4D5E` trouvent la même commande. |
| `from`    | `AAAA-MM-JJ`             | Commandes **créées** ce jour-là ou après, en **heure de N'Djamena** (UTC+1, sans heure d'été).                                                                                                                        |
| `to`      | `AAAA-MM-JJ`             | Commandes créées ce jour-là ou avant, en heure de N'Djamena (le jour entier compte).                                                                                                                                  |

- La date est celle de **création** (`createdAt`), pas `placedAt` : une commande jamais payée n'a pas
  de `placedAt`, et le support doit pouvoir la retrouver aussi.
- `from` après `to`, ou une date impossible : 400 `VALIDATION_ERROR`.
- Avec `code`, la réponse a 0 ou 1 ligne, mêmes `page`, `limit` et `total` qu'aujourd'hui.
- Ctrl K appelle `GET /admin/orders?code=…&limit=5`.

## 3. B-98 — Trier les listes de l'équipe

Deux paramètres de plus sur les quatre listes : `sort` (la colonne) et `order` (`asc` ou `desc`).
Sans eux, rien ne change : `createdAt`, du plus récent au plus ancien.

| Route                    | Valeurs de `sort` acceptées                |
| ------------------------ | ------------------------------------------ |
| `GET /admin/users`       | `createdAt`, `fullName`, `phone`, `status` |
| `GET /admin/restaurants` | `createdAt`, `name`, `status`              |
| `GET /admin/couriers`    | `createdAt`, `status`, `lastLocationAt`    |
| `GET /admin/orders`      | `createdAt`, `code`, `status`, `total`     |

- Une autre valeur : 400 `VALIDATION_ERROR`. La colonne vient de cette liste fermée, jamais du texte
  envoyé tel quel dans la requête SQL.
- `order` sans `sort` : 400. `sort` sans `order` : `asc`, sauf `createdAt`, `lastLocationAt` et
  `total` : `desc`.
- Ordre stable : à valeur égale, le serveur départage par `id`, dans le même sens. Une même page
  rechargée donne donc les mêmes lignes.
- Valeurs vides (`fullName`, `lastLocationAt`) : toujours **à la fin**, quel que soit le sens.
- `status` trie par l'ordre alphabétique du code de l'état ; l'écran ne doit pas y voir l'ordre du
  parcours d'une commande.
- La pagination reste par page : trier puis passer à la page 2 donne bien la suite de la liste
  entière triée, pas la suite des 20 lignes affichées.

## 4. Tests attendus à l'implémentation

Pour chaque route, des tests d'intégration réels (`apps/api/test/*.int.spec.ts`, dans la CI) :

- **Droits** : sans session, 401 ; un client, un restaurateur ou un livreur, 403 ; chaque rôle de
  l'équipe autorisé, 200.
- **B-22** : `support` ne reçoit ni `providerRef` ni `doorTransferClaim` (les clés sont absentes),
  `finance` les reçoit ; l'`id` rendu rembourse bien par `POST /payments/:id/refund` ; l'historique
  suit l'ordre réel des transitions, marqueurs compris.
- **B-21** : les trois écritures d'un même numéro trouvent la commande ; une commande créée à
  23 h 30 heure de N'Djamena est comptée dans **son** jour, pas le lendemain en UTC ; `from > to`
  répond 400.
- **B-98** : chaque colonne dans les deux sens sur plus d'une page ; deux lignes à valeur égale
  gardent leur ordre d'une requête à l'autre ; les valeurs vides restent en fin de liste ; une
  colonne inconnue répond 400.

## 5. Ce qui n'est pas dans ce contrat

- Aucune écriture nouvelle : ces routes lisent, sauf le remboursement, qui existe déjà.
- Pas de recherche sur le nom ou le téléphone du client dans `GET /admin/orders` : le support passe
  par `GET /admin/users`, puis par le panneau du client.
- Pas d'export de liste.
