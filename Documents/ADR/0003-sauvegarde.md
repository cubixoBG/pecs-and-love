# 0003 : export manuel et sauvegarde automatique Android

Statut : acceptée. Date : 2026-12-29.

## Contexte
Sans serveur, un téléphone perdu ou une app désinstallée efface tout.

## Décision
- **Export manuel** depuis les paramètres, vers l'emplacement ou l'app choisis par l'utilisateur. Le fichier porte un numéro de version de format.
- **Photos** : case décochée par défaut, avec une mention rappelant que le fichier contiendra des photos privées.
- **Import** : le fichier est vérifié en entier avant de toucher aux données. Il remplace tout, après confirmation. Pas de fusion.
- **Sauvegarde Android** activée, photos exclues par des règles de sauvegarde ajoutées avec un config plugin.
- Pas de rappel d'export : l'utilisateur n'en veut pas.

## Conséquences
- La sauvegarde Android est limitée à 25 Mo par app et dépend des réglages du téléphone. C'est un filet, pas une garantie.
- Sans la case cochée, les photos sont perdues avec le téléphone. L'écran d'export doit le dire.
- Le fichier d'export n'est pas chiffré.
- La restauration Android est à tester réellement avant la fin de la V1.
