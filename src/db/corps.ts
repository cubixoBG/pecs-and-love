import type { Zone } from '../domaine/corps';
import type { Db } from './types';

export type Pesee = { jour: string; kg: number };
export type Mensuration = { jour: string; zone: Zone; cm: number };
export type Photo = { id: number; jour: string; fichier: string };
export type Nuit = { jour: string; coucher: string; lever: string; qualite: number | null };
export type Complement = { id: number; nom: string; pris: number };

export const listerPesees = (db: Db) => db.getAllAsync<Pesee>('SELECT * FROM pesee ORDER BY jour');

export async function dernierPoids(db: Db): Promise<number | null> {
  return (await db.getFirstAsync<Pesee>('SELECT * FROM pesee ORDER BY jour DESC'))?.kg ?? null;
}

export async function enregistrerPesee(db: Db, jour: string, kg: number) {
  await db.runAsync('INSERT OR REPLACE INTO pesee (jour, kg) VALUES (?, ?)', [jour, kg]);
}

export async function supprimerPesee(db: Db, jour: string) {
  await db.runAsync('DELETE FROM pesee WHERE jour = ?', [jour]);
}

export const listerMensurations = (db: Db) => db.getAllAsync<Mensuration>('SELECT * FROM mensuration ORDER BY jour');

export async function enregistrerMensuration(db: Db, m: Mensuration) {
  await db.runAsync('INSERT OR REPLACE INTO mensuration (jour, zone, cm) VALUES (?, ?, ?)', [m.jour, m.zone, m.cm]);
}

export async function supprimerMensuration(db: Db, jour: string, zone: Zone) {
  await db.runAsync('DELETE FROM mensuration WHERE jour = ? AND zone = ?', [jour, zone]);
}

export const listerPhotos = (db: Db) => db.getAllAsync<Photo>('SELECT * FROM photo ORDER BY jour DESC, id DESC');

export async function ajouterPhoto(db: Db, jour: string, fichier: string) {
  await db.runAsync('INSERT INTO photo (jour, fichier) VALUES (?, ?)', [jour, fichier]);
}

export async function supprimerPhoto(db: Db, id: number) {
  await db.runAsync('DELETE FROM photo WHERE id = ?', [id]);
}

export const listerNuits = (db: Db) => db.getAllAsync<Nuit>('SELECT * FROM nuit ORDER BY jour');

/** Nuit rattachée au jour du lever (ADR 0010). */
export const lireNuit = (db: Db, jour: string) => db.getFirstAsync<Nuit>('SELECT * FROM nuit WHERE jour = ?', [jour]);

export async function enregistrerNuit(db: Db, n: Nuit) {
  await db.runAsync('INSERT OR REPLACE INTO nuit (jour, coucher, lever, qualite) VALUES (?, ?, ?, ?)', [n.jour, n.coucher, n.lever, n.qualite]);
}

export async function supprimerNuit(db: Db, jour: string) {
  await db.runAsync('DELETE FROM nuit WHERE jour = ?', [jour]);
}

export function listerComplements(db: Db, jour: string) {
  return db.getAllAsync<Complement>(
    `SELECT c.id, c.nom, EXISTS (SELECT 1 FROM complement_pris p WHERE p.complement_id = c.id AND p.jour = ?) AS pris
     FROM complement c WHERE c.actif = 1 ORDER BY c.id`,
    [jour]
  );
}

export async function ajouterComplement(db: Db, nom: string) {
  await db.runAsync('INSERT INTO complement (nom) VALUES (?)', [nom]);
}

/** Masqué plutôt que supprimé : l'historique des prises reste. */
export async function retirerComplement(db: Db, id: number) {
  await db.runAsync('UPDATE complement SET actif = 0 WHERE id = ?', [id]);
}

/** Coche tous les compléments suivis pour ce jour. */
export async function prendreComplements(db: Db, jour: string) {
  await db.runAsync('INSERT OR IGNORE INTO complement_pris (complement_id, jour) SELECT id, ? FROM complement WHERE actif = 1', [jour]);
}

export async function basculerComplement(db: Db, c: Complement, jour: string) {
  await db.runAsync(
    c.pris ? 'DELETE FROM complement_pris WHERE complement_id = ? AND jour = ?' : 'INSERT OR IGNORE INTO complement_pris (complement_id, jour) VALUES (?, ?)',
    [c.id, jour]
  );
}
