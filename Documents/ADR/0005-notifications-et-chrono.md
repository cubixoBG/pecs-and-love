# 0005 : rappels et chrono avec des notifications locales

Statut : acceptée, à valider sur un vrai téléphone à l'étape 1. Date : 2026-12-29.

## Contexte
Android suspend le JavaScript quand l'écran est éteint : un simple `setInterval` ne peut pas sonner à la fin du repos. Certains constructeurs retardent aussi les alarmes ordinaires.

## Décision
`expo-notifications`, en local uniquement, sans serveur push.

**Chrono**
- On enregistre l'**heure de fin** ; le temps restant est recalculé à l'affichage. Il reste donc juste après une mise en veille.
- La fin est programmée comme notification avec `delivery: 'alarmClock'`, le mode qu'Android ne retarde pas pour économiser la batterie.
- Modifier, passer ou arrêter le repos annule et reprogramme cette notification.
- Pour les intervalles, l'écran reste allumé pendant l'exercice.

**Rappels**
- Mode de livraison par défaut : quelques minutes d'écart sont acceptables.
- Programmés sur 14 jours glissants, puis recalculés à l'ouverture de l'app et à chaque changement utile (séance décalée ou faite, réglage modifié).
- Un canal Android par type de rappel, et un interrupteur par type dans l'app, tous activés au départ.
- L'alerte du chrono a son propre interrupteur.

**Permissions**
- Notifications : demandées avec une explication, pas dès l'ouverture.
- Alarmes exactes : `USE_EXACT_ALARM` pour Android 13 et plus, `SCHEDULE_EXACT_ALARM` pour Android 12.

## Options écartées
- **Service au premier plan avec une autre librairie** : une dépendance native de plus alors que `alarmClock` couvre le besoin. C'est le plan B si les tests échouent.
- **Notifications push** : demandent un serveur et du réseau.

## Conséquences
- Une icône de réveil apparaît dans la barre d'état pendant le repos. C'est imposé par Android.
- Après 14 jours sans ouvrir l'app, les rappels s'arrêtent.
- `USE_EXACT_ALARM` est encadrée par le Play Store : à revoir en cas de publication.
- À tester : mode silencieux, Ne pas déranger, économie de batterie, et les téléphones des potes.

## Source
- [Documentation expo-notifications, SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/)
