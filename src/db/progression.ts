import type { TypeExercice } from '../domaine/exercices';
import { transaction } from './transaction.ts';
import type { Db, Serie } from './types';

export type SeanceExercice = { seance_id: number; jour: string; debut: number; series: Serie[] };

/** Séances terminées contenant cet exercice, de la plus ancienne à la plus récente. */
export async function historiqueExercice(db: Db, exerciceId: string): Promise<SeanceExercice[]> {
  const lignes = await db.getAllAsync<Serie & { seance_id: number; jour: string; debut: number }>(
    `SELECT s.*, r.id AS seance_id, r.jour, r.debut
     FROM serie s
     JOIN exercice_realise e ON e.id = s.exercice_realise_id
     JOIN seance_realisee r ON r.id = e.seance_realisee_id
     WHERE e.exercice_id = ? AND r.fin IS NOT NULL
     ORDER BY r.debut, r.id, e.position, s.position`,
    [exerciceId]
  );
  const seances: SeanceExercice[] = [];
  for (const { seance_id, jour, debut, ...serie } of lignes) {
    if (seances.at(-1)?.seance_id !== seance_id) seances.push({ seance_id, jour, debut, series: [] });
    seances.at(-1)!.series.push(serie);
  }
  return seances;
}

export type ExercicePratique = { exercice_id: string; nom: string; type: TypeExercice; nb_seances: number; dernier_jour: string };

export function exercicesPratiques(db: Db) {
  return db.getAllAsync<ExercicePratique>(
    `SELECT e.exercice_id, e.nom, e.type, COUNT(DISTINCT r.id) AS nb_seances, MAX(r.jour) AS dernier_jour
     FROM exercice_realise e
     JOIN seance_realisee r ON r.id = e.seance_realisee_id
     WHERE r.fin IS NOT NULL AND EXISTS (SELECT 1 FROM serie s WHERE s.exercice_realise_id = e.id)
     GROUP BY e.exercice_id ORDER BY dernier_jour DESC, e.nom`
  );
}

/** Efface une séance de l'historique. Au planning, elle redevient à faire, ou sautée si le jour est passé. */
export async function supprimerDeLHistorique(db: Db, seanceId: number, aujourdhui: string) {
  await transaction(db, async () => {
    await db.runAsync(
      "UPDATE seance_planifiee SET statut = CASE WHEN jour >= ? THEN 'prevue' ELSE 'sautee' END WHERE seance_realisee_id = ?",
      [aujourdhui, seanceId]
    );
    await db.runAsync('DELETE FROM seance_realisee WHERE id = ?', [seanceId]);
  });
}
