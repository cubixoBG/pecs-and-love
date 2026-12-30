# Pecs & Love : contexte du projet

Dernière mise à jour : 29 décembre 2026. État : étapes 0 à 7, design, minuteur et coin potes validés sur téléphone.

## Le projet

Pecs & Love est une application Android, en français, pour gérer ses séances de sport et tout ce qui va avec : planning, chrono, charges, repas, eau, sommeil et suivi du corps.

- **Utilisateurs** : le créateur du projet et quelques potes. Pas de publication sur le Play Store.
- **Identifiant Android** : `com.pecsandlove.app`, définitif.
- **Installation** : un APK partagé, puis des mises à jour à distance sans réinstaller.
- **Données** : tout est sur le téléphone, sauf le résumé du coin potes pour les personnes qui l'acceptent ([ADR 0011](ADR/0011-coin-potes.md)).
- **Contrainte forte** : tout doit marcher sans réseau, sauf le scan d'un nouveau produit, les mises à jour et l'actualisation du classement.

Les choix techniques et leurs raisons sont dans les [ADR](ADR/README.md). Le découpage du travail est dans la [feuille de route](roadmap.md).

## Ce que fait la V1

### Programme et planning
- Au premier lancement, chacun saisit son programme à la main, ou importe celui d'un pote.
- Chaque programme choisit son mode :
  - **jours fixes** : une séance attachée à un jour de la semaine ;
  - **rotation** : A, B, C... placées dans l'ordre sur les jours d'entraînement choisis.
- Quatre types d'entraînement : musculation, cardio, poids du corps, HIIT et circuits.
- Vue planning à la semaine.
- **Décaler une séance** : l'app demande à chaque fois s'il faut bouger seulement celle-ci ou pousser toutes les suivantes.
- **Séance oubliée** : au lancement suivant, l'app propose de la faire aujourd'hui, de la décaler ou de la sauter.

### Pendant la séance
- Poids et répétitions de la dernière fois préremplis.
- Pour chaque série : type (échauffement, normale, dropset, échec), ressenti sur 10 (RPE) et note libre. Ces champs sont facultatifs.
- Supersets : deux exercices enchaînés avec un seul repos.
- Chronos :
  - repos lancé à la validation d'une série, durée réglable par exercice en minutes et secondes, boutons +15 s et -15 s ;
  - intervalles pour Tabata, EMOM et AMRAP ;
  - chronomètre libre ;
  - minuteur : à zéro, vibration et notification, même app fermée ;
  - un chrono lancé continue quand on change d'écran, dans une bulle déplaçable.
- Alerte sonore et vibration en fin de repos, même écran éteint. Désactivable.

### Exercices et progression
- Catalogue en français, plus les exercices ajoutés par l'utilisateur.
- Illustration de chaque exercice : silhouette avec les muscles travaillés colorés.
- Records détectés automatiquement et charge maximale estimée (1RM).
- Suggestion de charge, par exemple +2,5 kg quand toutes les répétitions prévues ont été faites.

