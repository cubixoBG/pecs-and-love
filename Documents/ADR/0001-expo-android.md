# 0001 : Expo, TypeScript et Android uniquement

Statut : acceptée. Date : 2026-12-29.

## Contexte
L'app doit être faite avec Expo, pour un petit groupe équipé d'Android. L'APK est partagé directement, hors Play Store.

## Décision
- Expo SDK 58 (React Native 0.88), TypeScript strict, navigation avec Expo Router.
- Seul Android est construit et testé.
- Développement avec un development build plutôt qu'Expo Go, pour tester les vrais modules natifs.
- Versions des modules choisies par `npx expo install`.

## Options écartées
- **Android et iOS** : compte Apple payant, et aucun besoin aujourd'hui.
- **SDK 59** : encore publié sous l'étiquette `next` sur npm à cette date.

## Conséquences
- On peut utiliser des fonctions propres à Android sans prévoir d'équivalent iOS.
- Une montée de SDK demande un nouvel APK.
