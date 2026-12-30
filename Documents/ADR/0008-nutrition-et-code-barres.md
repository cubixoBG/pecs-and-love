# 0008 : saisie des repas libre et Open Food Facts

Statut : acceptée. Date : 2026-12-29.

## Contexte
Le suivi couvre toutes les macros, mais rien ne doit être obligatoire. Le scan est un raccourci, pas un passage imposé.

## Décision
- Calories, protéines, glucides, lipides et quantité sont tous facultatifs.
- Si un repas du jour n'a pas de valeur, le total est affiché comme partiel.
- Quatre façons d'ajouter : aliments d'une table embarquée (Ciqual 2025 de l'Anses, CC BY 4.0), saisie libre, favori, scan.
- Scan avec `expo-camera`, puis lecture du produit sur **Open Food Facts**.
- Chaque produit trouvé est gardé en local : il marche ensuite hors ligne et peut être corrigé.
- Produit introuvable ou pas de réseau : la saisie manuelle s'ouvre, avec le code-barres conservé.
- Un repas garde une copie de ses valeurs. Corriger un produit ne change pas le passé.
- Cheat meal : une étiquette sur le repas, et un quota par semaine. Le dépasser est permis et affiché sans message culpabilisant.

## Règles d'Open Food Facts
- 15 lectures de produit par minute et par adresse IP : largement suffisant.
- 10 recherches par minute, et recherche pendant la frappe déconseillée : pas de recherche en ligne par nom en V1.
- Un `User-Agent` avec nom, version et contact est demandé. **Utiliser une adresse dédiée**, pas une adresse personnelle.
- Données sous licence ODbL : mentionner Open Food Facts dans l'app.

## Conséquences
- Les données viennent de contributeurs et peuvent être fausses : elles sont montrées avant d'être enregistrées.
- Seul le code-barres part vers ce service, jamais les repas ni le profil.

## Source
- [Documentation de l'API Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/)
