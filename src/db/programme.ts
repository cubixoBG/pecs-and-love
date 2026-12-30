import { catalogue } from '../domaine/catalogue.ts';
import type { Exercice } from '../domaine/exercices';
import { transaction } from './transaction.ts';
import type { Db, ExerciceModele, Mode, Programme, SeanceModele } from './types';

type LigneExercice = Omit<Exercice, 'principaux' | 'secondaires'> & { principaux: string; secondaires: string };

export async function listerExercices(db: Db): Promise<Exercice[]> {
  const perso = await db.getAllAsync<LigneExercice>('SELECT * FROM exercice_perso');
  return [
    ...catalogue,
    ...perso.map((e) => ({ ...e, principaux: JSON.parse(e.principaux), secondaires: JSON.parse(e.secondaires) })),
  ].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

export async function creerExercice(db: Db, e: Omit<Exercice, 'id'>): Promise<string> {
  const id = `perso-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  await db.runAsync(
    'INSERT INTO exercice_perso (id, nom, type, materiel, principaux, secondaires, consigne) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, e.nom, e.type, e.materiel, JSON.stringify(e.principaux), JSON.stringify(e.secondaires), e.consigne]
  );
  return id;
}

export async function programmeActif(db: Db): Promise<Programme | null> {
  const p = await db.getFirstAsync<Omit<Programme, 'jours'> & { jours: string }>(
    'SELECT id, nom, mode, jours FROM programme WHERE actif = 1 ORDER BY id DESC'
  );
  return p && { ...p, jours: JSON.parse(p.jours) };
}

export async function creerProgramme(db: Db, nom: string, mode: Mode, jours: number[]) {
  await db.runAsync('INSERT INTO programme (nom, mode, jours) VALUES (?, ?, ?)', [nom, mode, JSON.stringify(jours)]);
}

export async function modifierProgramme(db: Db, p: Programme) {
  await db.runAsync('UPDATE programme SET nom = ?, mode = ?, jours = ? WHERE id = ?', [p.nom, p.mode, JSON.stringify(p.jours), p.id]);
}

const SELECT_SEANCE = `SELECT s.*, (SELECT COUNT(*) FROM exercice_modele e WHERE e.seance_modele_id = s.id) AS nb_exercices
  FROM seance_modele s`;

export function listerSeances(db: Db, programmeId: number, mode: Mode) {
  const ordre = mode === 'fixe' ? 's.jour, s.position' : 's.position';
  return db.getAllAsync<SeanceModele>(`${SELECT_SEANCE} WHERE s.programme_id = ? ORDER BY ${ordre}`, [programmeId]);
}

export function lireSeance(db: Db, id: number) {
  return db.getFirstAsync<SeanceModele>(`${SELECT_SEANCE} WHERE s.id = ?`, [id]);
}

export async function creerSeance(db: Db, programmeId: number, nom: string, jour: number | null): Promise<number> {
  const r = await db.runAsync(
    `INSERT INTO seance_modele (programme_id, nom, jour, position)
     VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(position), -1) + 1 FROM seance_modele WHERE programme_id = ?1))`,
    [programmeId, nom, jour]
  );
  return r.lastInsertRowId;
}

export async function modifierSeance(db: Db, id: number, nom: string, jour: number | null) {
  await db.runAsync('UPDATE seance_modele SET nom = ?, jour = ? WHERE id = ?', [nom, jour, id]);
}

export async function supprimerSeance(db: Db, id: number) {
  await db.runAsync('DELETE FROM seance_modele WHERE id = ?', [id]);
}

export function listerExercicesModele(db: Db, seanceId: number) {
  return db.getAllAsync<ExerciceModele>('SELECT * FROM exercice_modele WHERE seance_modele_id = ? ORDER BY position', [seanceId]);
}

const objectifParDefaut = { charge: 10, poids_du_corps: 10, duree: 30, cardio: 1200, intervalles: 600 };

export async function ajouterExercice(db: Db, seanceId: number, exercice: Pick<Exercice, 'id' | 'type'>) {
  const continu = exercice.type === 'cardio' || exercice.type === 'intervalles';
  await db.runAsync(
    `INSERT INTO exercice_modele (seance_modele_id, exercice_id, series, objectif, repos_s, position)
     VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COALESCE(MAX(position), -1) + 1 FROM exercice_modele WHERE seance_modele_id = ?1))`,
    [seanceId, exercice.id, continu ? 1 : 3, objectifParDefaut[exercice.type], continu ? 0 : 90]
  );
}

export async function modifierExerciceModele(db: Db, e: ExerciceModele) {
  await db.runAsync('UPDATE exercice_modele SET series = ?, objectif = ?, repos_s = ?, enchaine_suivant = ? WHERE id = ?', [
    e.series, e.objectif, e.repos_s, e.enchaine_suivant, e.id,
  ]);
}

export async function supprimerExerciceModele(db: Db, id: number) {
  await db.runAsync('DELETE FROM exercice_modele WHERE id = ?', [id]);
}

/** Échange deux lignes voisines d'une liste ordonnée. */
export async function echangerPositions(
  db: Db,
  table: 'exercice_modele' | 'seance_modele',
  a: { id: number; position: number },
  b: { id: number; position: number }
) {
  await transaction(db, async () => {
    await db.runAsync(`UPDATE ${table} SET position = ? WHERE id = ?`, [b.position, a.id]);
    await db.runAsync(`UPDATE ${table} SET position = ? WHERE id = ?`, [a.position, b.id]);
  });
}