### Nutrition
- Calories, protéines, glucides et lipides. **Aucun champ n'est obligatoire** : on peut noter seulement les protéines, ou juste le nom du repas.
- Aliments à choisir dans une table embarquée de 438 aliments et plats (Ciqual 2025 de l'Anses), en portions ou en grammes. Le total du repas se calcule en direct. C'est une estimation.
- Repas favoris réutilisables, avec leurs aliments.
- Scan de code-barres facultatif.
- Cheat meals : quota par semaine avec compteur.
- Eau : gorgée, verre, bouteille et gourde en un appui, à contenance réglable.
- Compléments à cocher chaque jour (créatine, whey, vitamines...).
- Objectifs quotidiens calculés à partir du profil, puis modifiables.

### Corps et sommeil
- Poids avec moyenne sur 7 jours, mensurations, photos avant/après comparées côte à côte.
- Photos sans verrou particulier : celui du téléphone suffit.
- Sommeil saisi à la main : coucher, lever, qualité.

### Motivation et partage
- Streak : une semaine compte quand le nombre de séances visé est atteint. Chacun fixe ce nombre.
- Badges et bilan de la semaine.
- Partage par QR code ou fichier : programme entier, ou seulement les séances choisies.
- Image récap de fin de séance à envoyer aux potes.

### Coin potes
- Un classement unique pour toutes les personnes qui ont l'app : force, séances de la semaine, semaines d'affilée. Podium pour les trois premières places.
- Au premier lancement, chacun choisit un nom et un perso parmi 12. L'écran est obligatoire et montre ce que les autres verront.
- **Force**, affichée en premier : charge la plus lourde réellement soulevée au développé couché, au squat et au soulevé de terre, à la barre. Record de toujours, sans les échauffements.
- Remise à zéro des séances chaque lundi.
- « Vu hier » : dernière visite de chacun.
- Se retirer efface ses données du serveur.

### Rappels
Séance du jour, eau, compléments restant à prendre, repas et protéines, coucher, pesée. **Tous activés par défaut, chacun désactivable dans les paramètres.** Le rappel de séance a deux boutons : « C'est parti » et « Décaler ».

### Écran d'accueil
La séance du jour en grand, puis les jauges : eau, protéines, calories, sommeil, compléments.

### Sauvegarde
Export et import manuels d'un fichier. Une case, décochée par défaut, ajoute les photos. La sauvegarde automatique d'Android est active, sans les photos.

## Identité visuelle

| Élément | Valeur |
|---|---|
| Thème | Sombre uniquement |
| Fond / cartes | `#0B1113` / `#131D20` |
| Accent | Turquoise `#2DE2C5`, avec texte foncé par-dessus |
| Fête | Abricot `#FFB067`, réservé au streak, aux records, aux badges et aux cheat meals |
| Polices | Bricolage Grotesque pour les titres, Figtree pour le reste |
| Icônes | Dessinées pour l’app dans `src/dessins/traces.ts`. Pas d’émoji |
| Animations | Courtes, réduites si le téléphone le demande |
| Texte / secondaire | `#EFF6F5` / `#9DB0B2` |
| Logo | Cœur turquoise traversé par une barre d'haltère (`assets/logo.svg`) |

Pendant une séance : gros chiffres, gros boutons, utilisable à une main.

## Règles métier

| Sujet | Règle |
|---|---|
| Décaler, jours fixes | « Pousser » décale jusqu'à dimanche. Le planning normal reprend lundi. Une séance qui déborde est proposée à l'annulation. |
| Décaler, rotation | « Pousser » fait glisser la suite sur les prochains jours d'entraînement. L'ordre ne change pas. |
| Semaine | Du lundi au dimanche. |
| 1RM | Formule d'Epley : `poids × (1 + reps / 30)`, ou le poids lui-même pour 1 répétition. Ignorée au-delà de 12 répétitions, car trop imprécise. |
| Poids moyen (Suivi) | Moyenne par répétition : `total (poids × reps) / total des reps`. Sans les échauffements, les séries sans poids ni les exercices au poids du corps. |
| Séance oubliée | Proposée pendant 7 jours sur l'accueil, puis marquée sautée. |
| Séance faite en avance | Remplace la prochaine prévue du même type : avant dimanche en jours fixes, sous 7 jours en rotation. |
| Records | Max estimé, poids, reps, lest, durée ou distance selon l'exercice. Les séries d'échauffement ne comptent pas. La première valeur notée n'est pas un record. |
| Suggestion de charge | +2,5 kg sur la charge la plus lourde, proposée si toutes les séries prévues ont été faites et que les normales atteignent l'objectif. Exercices avec charge seulement. Jamais appliquée sans validation. |
| Objectifs | Calories par Mifflin-St Jeor et niveau d'activité. Point de départ : 1,8 g de protéines et 35 ml d'eau par kg. Présentés comme des estimations, pas un avis médical. |
| Champ vide | Un champ non rempli reste vide : il n'est jamais compté ni affiché comme un zéro saisi. |

Le calcul des calories demande aussi le sexe, la taille, l'âge et le poids. L'utilisateur peut refuser et saisir ses objectifs directement.

## Hors V1

- **Version suivante** : sommeil récupéré d'une montre par Health Connect.
- **Proposés mais non retenus** : calcul des disques, humeur et courbatures, widget Android, rappel mensuel d'export, verrou des photos.
- **Exclus** : iOS, compte en ligne, synchronisation des données entre téléphones, thème clair.

## Idées en réserve

À discuter après la V1, rien n'est décidé :
- séance express, qui raccourcit la séance du jour selon le temps disponible ;
- exercice de remplacement quand une machine est prise ;
- échauffement calculé à partir de la charge de travail ;
- semaine allégée proposée après plusieurs semaines de progression ;
- volume par muscle affiché sur la silhouette ;
- annonces vocales du chrono ;
- liste de courses à partir des repas favoris ;
- mode vacances, qui met rappels et streak en pause.
