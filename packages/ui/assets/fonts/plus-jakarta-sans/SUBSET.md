# Plus Jakarta Sans — version réduite (FEAT-038)

`PlusJakartaSans-Variable-latin.woff2` (37 484 octets) est tirée de `PlusJakartaSans-Variable.woff2` (60 612 octets,
FEAT-025) : mêmes graisses (axe `wght` 200 à 800), même dessin, 338 caractères sur 721 — latin de base, latin-1 (tous les
accents du français), latin étendu A (noms d'autres langues), Ə ə, ponctuation (« » ’ – — … espace fine insécable),
€ ™ −. Un caractère absent (arabe, lettres à crochet) s'affiche dans la police du téléphone, comme avec le fichier
complet, qui ne les a pas non plus. Le site et la console restaurant la chargent ; la console admin garde le fichier
complet pour l'instant.

Licence : SIL Open Font License 1.1 (`OFL.txt`), sans nom réservé — une version modifiée garde la licence.

Pour la refaire (fontTools 4.60.1, `pip install "fonttools[woff]==4.60.1" brotli`) :

```sh
pyftsubset PlusJakartaSans-Variable.woff2 \
  --unicodes="U+0020-007E,U+00A0-00FF,U+0100-017F,U+018F,U+0192,U+01DD,U+0218-021B,U+0259,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2039-203A,U+202F,U+20AC,U+2122,U+2212" \
  --layout-features='*' --flavor=woff2 --output-file=PlusJakartaSans-Variable-latin.woff2
```
