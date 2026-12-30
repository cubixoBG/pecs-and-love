# 0011 : classement en ligne entre potes avec Supabase

Statut : acceptée. Date : 2026-12-29.

## Contexte
Les potes veulent se comparer : force, séances, semaines d'affilée. Cela demande un serveur, alors que l'[ADR 0002](0002-donnees-locales.md) gardait tout sur le téléphone.

## Décision
- Le téléphone reste la seule source de vérité. Seul un résumé part en ligne : nom, perso, records au développé couché, au squat et au soulevé de terre, séances de la semaine, semaines réussies d'affilée, dernière visite. **Jamais** le poids, les photos, les repas ni le sommeil.
- Un seul groupe : toutes les personnes qui ont l'app. Pas de code ni de mot de passe.
- Nom et perso demandés au premier lancement, sans possibilité de passer : tout le monde doit figurer au classement. L'écran montre ce que les autres voient, et rien ne part avant sa validation. On peut se retirer plus tard dans les paramètres : la ligne est alors effacée du serveur.
- Base Supabase gratuite, en Europe. Les tables sont fermées ; l'app passe seulement par trois fonctions SQL : envoyer, lire le classement, quitter.
- Chaque téléphone tire au sort un identifiant et un secret. Le serveur ne garde que l'empreinte du secret, qui empêche de modifier la ligne d'un autre.
- Sans réseau, l'app montre le dernier classement connu et renvoie le score à la prochaine occasion.

## Options écartées
- **Comptes avec adresse e-mail** : une inscription et des données personnelles de plus, sans utilité entre potes.
- **Groupes avec code** : une étape de plus, alors qu'il n'y a qu'un groupe.
- **Écriture directe dans les tables** : n'importe quel téléphone aurait pu modifier les autres.

## Conséquences
- La clé publique est lisible dans l'app : une personne qui l'extrait peut s'inscrire et voir le classement. Rien de sensible n'y figure.
- Les scores sont déclarés par le téléphone : on peut tricher.
- Un projet Supabase gratuit se met en pause quand il n'est pas utilisé pendant un certain temps. Il faut alors le relancer depuis le site ; l'app continue de marcher sans classement.
- Changer de téléphone sans importer sa sauvegarde crée une deuxième ligne.
