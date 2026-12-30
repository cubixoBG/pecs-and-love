<p align="center"><img src="assets/icon.png" width="110" alt="Logo de Pecs & Love : un cœur traversé par une haltère"></p>
<h1 align="center">Pecs & Love</h1>
<p align="center">Application Android pour gérer ses séances de sport, ses repas et sa récupération, et se comparer entre potes.</p>

![Quatre écrans de l'app : séance en cours, fiche d'un exercice, composition d'un repas et classement entre potes](Documents/captures/apercu.png)

## Ce que fait l'app

- **Séances** : programme en jours fixes ou en rotation, séries préremplies, supersets, chrono de repos qui sonne écran éteint, minuteur, Tabata, EMOM et AMRAP.
- **Progression** : records détectés automatiquement, charge maximale estimée, courbes et suggestion de charge.
- **Nutrition** : repas composés à partir de 438 aliments, calories et macros calculées en direct, scan de codes-barres, eau et compléments.
- **Corps et sommeil** : poids, mensurations, photos avant/après, nuits.
- **Motivation** : semaines d'affilée, badges, bilan de la semaine, rappels.
- **Entre potes** : classement de force en ligne, 12 persos, programmes partagés par QR code.

L'app fonctionne sans réseau. Le réseau sert au classement, à la recherche d'un produit scanné et aux mises à jour.

## Choix techniques

| Sujet | Choix |
|---|---|
| Application | React Native 0.88, Expo SDK 58, TypeScript strict, Expo Router |
| Données | SQLite sur le téléphone, requêtes SQL directes, migrations additives |
| Classement | Supabase (Postgres), accès par trois fonctions SQL seulement |
| Interface | Icônes, silhouettes musculaires et persos dessinés en SVG, animations avec Reanimated |
| Mises à jour | EAS Update, sans réinstaller l'app |

Les décisions et leurs raisons sont dans les [ADR](Documents/ADR/README.md), les règles du produit dans le [contexte](Documents/context.md).

### Vie privée

- Le poids, les photos, les repas et le sommeil ne sont jamais envoyés au classement. Seul un court résumé part, et l'écran d'inscription en donne la liste.
- La table du classement est fermée à la lecture et à l'écriture directes. Chaque téléphone tire un secret au hasard ; le serveur n'en garde que l'empreinte ([script SQL](supabase/coin-potes.sql)).
- Se retirer du classement efface ses données du serveur.

## Organisation du code

```
src/app        écrans (Expo Router)
src/domaine    règles métier, sans dépendance à l'interface
src/db         base locale : migrations, requêtes, sauvegarde
src/dessins    icônes, persos et animations SVG
supabase       script du classement
tests          tests des règles et de la base
```

## Lancer le projet

Il faut Node.js et un téléphone ou un émulateur Android.

```bash
npm install
cp .env.example .env.local     # facultatif : classement et recherche de produits
npx expo run:android
```

Tests et vérification des types :

```bash
node --test "tests/*.test.ts"
npm run typecheck
```

## Sources des données

- Aliments : table [Ciqual 2025](https://doi.org/10.5281/zenodo.17550133) de l'Anses, licence CC BY 4.0, valeurs arrondies ; whey et barre protéinée : USDA FoodData Central.
- Produits scannés : [Open Food Facts](https://world.openfoodfacts.org), licence ODbL.
