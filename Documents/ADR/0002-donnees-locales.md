# 0002 : données locales dans SQLite, sans serveur

Statut : acceptée, complétée par l'[ADR 0011](0011-coin-potes.md) pour le classement. Date : 2026-12-29.

## Contexte
L'app doit marcher sans réseau à la salle. Chacun a ses propres données, dont certaines sensibles (corps, photos). Les historiques et courbes demandent de vraies requêtes.

## Décision
- Base `expo-sqlite` sur le téléphone, seule source de vérité. Requêtes SQL directes, sans ORM.
- Photos en fichiers dans le stockage privé de l'app ; la base ne garde que leur chemin.
- Schéma versionné avec `PRAGMA user_version`, migrations jouées au démarrage dans une transaction.
- **Migrations additives** : on ajoute des tables ou des colonnes, sans en supprimer ni en renommer. Un retour à une version précédente du code reste ainsi possible.
- Chaque série validée est écrite immédiatement : fermer l'app en pleine séance ne perd rien.
- Un champ facultatif non rempli vaut `NULL`, jamais `0`.

## Options écartées
- **Synchronisation cloud** : comptes, serveur et conflits à gérer pour un petit groupe.
- **Cloud seul** : inutilisable sans réseau.
- **AsyncStorage** : peu adapté aux historiques et aux statistiques.

## Conséquences
- Aucun coût de serveur ni compte à créer.
- La sauvegarde est de notre responsabilité ([ADR 0003](0003-sauvegarde.md)).
- Le même compte ne se retrouve pas sur deux téléphones.
