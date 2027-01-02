# FEAT-055 — Revue qualité

<!-- Pas de sous-agent dans cette session : la revue est celle de l'auteur du code, une limite dite au verdict. -->

## 1. Résultats déterministes

Sur les constructions de production, avec une base neuve et privée, le 2027-01-02.

| Vérification                                               | Résultat                                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm verify:fast`                                         | réussi : format, specs, hygiène, architecture, lint, types, essais unitaires (24 paquets sur 24)  |
| Tous les essais du navigateur (`scripts/e2e/browser`)      | réussis, 101 sur 101, sur le code final ; une exécution juste avant avait un échec, voir la revue |
| Les étapes des quatre portails, à 1440, 820, 390 et 320 px | regardées côte à côte ; rien ne dépasse de l'écran                                                |
| `pnpm check:specs`                                         | aucune erreur ; 225 avertissements, déjà là avant                                                 |

Pas lancé : `verify --full`, `test:int` (rien ne change côté serveur) ; un vrai téléphone, une vraie tablette, un lecteur d'écran.

## 2. Constats de revue

| #   | Sévérité                 | Emplacement                                | Constat                                                                                                                                                                                                                                                                                                                                                                                |
| --- | ------------------------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | majeur (corrigé)         | `apps/web/src/app/compte/page.tsx`         | Sur un réseau lent, la page du client restait blanche jusqu'aux scripts. La carte et le logo s'affichent maintenant avant eux ; un essai du navigateur le garde.                                                                                                                                                                                                                       |
| 2   | mineur (corrigé)         | `apps/courier/components/AuthFrame.tsx`    | « Se connecter » et « Créer un compte » n'avaient pas d'adresse dans l'application livreur. Ce sont de vrais liens.                                                                                                                                                                                                                                                                    |
| 3   | mineur (corrigé)         | connexions des consoles et du livreur      | Les étapes suivantes n'avaient pas de titre, celles du site en avaient un. Les mêmes titres partout (`LOGIN_STEP_TITLES`).                                                                                                                                                                                                                                                             |
| 4   | mineur (corrigé)         | `packages/ui/src/form/Form.module.css`     | Un second cadre entourait les six cases du code, en plus de la case en cours. Déjà là avant.                                                                                                                                                                                                                                                                                           |
| 5   | mineur (corrigé)         | `Auth.module.css`, `AuthFrame.tsx`         | À 320 px, « Créer un compte » était à l'étroit dans le choix.                                                                                                                                                                                                                                                                                                                          |
| 6   | note (ouvert)            | `home-and-list.spec.mjs`, SPEC-027-02-SC14 | Sur l'accueil d'un téléphone, quand les scripts arrivent pendant la frappe, la fenêtre « Rechercher » ne s'est pas ouverte, une fois. Pas revu en 280 essais, dont 60 au processeur ralenti, ni dans l'exécution complète suivante. Cause inconnue : ce code est sur `main` depuis la 0.60.0, mais cette branche enveloppe la barre du site, donc rien n'écarte tout à fait son effet. |
| 7   | note                     | `apps/admin`                               | Pas de ligne d'aide WhatsApp : décision de SPEC-029-01 R4 (Q05).                                                                                                                                                                                                                                                                                                                       |
| 8   | note                     | `apps/courier`                             | La police reste celle du téléphone (Q07).                                                                                                                                                                                                                                                                                                                                              |
| 9   | majeur (corrigé, 0.65.1) | `apps/courier/components/AuthFrame.tsx`    | Dans un navigateur, passer de la connexion à l'inscription rechargeait toute la page : l'appui posé sur `Link` remplaçait celui du routeur. Envoyé dans la 0.65.0, vu en mesurant la route. Un essai le garde maintenant (`auth-card.spec.mjs`).                                                                                                                                       |
| 10  | mineur (corrigé, 0.65.1) | `apps/courier/components/AuthFrame.tsx`    | La route orange apparaissait d'un coup ; elle se dessine comme sur les autres portails.                                                                                                                                                                                                                                                                                                |
| 11  | mineur (corrigé, 0.65.2) | `apps/courier/app/(auth)/_layout.tsx`      | Inscription du livreur ouverte par son adresse, étape 2 : après « Lire les conditions », le retour du navigateur ramenait à l'étape 1, vide. Le routeur notait la première page avant que ses écrans existent ; elle est notée de nouveau, complète. Un essai le garde (SC08).                                                                                                         |
| 12  | note (ouvert)            | expo-router                                | Retour, puis « suivant », puis retour : l'inscription recommence. Le routeur écrase la page suivante dans son historique. Rare ; pas de correctif posé sur la bibliothèque.                                                                                                                                                                                                            |

Axes couverts :

- **Exactitude** : chaque scénario relu contre son essai ; les messages de l'utilisateur relus phrase par phrase.
- **Régressions** : tous les essais du navigateur ; ce que font les formulaires n'a pas changé.
- **Dépendances** : rien d'ajouté ; aucune baseline changée. Le dessin est dans `packages/ui`, et une seconde fois dans
  l'application livreur (React Native) : `auth-card.spec.mjs` compare les deux.
- **Sécurité** : aucun appel, aucune session, aucun droit ne change.
- **Accessibilité** : un titre de niveau 1, celui de l'étape au niveau 2 ; le choix fait est dit ; 44 px au moins ; la route est
  cachée aux lecteurs d'écran ; rien ne glisse si l'appareil demande moins d'animations.

## 3. Verdict

Prêt pour les essais de l'utilisateur, puis pour une PR. Une relecture par quelqu'un d'autre reste utile.
