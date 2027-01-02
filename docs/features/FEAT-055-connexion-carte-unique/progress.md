# FEAT-055 — Avancement

| Étape                   | Statut    | Date       | Notes                                                                                    |
| ----------------------- | --------- | ---------- | ---------------------------------------------------------------------------------------- |
| Intake                  | fait      | 2027-01-02 | `feature.md` transcrit des messages de l'utilisateur ; deux captures « actuel »          |
| Maquette                | fait      | 2027-01-02 | essayée par l'utilisateur, qui a choisi le fond, la page du client et le bouton WhatsApp |
| Specs                   | fait      | 2027-01-02 | SPEC-055-01 et SPEC-055-02 ; quatre specs déjà livrées mises à jour                      |
| Grill-me                | fait      | 2027-01-02 | Q01 à Q03 tranchées par l'utilisateur ; Q04 à Q08 hypothèses ; aucune ouverte            |
| Brief                   | fait      | 2027-01-02 | `brief.md`                                                                               |
| Tests dérivés des specs | fait      | 2027-01-02 | composants, unité, navigateur                                                            |
| Implémentation          | fait      | 2027-01-02 | le kit, le site, les deux consoles, l'application livreur                                |
| Revue qualité           | fait      | 2027-01-02 | `review.md`                                                                              |
| PR                      | à envoyer |            | `pr.md` ; attend l'accord de l'utilisateur                                               |

## Décisions

- L'utilisateur, le 2027-01-02 : plus de photo de plat ; une carte au milieu de la page ; le fond bleu marine (Q01) ; la page du client
  sans le menu du site (Q02) ; WhatsApp gardé en gris (Q03) ; seulement la connexion et l'inscription.
- L'utilisateur, le 2027-01-02, devant la connexion du livreur : le code par e-mail aussi, sur les trois applications d'équipe (Q09).
- Branche locale `feat/connexion-carte-unique`.

## Bloquants

- Aucun.

## Dernière vérification

Sur les constructions de production, avec une base neuve et privée, le 2027-01-02.

| Vérification                                               | Résultat                                                                                                   |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm verify:fast`                                         | réussi : format, specs, hygiène, architecture, lint, types, essais unitaires (24 paquets sur 24)           |
| Tous les essais du navigateur (`scripts/e2e/browser`)      | réussis, 104 sur 104, sur le code de la 0.66.0 ; un échec sans cause connue avant la 0.65.0, voir la revue |
| Les étapes des quatre portails, à 1440, 820, 390 et 320 px | regardées côte à côte ; rien ne dépasse de l'écran                                                         |
| `pnpm check:specs`                                         | aucune erreur ; 225 avertissements, déjà là avant                                                          |

## Reste à faire

- L'utilisateur essaie les huit pages, puis dit si on envoie.
