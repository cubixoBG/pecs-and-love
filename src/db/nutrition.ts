import type { AlimentChoisi } from '../domaine/aliments';
import { ajouterJours, lundiDe } from '../domaine/dates.ts';
import { totaux, type Contenances, type Macros, type Moment, type Objectifs, type Profil } from '../domaine/nutrition.ts';
import { ecrireReglage, lireReglage } from './reglages.ts';
import { transaction } from './transaction.ts';
import type { Db } from './types';

export type Repas = Macros & { id: number; jour: string; moment: Moment; nom: string; quantite_g: number | null; cheat: number };
export type Favori = Macros & { id: number; nom: string };
export type Produit = Macros & { code: string; nom: string };

// Eau

export async function ajouterEau(db: Db, jour: string, ml: number) {
  await db.runAsync('INSERT INTO eau (jour, ml) VALUES (?, ?)', [jour, ml]);
}

export async function annulerDerniereEau(db: Db, jour: string) {
  await db.runAsync('DELETE FROM eau WHERE id = (SELECT MAX(id) FROM eau WHERE jour = ?)', [jour]);
}

export async function totalEau(db: Db, jour: string): Promise<number> {
  return (await db.getFirstAsync<{ ml: number }>('SELECT COALESCE(SUM(ml), 0) AS ml FROM eau WHERE jour = ?', [jour]))!.ml;
}

// Repas

/** `partiel` : au moins un aliment du repas n'a pas toutes ses valeurs. */
export function listerRepas(db: Db, jour: string) {
  return db.getAllAsync<Repas & { partiel: number }>(
    `SELECT *, EXISTS (
       SELECT 1 FROM aliment_repas a
       WHERE a.repas_id = repas.id AND (a.kcal IS NULL OR a.proteines IS NULL OR a.glucides IS NULL OR a.lipides IS NULL)
     ) AS partiel
     FROM repas WHERE jour = ?
     ORDER BY CASE moment WHEN 'matin' THEN 0 WHEN 'midi' THEN 1 WHEN 'collation' THEN 2 ELSE 3 END, id`,
    [jour]
  );
}

/** Un repas composé compte aliment par aliment : une seule valeur inconnue rend le total du jour partiel. */
export async function totalDuJour(db: Db, jour: string) {
  return totaux(
    await db.getAllAsync<Macros>(
      `SELECT kcal, proteines, glucides, lipides FROM repas
       WHERE jour = ? AND NOT EXISTS (SELECT 1 FROM aliment_repas a WHERE a.repas_id = repas.id)
       UNION ALL
       SELECT a.kcal * a.grammes / 100, a.proteines * a.grammes / 100, a.glucides * a.grammes / 100, a.lipides * a.grammes / 100
       FROM aliment_repas a JOIN repas r ON r.id = a.repas_id WHERE r.jour = ?`,
      [jour, jour]
    )
  );
}

export function lireRepas(db: Db, id: number) {
  return db.getFirstAsync<Repas>('SELECT * FROM repas WHERE id = ?', [id]);
}

const insererRepas = (db: Db, r: Omit<Repas, 'id'>) =>
  db.runAsync(
    'INSERT INTO repas (jour, moment, nom, quantite_g, kcal, proteines, glucides, lipides, cheat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [r.jour, r.moment, r.nom, r.quantite_g, r.kcal, r.proteines, r.glucides, r.lipides, r.cheat]
  );

const COLONNES_ALIMENT = 'cle, nom, grammes, portion, portion_g, kcal, proteines, glucides, lipides';

export function listerAliments(db: Db, de: 'repas_id' | 'favori_id', id: number) {
  return db.getAllAsync<AlimentChoisi>(`SELECT ${COLONNES_ALIMENT} FROM aliment_repas WHERE ${de} = ? ORDER BY id`, [id]);
}

/** Derniers aliments mangés, une fois chacun, avec leur dernière quantité. */
export function alimentsRecents(db: Db) {
  return db.getAllAsync<AlimentChoisi>(
    `SELECT ${COLONNES_ALIMENT} FROM aliment_repas
     WHERE id IN (SELECT MAX(id) FROM aliment_repas WHERE repas_id IS NOT NULL GROUP BY cle, CASE cle WHEN 'libre' THEN nom END)
     ORDER BY id DESC LIMIT 20`
  );
}

