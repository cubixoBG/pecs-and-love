import { jourLocal } from '../domaine/dates.ts';
import type { Partage } from '../domaine/partage';
import { creerExercice, listerExercices, listerExercicesModele, listerSeances, programmeActif } from './programme.ts';
import { transaction } from './transaction.ts';
import type { Db, Mode, Programme } from './types';

/** Structure des séances choisies, sans charge, note ni résultat (ADR 0009). */
export async function preparerPartage(db: Db, programme: Programme, seanceIds: number[]): Promise<Partage> {
  const exercices = new Map((await listerExercices(db)).map((e) => [e.id, e]));
  const seances: Partage['seances'] = [];
  const cites = new Set<string>();
  for (const s of await listerSeances(db, programme.id, programme.mode)) {
    if (!seanceIds.includes(s.id)) continue;
    const lignes = (await listerExercicesModele(db, s.id)).filter((l) => exercices.has(l.exercice_id));
    lignes.forEach((l) => cites.add(l.exercice_id));
    seances.push({
      nom: s.nom,
      jour: programme.mode === 'fixe' ? s.jour : null,
      exercices: lignes.map((l) => ({
        id: l.exercice_id, series: l.series, objectif: l.objectif, repos_s: l.repos_s, enchaine_suivant: l.enchaine_suivant,
      })),
    });
  }
  const perso = [...cites].filter((id) => id.startsWith('perso-')).map((id) => exercices.get(id)!);
  return { nom: programme.nom, mode: programme.mode, jours: programme.jours, seances, perso };
}

/**
 * Change de programme : l'ancien est gardé. Ses séances en retard ne sont plus proposées, et les
 * futures quittent le planning, qui se remplira de nouveau si on le reprend.
 */
async function activer(db: Db, id: number, maintenant: Date) {
  const prevues = "statut = 'prevue' AND seance_realisee_id IS NULL AND jour";
  await db.runAsync(`UPDATE seance_planifiee SET statut = 'sautee' WHERE ${prevues} < ?`, [jourLocal(maintenant)]);
  await db.runAsync(`DELETE FROM seance_planifiee WHERE ${prevues} >= ?`, [jourLocal(maintenant)]);
  await db.runAsync('UPDATE programme SET actif = (id = ?)', [id]);
}

export async function reactiverProgramme(db: Db, id: number, maintenant = new Date()) {
  await transaction(db, () => activer(db, id, maintenant));
}

export function autresProgrammes(db: Db) {
  return db.getAllAsync<{ id: number; nom: string; mode: Mode }>('SELECT id, nom, mode FROM programme WHERE actif = 0 ORDER BY id DESC');
}

const signature = (e: Partage['perso'][number]) =>
  JSON.stringify([e.nom, e.type, e.materiel, e.principaux, e.secondaires, e.consigne]);

/** Ajoute les séances reçues au programme actif, ou en crée un nouveau. Rien n'est écrasé. */
export async function importerPartage(db: Db, p: Partage, vers: 'actif' | 'nouveau', maintenant = new Date()) {
  const actif = await programmeActif(db);
  await transaction(db, async () => {
    // Un exercice personnel déjà reçu n'est pas créé en double.
    const existants = new Map((await listerExercices(db)).filter((e) => e.id.startsWith('perso-')).map((e) => [signature(e), e.id]));
    const ids = new Map<string, string>();
    for (const e of p.perso) ids.set(e.id, existants.get(signature(e)) ?? (await creerExercice(db, e)));

    let programme = { id: actif?.id ?? 0, mode: actif?.mode ?? p.mode };
    if (vers === 'nouveau' || !actif) {
      const r = await db.runAsync('INSERT INTO programme (nom, mode, jours) VALUES (?, ?, ?)', [p.nom, p.mode, JSON.stringify(p.jours)]);
      programme = { id: r.lastInsertRowId, mode: p.mode };
      await activer(db, programme.id, maintenant);
    }
    const { n } = (await db.getFirstAsync<{ n: number }>(
      'SELECT COALESCE(MAX(position), -1) + 1 AS n FROM seance_modele WHERE programme_id = ?', [programme.id]
    ))!;
    for (const [i, s] of p.seances.entries()) {
      const { lastInsertRowId } = await db.runAsync('INSERT INTO seance_modele (programme_id, nom, position, jour) VALUES (?, ?, ?, ?)', [
        programme.id, s.nom, n + i, programme.mode === 'fixe' ? s.jour : null,
      ]);
      for (const [position, e] of s.exercices.entries()) {
        await db.runAsync(
          `INSERT INTO exercice_modele (seance_modele_id, exercice_id, position, series, objectif, repos_s, enchaine_suivant)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [lastInsertRowId, ids.get(e.id) ?? e.id, position, e.series, e.objectif, e.repos_s, e.enchaine_suivant]
        );
      }
    }
  });
}
