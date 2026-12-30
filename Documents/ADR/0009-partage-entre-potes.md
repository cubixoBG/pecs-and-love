# 0009 : partage par QR code, fichier et image

Statut : acceptée. Date : 2026-12-29.

## Contexte
Les potes veulent s'échanger des programmes sans serveur, en entier ou en partie.

## Décision
- L'utilisateur coche ce qu'il partage : tout le programme ou certaines séances.
- Même contenu pour le QR et le fichier : un JSON compact avec un numéro de version. Les exercices du catalogue y sont cités par identifiant ; les exercices personnels sont inclus.
- **QR code si le contenu tient**, sinon l'app propose le fichier. Un QR contient au maximum 2 953 octets ; l’app s’arrête à 1 200, à ajuster après des essais entre deux téléphones.
- Avant l'import, un aperçu s'affiche. Le destinataire ajoute les séances à un programme existant ou en crée un. Rien n'est écrasé.
- Image de fin de séance : une vue de l'app capturée puis envoyée au menu de partage Android.

## Contenu partagé
Seulement la structure : exercices, séries, répétitions visées, repos. **Jamais** les charges réalisées, le poids, les repas ni les notes personnelles. L’image montre durée, séries, poids moyen, records, streak et nouveaux badges, visibles avant l’envoi.

## Options écartées
- **Lien vers un serveur** : contraire à l'[ADR 0002](0002-donnees-locales.md).
- **Plusieurs QR à la suite** : pénible, alors que le fichier existe.

## Conséquences
- Un fichier ou un QR reçu est une donnée non fiable : format, tailles et valeurs sont vérifiés avant l'import.
- Si la version du format est trop récente, l'app demande de se mettre à jour.