async function insererAliments(db: Db, de: 'repas_id' | 'favori_id', id: number, aliments: AlimentChoisi[]) {
  for (const a of aliments) {
    await db.runAsync(`INSERT INTO aliment_repas (${de}, ${COLONNES_ALIMENT}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      id, a.cle, a.nom, a.grammes, a.portion, a.portion_g, a.kcal, a.proteines, a.glucides, a.lipides,
    ]);
  }
}

/** Crée ou modifie un repas et ses aliments, et l'ajoute aux favoris si demandé. */
export async function enregistrerRepas(db: Db, r: Omit<Repas, 'id'>, id: number | null, favori: boolean, aliments: AlimentChoisi[] = []) {
  await transaction(db, async () => {
    let repasId = id;
    if (repasId === null) repasId = (await insererRepas(db, r)).lastInsertRowId;
    else {
      await db.runAsync(
        `UPDATE repas SET jour = ?, moment = ?, nom = ?, quantite_g = ?, kcal = ?, proteines = ?, glucides = ?, lipides = ?, cheat = ?
         WHERE id = ?`,
        [r.jour, r.moment, r.nom, r.quantite_g, r.kcal, r.proteines, r.glucides, r.lipides, r.cheat, repasId]
      );
      await db.runAsync('DELETE FROM aliment_repas WHERE repas_id = ?', [repasId]);
    }
    await insererAliments(db, 'repas_id', repasId, aliments);
    if (favori) {
      const { lastInsertRowId } = await db.runAsync('INSERT INTO favori (nom, kcal, proteines, glucides, lipides) VALUES (?, ?, ?, ?, ?)', [
        r.nom, r.kcal, r.proteines, r.glucides, r.lipides,
      ]);
      await insererAliments(db, 'favori_id', lastInsertRowId, aliments);
    }
  });
}

export async function supprimerRepas(db: Db, id: number) {
  await db.runAsync('DELETE FROM repas WHERE id = ?', [id]);
}

export async function cheatsDeLaSemaine(db: Db, jour: string): Promise<number> {
  const lundi = lundiDe(jour);
  const r = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM repas WHERE cheat = 1 AND jour BETWEEN ? AND ?', [
    lundi, ajouterJours(lundi, 6),
  ]);
  return r!.n;
}

// Favoris

export function listerFavoris(db: Db) {
  return db.getAllAsync<Favori>('SELECT * FROM favori ORDER BY nom COLLATE NOCASE, id');
}

export async function supprimerFavori(db: Db, id: number) {
  await db.runAsync('DELETE FROM favori WHERE id = ?', [id]);
}

// Produits scannés

export function lireProduitLocal(db: Db, code: string) {
  return db.getFirstAsync<Produit>('SELECT * FROM produit WHERE code = ?', [code]);
}

export function listerProduits(db: Db) {
  return db.getAllAsync<Produit>('SELECT * FROM produit ORDER BY nom COLLATE NOCASE');
}

export async function garderProduit(db: Db, p: Produit) {
  await db.runAsync('INSERT OR REPLACE INTO produit (code, nom, kcal, proteines, glucides, lipides) VALUES (?, ?, ?, ?, ?, ?)', [
    p.code, p.nom, p.kcal, p.proteines, p.glucides, p.lipides,
  ]);
}

// Réglages

export type ReglagesNutrition = {
  profil: Profil | null;
  objectifs: Objectifs;
  contenances: Contenances;
  quotaCheat: number;
};

const parDefaut: ReglagesNutrition = {
  profil: null,
  objectifs: { kcal: null, proteines: null, glucides: null, lipides: null, eau_ml: null },
  contenances: { gorgee: 30, verre: 250, bouteille: 500, gourde: 750 },
  quotaCheat: 1,
};

export async function lireReglagesNutrition(db: Db): Promise<ReglagesNutrition> {
  const texte = await lireReglage(db, 'nutrition');
  const { boutonsEau, ...lus } = texte ? JSON.parse(texte) : {};
  const reglages: ReglagesNutrition = { ...parDefaut, ...lus };
  // Avant, il n'y avait que deux boutons : le verre et la gourde. On garde les quantités choisies.
  if (!lus.contenances && boutonsEau) reglages.contenances = { ...parDefaut.contenances, verre: boutonsEau[0], gourde: boutonsEau[1] };
  return reglages;
}

export async function ecrireReglagesNutrition(db: Db, r: ReglagesNutrition) {
  await ecrireReglage(db, 'nutrition', JSON.stringify(r));
}
