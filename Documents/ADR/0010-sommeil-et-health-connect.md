# 0010 : sommeil manuel, Health Connect après la V1

Statut : acceptée. Date : 2026-12-29.

## Contexte
Health Connect permettrait de lire le sommeil d'une montre, mais ajoute un module natif et des permissions de santé.

## Décision
- V1 : coucher, lever et qualité saisis à la main. La nuit est rattachée au jour du lever.
- Chaque nuit enregistre sa provenance (`manuel` aujourd'hui), pour distinguer plus tard les données de montre.
- Health Connect n'est **pas** intégré au premier APK.

## Conséquences
- L'ajout de Health Connect demandera un nouvel APK.
- La version 6.0.0 de `react-native-health-connect` exige React Native 0.89, alors que le SDK 58 utilise 0.88. Il faudra une version plus ancienne du module ou un SDK plus récent.
- Une saisie manuelle ne devra jamais être écrasée par la montre sans accord.
