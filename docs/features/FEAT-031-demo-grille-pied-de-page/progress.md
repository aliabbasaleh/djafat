# FEAT-031 — Avancement

| Étape                   | Statut | Date       | Notes                                                                                                 |
| ----------------------- | ------ | ---------- | ----------------------------------------------------------------------------------------------------- |
| Intake                  | fait   | 2026-12-06 | Message de l'utilisateur et capture du pied de page de GitHub ; « continue » sans nouvelles questions |
| Specs                   | fait   | 2026-12-06 | SPEC-031-01 à 03                                                                                      |
| Grill-me                | fait   | 2026-12-06 | Q01 à Q05 hypothèses, rapportées à l'utilisateur                                                      |
| Brief                   | fait   | 2026-12-06 | Épingle SPEC-031-01@1, 02@1, 03@1                                                                     |
| Tests dérivés des specs | fait   | 2026-12-06 | 8 scénarios : 3 reliés à un test, 4 dans la base ou Chrome, 1 à la revue                              |
| Implémentation          | fait   | 2026-12-06 | Données d'essai, grille, accueil, pied de page, quatre pages                                          |
| Vérification visuelle   | fait   | 2026-12-06 | Chrome, 7 tailles (ci-dessous)                                                                        |
| Revue qualité           | fait   | 2026-12-06 | `review.md`                                                                                           |
| PR                      | fait   | 2026-12-06 | `pr.md` ; avec FEAT-029 et FEAT-030                                                                   |

## Intake (2026-12-06)

- Accueil : deux grilles (« Ouverts maintenant », « Fermés pour le moment ») ; à 1366 px, 3 puis 1 ; à 390 px, une
  colonne (`home029.mjs`).
- Données d'essai : images `placehold.co` ; `ensureRestaurant` et `ensureProduct` ne mettent rien à jour.
- Photos : recherche dans le WordPress Photo Directory (CC0) — poulet, frites, bissap, burger, brochettes, jus,
  pizzas, tiramisu, sandwich, shawarma ; planche de choix vérifiée à l'œil.

## Données d'essai (2026-12-06)

Remplissage relancé sur la base de l'environnement privé (`djafat_nav`, remplie par une version d'avant) :
couvertures, logos et photos des quatre restaurants visibles sur `pd.w.org` ; Poisson braisé, Shawarma poulet et Jus
d'orange créés ; Le Palace Fermé garde ses images `placehold.co` (SPEC-031-01-SC01).

## Vérification visuelle (2026-12-06)

Construction de production du site, Chrome (`exec029.mjs`) ; toutes les mesures passent :

- **Accueil × 7 tailles** : une seule grille ; 1, 2, 2, 3, 4, 4, 4 colonnes à 320, 360, 390, 768, 1024, 1366, 1920 ;
  les quatre photos chargées (après défilement, `next/image` les charge à la demande) ; pied de page « Confidentialité
  · Conditions d'utilisation · Accessibilité · À propos · Contact » ; largeur du document = fenêtre.
- **Pages** `/confidentialite`, `/accessibilite`, `/a-propos`, `/contact` à 320, 390 et 1366 : titre, largeur =
  fenêtre.
- **Chez Fatimé** (1366) : toutes les photos de plats chargées.
- Captures : `assets/exec-accueil-ordinateur.png`, `exec-accueil-tablette.png`, `exec-accueil-telephone.png`,
  `exec-contact-telephone.png`, `exec-chez-fatime-ordinateur.png`.

## Décisions

- Q01 à Q05 (`clarifications.md`), rapportées à l'utilisateur avec la livraison.

## Bloquants

- Aucun.

## Dernière vérification

Voir `verification.md`.

## Reste à faire

- Le serveur de démonstration : relancer le remplissage au déploiement (il remplace les images `placehold.co`).
