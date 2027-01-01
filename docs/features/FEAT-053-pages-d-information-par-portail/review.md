# FEAT-053 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

Sur les constructions de production, avec une base neuve et privée, entre le 2027-01-01 et le 2027-01-02.

| Vérification                                            | Résultat                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm verify:fast`                                      | réussi : format, specs, hygiène, architecture, lint, types, essais unitaires (24 paquets sur 24) |
| Essais de composants du site et du kit                  | réussis, 82 sur 82 et 5 sur 5                                                                    |
| Tous les essais du navigateur (`scripts/e2e/browser`)   | réussis, 94 sur 94, aucun sauté                                                                  |
| Débordement, 12 pages à huit largeurs, de 320 à 1920 px | aucun ; « Contact » et « Support » remesurés avec les numéros officiels                          |
| `pnpm check:specs`                                      | aucune erreur ; 225 avertissements, déjà là avant                                                |
| `pnpm check:audit`                                      | aucune erreur ; 79 avis déjà dans la baseline                                                    |

Pas lancé : `verify --full`, `test:int` (rien ne change côté serveur) ; un vrai téléphone, une vraie tablette, un lecteur d'écran.

## 2. Constats de revue

| #   | Sévérité         | Emplacement                                  | Constat                                                                                                                                                                                                                                       |
| --- | ---------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | majeur (ouvert)  | les neuf textes                              | Aucun n'est relu par un juriste, et la mention qui le disait est partie, à la demande de l'utilisateur. F-03 et A-08 restent ouverts et bloquent le pilote.                                                                                   |
| 2   | mineur (corrigé) | `packages/ui/src/reading/Reading.module.css` | Le haut de page changeait de hauteur avec la date de la version : d'une page à l'autre, les cartes bougeaient. La date est maintenant à droite de la phrase ; un essai du navigateur compare les places.                                      |
| 3   | mineur (corrigé) | `apps/courier/components/LegalScreen.tsx`    | Sur un grand écran, les deux colonnes n'avaient pas la même longueur. La coupure se calcule sur la longueur des articles.                                                                                                                     |
| 4   | mineur (corrigé) | `apps/restaurant/src/app/privacy/page.tsx`   | Un titre était le même dans les deux textes du restaurant. Renommé.                                                                                                                                                                           |
| 5   | note             | `apps/restaurant/next.config.mjs`            | Sur un poste, `next build` garde en cache le kit lu par `node_modules` : après un changement du kit, la console peut montrer l'ancien. Effacer `apps/restaurant/.next` suffit. La CI et le serveur construisent sans ce cache. Déjà là avant. |
| 6   | note             | `apps/web/src/app/a-propos/page.tsx`         | Les mots de la mission, de la vision et des valeurs sont de l'agent, à confirmer (Q10).                                                                                                                                                       |
| 7   | note             | `apps/mobile`                                | L'application client ouvre les pages du site dans le navigateur, comme avant.                                                                                                                                                                 |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; les messages de l'utilisateur relus phrase par phrase.
- **Régressions** : tous les essais du navigateur, sur les constructions de production ; les six specs changées le disent.
- **Dépendances** : rien d'ajouté ; `packages/ui` garde le dessin, chaque application garde ses textes ; aucune baseline changée.
- **Sécurité** : des pages publiques et statiques ; les liens vers un autre onglet portent `rel="noopener"` ; aucune donnée lue.
- **Accessibilité** : un titre de niveau 1, pas de saut ; le sommaire est une navigation nommée ; les icônes sont cachées aux
  lecteurs d'écran ; 44 px pour chaque lien du sommaire.
- **Exactitude des textes** : ils ne disent que ce que le service fait ; « au cas par cas » là où DJAFAT n'a pas décidé (A-15 à A-17).

## 3. Verdict

Prêt pour les essais de l'utilisateur, puis pour une PR. Une relecture par quelqu'un d'autre reste utile, et celle d'un juriste reste
obligatoire avant l'ouverture.
