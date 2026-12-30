# 0004 : mises à jour à distance avec EAS Update

Statut : acceptée. Date : 2026-12-29.

## Contexte
Il faut envoyer du code sans faire réinstaller un APK. Une mise à jour à distance remplace le JavaScript et les images, mais pas le code natif contenu dans l'APK.

## Décision
- **EAS Update** avec `expo-updates`. APK construits par EAS Build.
- Deux canaux : `preview` pour tester, `production` pour les potes. On publie sur `preview` d'abord.
- `runtimeVersion` avec la politique **`fingerprint`** : une mise à jour n'atteint que les APK dont la partie native est identique.
- Téléchargement en arrière-plan, puis bandeau « Mise à jour prête, redémarrer ». Sans action, elle s'applique au prochain lancement.
- Le bandeau est masqué pendant une séance. Les nouveautés s'affichent après le redémarrage.
- Le premier APK embarque **tous les modules natifs de la V1** : SQLite, notifications, caméra, sélecteur d'images, fichiers, partage, SVG, capture d'écran.

## Quand faut-il un nouvel APK ?

| Changement | À distance | Nouvel APK |
|---|---|---|
| Écran, texte, correction, calcul, illustration | Oui | |
| Nouvelle table ou colonne SQLite | Oui | |
| Nouveau module natif, permission, icône de l'app, SDK | | Oui |

## Options écartées
- **Politique `appVersion`** : un oubli de changement de version enverrait du code incompatible avec l'APK installé.
- **Serveur maison** : hébergement et maintenance sans bénéfice à cette échelle.
- **Application silencieuse** : l'utilisateur veut un message.

## Conséquences
- L'offre gratuite suffit : 15 builds Android par mois et mises à jour pour 1 000 utilisateurs actifs par mois (tarifs du 2026-12-29).
- `fingerprint` peut demander un APK de plus que nécessaire. On préfère cela à une app cassée.
- Un nouvel APK s'installe par-dessus l'ancien, sans perte de données, seulement s'il a **la même signature et le même identifiant**. La clé de signature est gérée par EAS, avec une copie gardée hors du dépôt.

## Sources
- [Versions de runtime](https://docs.expo.dev/eas-update/runtime-versions/)
- [Tarifs Expo](https://expo.dev/pricing)
