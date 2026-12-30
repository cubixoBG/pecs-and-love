# Feuille de route

La V1 contient toutes les fonctionnalités du [contexte](context.md), construites par étapes. Chaque étape se teste sur le téléphone. La V1 est finie quand les huit sont validées.

Tous les modules natifs prévus sont intégrés au premier APK. Les étapes suivantes devraient ainsi arriver en mise à jour à distance ([ADR 0004](ADR/0004-mises-a-jour-a-distance.md)).

| # | Étape | Validée quand |
|---|---|---|
| 0 | **Socle** : projet Expo, navigation, thème, base de données, APK, mises à jour | L'APK est installé et un changement de texte arrive à distance avec le bandeau « Mise à jour prête » |
| 1 | **Programme et séance** : catalogue, illustrations, saisie du programme, séries, supersets, chronos, export et import | Une vraie séance est enregistrée en mode avion ; l'alerte de repos sonne écran éteint ; un export se réimporte sans perte |
| 2 | **Planning et rappels** : semaine, décalage, séance oubliée, notifications | Les deux modes de décalage sont testés pour les jours fixes et la rotation ; chaque rappel se désactive seul |
| 3 | **Progression** : historique, records, 1RM, suggestion, courbes | Les calculs sont couverts par des tests |
| 4 | **Nutrition** : eau, repas, favoris, scan, cheat meals, objectifs | Un repas sans aucun chiffre s'enregistre ; un produit déjà scanné se retrouve hors ligne |
| 5 | **Corps et sommeil** : poids, mensurations, photos, sommeil, compléments | L'export contient les photos seulement si la case est cochée |
| 6 | **Motivation** : streak, badges, bilan de la semaine | Une séance décalée dans la semaine compte bien |
| 7 | **Partage** : QR, fichier, image de fin de séance | Un deuxième téléphone importe un programme entier, puis une seule séance |

L'export arrive dès l'étape 1, car de vraies données existent à partir de là.

**Après la V1** : Health Connect, qui demandera un nouvel APK.

## Tests

`node --test "tests/*.test.ts"` lance les tests des règles et de la base, sans téléphone. Ajouter un script dans `package.json` peut changer l’empreinte et bloquer les mises à jour à distance : vérifier avec `npx expo-updates runtimeversion:resolve --platform android`.
