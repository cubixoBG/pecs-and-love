# 0007 : catalogue d'exercices et silhouettes SVG

Statut : acceptée. Date : 2026-12-29.

## Contexte
L'utilisateur veut un catalogue, ses propres exercices et des images créées pour l'app, sans problème de licence.

## Décision
- Catalogue français livré dans l'app. Chaque exercice a un identifiant stable, un type, un matériel, des muscles principaux et secondaires.
- **Une seule silhouette SVG**, de face et de dos, découpée par muscle. Chaque exercice colore ses muscles : turquoise plein pour les principaux, atténué pour les secondaires.
- Les exercices ajoutés par l'utilisateur ont leur illustration automatiquement, en choisissant les muscles.
- Affichage avec `react-native-svg`.
- Le type d'exercice décide des champs : poids et répétitions, répétitions et lest, durée et distance, ou intervalles.

## Options écartées
- **Un dessin de mouvement par exercice** : long à produire, et une posture mal dessinée peut induire en erreur.
- **Banque d'images existante** : licences à vérifier et app plus lourde.

## Conséquences
- Tout le catalogue est illustré avec un seul dessin à soigner.
- L'image montre les muscles, pas l'exécution. Une courte consigne écrite complète la fiche.
- Un identifiant du catalogue n'est jamais supprimé ni réutilisé : l'historique et les QR codes en dépendent.
