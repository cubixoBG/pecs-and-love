# 0006 : modèle du planning et du décalage

Statut : acceptée. Date : 2026-12-29.

## Contexte
Un programme est en jours fixes ou en rotation. Une séance peut être décalée seule ou avec toutes les suivantes. Modifier un programme ne doit pas changer l'historique.

## Décision
Trois notions séparées :

| Notion | Rôle |
|---|---|
| **Modèle de séance** | Ce qui est prévu : exercices, séries, repos |
| **Séance planifiée** | Un modèle à une date, avec un statut : prévue, faite, sautée |
| **Séance réalisée** | Ce qui a été fait, avec sa propre copie des noms et objectifs |

- Les séances planifiées sont enregistrées pour les 4 semaines à venir et complétées à l'ouverture de l'app.
- Une séance décalée garde sa date d'origine.
- Modifier le programme régénère seulement les séances futures encore prévues et non décalées.

**Bouger seulement celle-ci** : sa date change. Deux séances le même jour sont permises, avec un avertissement.

**Pousser les suivantes**
- *Jours fixes* : les séances prévues de la semaine glissent du même nombre de jours. Lundi, le planning normal reprend. Pour toute séance qui dépasse dimanche, l'app propose de l'annuler ou de la garder la semaine suivante.
- *Rotation* : chaque séance passe au jour d'entraînement disponible suivant, dans le même ordre, sans limite de semaine. Si un trou dans le planning absorbe le décalage, les suivantes ne bougent pas.

**Séance oubliée** : au lancement, l'app propose de la faire aujourd'hui, de la décaler ou de la sauter. S'il y en a plusieurs, une seule carte les regroupe en haut de l'accueil. Après 7 jours, elles sont marquées sautées. En rotation, une séance sautée n'est pas reproposée : on passe à la suivante.

**Dates** : jour local au format `AAAA-MM-JJ`, sans heure ni fuseau, pour éviter les décalages d'un jour.

## Options écartées
- **Tout calculer à la volée** : les décalages deviendraient une pile d'exceptions difficile à relire.
- **Pousser définitivement les jours fixes** : refusé par l'utilisateur.

## Conséquences
- La logique est écrite en fonctions pures, testées sans téléphone : débordement du dimanche, changement d'année, deux séances le même jour.
