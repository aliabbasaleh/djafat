# feat: version 0.66.0, une seule carte pour se connecter et s'inscrire, sur les quatre portails (FEAT-055)

<!-- Contenu de PR préparé ; rien n'est envoyé sans l'accord de l'utilisateur. -->

## Objectif

Demande de l'utilisateur pendant ses essais : des pages de connexion et d'inscription modernes, sans photo de plat, avec la marque de
DJAFAT seule, et exactement le même dessin sur les quatre portails.

## Avant / après

|                                  | Avant (`main`)                                                                         | Après                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Les quatre portails              | La photo d'un plat sur la moitié de la page, et chacun sa façon de poser le formulaire | La même carte blanche sur le bleu marine de la marque : logo, nom du portail, « Se connecter \| Créer un compte », formulaire |
| Sur un ordinateur                | Deux panneaux                                                                          | La carte au milieu, la route orange d'une livraison derrière                                                                  |
| Sur une tablette et un téléphone | Le formulaire                                                                          | La même carte, sans la route                                                                                                  |
| La page du client                | Le menu et le bas de page du site autour                                               | La carte seule ; le logo ramène à l'accueil                                                                                   |
| Mot de passe oublié, codes       | Un titre sur le site, pas ailleurs                                                     | Les mêmes titres partout, les deux mots de passe côte à côte sur un grand écran                                               |
| Recevoir un code                 | E-mail, WhatsApp, SMS sur le site ; SMS et WhatsApp seulement ailleurs                 | E-mail, WhatsApp, SMS partout                                                                                                 |

## Specs et critères couverts

SPEC-055-01 et SPEC-055-02 (`implemented`) ; les six critères AC01 à AC06. Mises à jour : SPEC-029-01 v5, SPEC-046-01 v6,
SPEC-047-01 v3, SPEC-048-01 v3, SPEC-021-02 v6. Au plan : F-94.

## Changements d'architecture

- `packages/ui/src/auth/` : la page, la carte et le choix, pour le site et les deux consoles. `AuthBrand` est retiré.
- `apps/courier/components/AuthFrame.tsx` : la même carte en React Native ; un essai du navigateur compare les quatre à trois tailles.
- `djafat/connexion.jpg` est retiré : plus rien ne le lit.
- Frontend seulement : rien dans l'API, la base ou le serveur.

## Vérifications exécutées

Sur les constructions de production, avec une base neuve et privée, le 2027-01-02.

| Vérification                                               | Résultat                                                                                                   |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm verify:fast`                                         | réussi : format, specs, hygiène, architecture, lint, types, essais unitaires (24 paquets sur 24)           |
| Tous les essais du navigateur (`scripts/e2e/browser`)      | réussis, 104 sur 104, sur le code de la 0.66.0 ; un échec sans cause connue avant la 0.65.0, voir la revue |
| Les étapes des quatre portails, à 1440, 820, 390 et 320 px | regardées côte à côte ; rien ne dépasse de l'écran                                                         |
| `pnpm check:specs`                                         | aucune erreur ; 225 avertissements, déjà là avant                                                          |

Pas lancé : `verify --full`, `test:int` (rien ne change côté serveur) ; un vrai téléphone, une vraie tablette, un lecteur d'écran.

## Captures

`assets/exec-*.png` : la connexion des quatre portails et l'inscription du client et du livreur, à 1440 et 390 px.

## Risques et limites

- La console admin n'a pas la ligne d'aide WhatsApp des autres portails (décision de SPEC-029-01).
- L'application livreur garde la police du téléphone.
- Un essai de la recherche sur téléphone (SPEC-027-02-SC14) a échoué une fois, puis plus jamais en 280 essais : cause inconnue.
- Application livreur, dans un navigateur : le bouton « suivant » après un retour fait recommencer l'inscription (défaut du routeur, rare).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
