import { jourLocal } from '../domaine/dates.ts';
import { listerExercices, listerExercicesModele, lireSeance } from './programme.ts';
import { transaction } from './transaction.ts';
import type { Db, ExerciceRealise, SeanceRealisee, Serie, ValeursSerie } from './types';

/**
 * Démarre une séance : le modèle est copié, le modifier ensuite ne change pas l'historique.
 * `planifieeId` relie la séance au planning ; elle y passera en « faite » une fois terminée.
 */
export async function demarrerSeance(db: Db, modeleId: number, planifieeId: number | null = null, maintenant = new Date()): Promise<number> {
  const enCours = await seanceEnCours(db);
  if (enCours) return enCours.id;
  const modele = await lireSeance(db, modeleId);
  if (!modele) throw new Error('Séance introuvable');
  const lignes = await listerExercicesModele(db, modeleId);
  const exercices = new Map((await listerExercices(db)).map((e) => [e.id, e]));
  let id = 0;
  await transaction(db, async () => {
    const r = await db.runAsync('INSERT INTO seance_realisee (seance_modele_id, nom, jour, debut) VALUES (?, ?, ?, ?)', [
      modeleId, modele.nom, jourLocal(maintenant), maintenant.getTime(),
    ]);
    id = r.lastInsertRowId;
    if (planifieeId !== null) {
      await db.runAsync('UPDATE seance_planifiee SET seance_realisee_id = ? WHERE id = ?', [id, planifieeId]);
    }
    for (const l of lignes) {
      const e = exercices.get(l.exercice_id);
      if (!e) continue;
      await db.runAsync(
        `INSERT INTO exercice_realise (seance_realisee_id, exercice_id, nom, type, position, series, objectif, repos_s, enchaine_suivant)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, e.id, e.nom, e.type, l.position, l.series, l.objectif, l.repos_s, l.enchaine_suivant]
      );
    }
  });
  return id;
}

export function seanceEnCours(db: Db) {
  return db.getFirstAsync<SeanceRealisee>('SELECT * FROM seance_realisee WHERE fin IS NULL ORDER BY debut DESC');
}

export function lireSeanceRealisee(db: Db, id: number) {
  return db.getFirstAsync<SeanceRealisee>('SELECT * FROM seance_realisee WHERE id = ?', [id]);
}

export async function derniereSeanceFaite(db: Db, programmeId: number): Promise<number | null> {
  const r = await db.getFirstAsync<{ id: number }>(
    `SELECT m.id FROM seance_realisee r JOIN seance_modele m ON m.id = r.seance_modele_id
     WHERE m.programme_id = ? AND r.fin IS NOT NULL ORDER BY r.debut DESC`,
    [programmeId]
  );
  return r?.id ?? null;
}

/** Exercices d'une séance, avec les séries faites et celles de la fois précédente. */
export async function lireExercicesRealises(db: Db, seanceId: number): Promise<ExerciceRealise[]> {
  const exercices = await db.getAllAsync<ExerciceRealise>(
    'SELECT * FROM exercice_realise WHERE seance_realisee_id = ? ORDER BY position',
    [seanceId]
  );
  for (const e of exercices) {
    e.faites = await db.getAllAsync<Serie>('SELECT * FROM serie WHERE exercice_realise_id = ? ORDER BY position', [e.id]);
    e.precedentes = await db.getAllAsync<Serie>(
      `SELECT * FROM serie WHERE exercice_realise_id = (
         SELECT er.id FROM exercice_realise er JOIN seance_realisee r ON r.id = er.seance_realisee_id
         WHERE er.exercice_id = ?1 AND r.fin IS NOT NULL AND r.id <> ?2
           AND r.debut <= (SELECT debut FROM seance_realisee WHERE id = ?2)
           AND EXISTS (SELECT 1 FROM serie s WHERE s.exercice_realise_id = er.id)
         ORDER BY r.debut DESC, er.position LIMIT 1
       ) ORDER BY position`,
      [e.exercice_id, seanceId]
    );
    e.avant = await db.getAllAsync<Serie>(
      `SELECT s.* FROM serie s JOIN exercice_realise er ON er.id = s.exercice_realise_id
       JOIN seance_realisee r ON r.id = er.seance_realisee_id
       WHERE er.exercice_id = ?1 AND r.fin IS NOT NULL AND r.id <> ?2
         AND r.debut <= (SELECT debut FROM seance_realisee WHERE id = ?2)`,
      [e.exercice_id, seanceId]
    );
  }
  return exercices;
}

export async function enregistrerSerie(db: Db, exerciceId: number, position: number, v: ValeursSerie) {
  await db.runAsync(
    `INSERT OR REPLACE INTO serie (exercice_realise_id, position, type, poids, reps, duree_s, distance_m, rpe, note, faite_a)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [exerciceId, position, v.type, v.poids, v.reps, v.duree_s, v.distance_m, v.rpe, v.note, Date.now()]
  );
}

export async function annulerSerie(db: Db, id: number) {
  await db.runAsync('DELETE FROM serie WHERE id = ?', [id]);
}

export async function terminerSeance(db: Db, id: number) {
  await transaction(db, async () => {
    await db.runAsync('UPDATE seance_realisee SET fin = ? WHERE id = ?', [Date.now(), id]);
    await db.runAsync(
      `UPDATE seance_planifiee SET statut = 'faite', jour = (SELECT jour FROM seance_realisee WHERE id = ?1)
       WHERE seance_realisee_id = ?1`,
      [id]
    );
  });
}

export async function supprimerSeanceRealisee(db: Db, id: number) {
  await db.runAsync('DELETE FROM seance_realisee WHERE id = ?', [id]);
}

export type ResumeSeance = SeanceRealisee & { nb_series: number; poids_moyen: number | null };

const SELECT_RESUME = `SELECT r.*, COUNT(s.id) AS nb_series,
       SUM(s.poids * s.reps) FILTER (WHERE e.type = 'charge' AND s.type <> 'echauffement' AND s.poids > 0)
         / SUM(s.reps) FILTER (WHERE e.type = 'charge' AND s.type <> 'echauffement' AND s.poids > 0) AS poids_moyen
     FROM seance_realisee r
     LEFT JOIN exercice_realise e ON e.seance_realisee_id = r.id
     LEFT JOIN serie s ON s.exercice_realise_id = e.id
     WHERE r.fin IS NOT NULL`;

export function historique(db: Db) {
  return db.getAllAsync<ResumeSeance>(`${SELECT_RESUME} GROUP BY r.id ORDER BY r.debut DESC LIMIT 50`);
}

export function lireResume(db: Db, id: number) {
  return db.getFirstAsync<ResumeSeance>(`${SELECT_RESUME} AND r.id = ? GROUP BY r.id`, [id]);
}
