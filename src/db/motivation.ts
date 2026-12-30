import { dureeNuit } from '../domaine/corps.ts';
import { ajouterJours, jourLocal } from '../domaine/dates.ts';
import type { TypeExercice } from '../domaine/exercices';
import { badgesObtenus, OBJECTIF_SEANCES, serieDeSemaines, type Stats } from '../domaine/motivation.ts';
import { records, type SerieFaite } from '../domaine/progression.ts';
import { ecrireReglage, lireReglage } from './reglages.ts';
import type { Db } from './types';

const CLE_OBJECTIF = 'objectif_seances';

export async function lireObjectifSeances(db: Db): Promise<number> {
  return Number((await lireReglage(db, CLE_OBJECTIF)) ?? OBJECTIF_SEANCES);
}

export const ecrireObjectifSeances = (db: Db, n: number) => ecrireReglage(db, CLE_OBJECTIF, String(n));

/** Une séance terminée sans aucune série ne compte pas. */
const listerFaites = (db: Db) =>
  db.getAllAsync<{ id: number; jour: string; debut: number; fin: number }>(
    `SELECT id, jour, debut, fin FROM seance_realisee r WHERE fin IS NOT NULL AND EXISTS (
       SELECT 1 FROM serie s JOIN exercice_realise e ON e.id = s.exercice_realise_id WHERE e.seance_realisee_id = r.id)
     ORDER BY debut`
  );

export async function lireSerie(db: Db, maintenant = new Date()) {
  const objectif = await lireObjectifSeances(db);
  const jours = (await listerFaites(db)).map((s) => s.jour);
  return { objectif, ...serieDeSemaines(jours, objectif, jourLocal(maintenant)) };
}

type LigneSerie = SerieFaite & { exercice_id: string; type_exercice: TypeExercice; seance_id: number; debut: number };

const listerSeries = (db: Db) =>
  db.getAllAsync<LigneSerie>(
    `SELECT s.type, s.poids, s.reps, s.duree_s, s.distance_m, e.exercice_id, e.type AS type_exercice, r.id AS seance_id, r.debut
     FROM serie s JOIN exercice_realise e ON e.id = s.exercice_realise_id JOIN seance_realisee r ON r.id = e.seance_realisee_id
     WHERE r.fin IS NOT NULL ORDER BY r.debut, r.id, e.position, s.position`
  );

/** Records battus par séance, avec les mêmes règles que l'écran de séance : la première séance d'un exercice n'en bat aucun. */
function compterRecords(series: LigneSerie[]): Map<number, number> {
  const parSeance = new Map<number, number>();
  // Par exercice et mesure : le meilleur, et la séance où la mesure est apparue.
  const meilleurs = new Map<string, { valeur: number; seance: number }>();
  for (const s of series) {
    let battu = false;
    for (const { mesure, valeur } of records(s.type_exercice, [s])) {
      const cle = `${s.exercice_id}|${mesure.cle}`;
      const m = meilleurs.get(cle);
      if (!m) meilleurs.set(cle, { valeur, seance: s.seance_id });
      else if (valeur > m.valeur + 1e-9) {
        if (m.seance !== s.seance_id) battu = true;
        m.valeur = valeur;
      }
    }
    if (battu) parSeance.set(s.seance_id, (parSeance.get(s.seance_id) ?? 0) + 1);
  }
  return parSeance;
}

/** Statistiques de toute la vie, ou jusqu'à une séance comprise. */
async function lireDonneesStats(db: Db) {
  const faites = await listerFaites(db);
  const series = await listerSeries(db);
  const recordsParSeance = compterRecords(series);
  const objectif = await lireObjectifSeances(db);
  const calculer = (jusqua: number): Stats => {
    const s = faites.filter((f) => f.debut <= jusqua);
    const se = series.filter((x) => x.debut <= jusqua);
    const heure = (f: { debut: number }) => new Date(f.debut).getHours();
    return {
      seances: s.length,
      meilleureSerie: s.length > 0 ? serieDeSemaines(s.map((x) => x.jour), objectif, s.at(-1)!.jour).meilleure : 0,
      records: s.reduce((n, x) => n + (recordsParSeance.get(x.id) ?? 0), 0),
      matinales: s.filter((x) => heure(x) >= 4 && heure(x) < 8).length,
      tardives: s.filter((x) => heure(x) >= 21 || heure(x) < 4).length,
      exercices: new Set(se.map((x) => x.exercice_id)).size,
      series: se.length,
      longues: s.filter((x) => x.fin - x.debut > 90 * 60_000).length,
    };
  };
  return { faites, recordsParSeance, calculer };
}

export async function lireStats(db: Db): Promise<Stats> {
  return (await lireDonneesStats(db)).calculer(Infinity);
}

/** Records et badges gagnés grâce à cette séance. */
export async function gainsDeSeance(db: Db, seanceId: number) {
  const { faites, recordsParSeance, calculer } = await lireDonneesStats(db);
  const seance = faites.find((s) => s.id === seanceId);
  if (!seance) return { records: 0, badges: [] };
  const avant = new Set(badgesObtenus(calculer(seance.debut - 1)).map((b) => b.cle));
  return {
    records: recordsParSeance.get(seanceId) ?? 0,
    badges: badgesObtenus(calculer(seance.debut)).filter((b) => !avant.has(b.cle)),
  };
}

export type Bilan = {
  seances: number;
  duree_ms: number;
  records: number;
  cheats: number;
  /** Moyennes sur les jours notés ; null si rien n'est noté. */
  sommeil_min: number | null;
  proteines: number | null;
  eau_ml: number | null;
  poids: number | null;
};

const moyenne = (v: number[]) => (v.length > 0 ? v.reduce((a, b) => a + b, 0) / v.length : null);

export async function lireBilan(db: Db, lundi: string): Promise<Bilan> {
  const p = [lundi, ajouterJours(lundi, 6)];
  const { faites, recordsParSeance } = await lireDonneesStats(db);
  const seances = faites.filter((s) => s.jour >= p[0] && s.jour <= p[1]);
  const nuits = await db.getAllAsync<{ coucher: string; lever: string }>('SELECT * FROM nuit WHERE jour BETWEEN ? AND ?', p);
  const valeurs = async (sql: string) => (await db.getAllAsync<{ v: number }>(sql, p)).map((l) => l.v);
  return {
    seances: seances.length,
    duree_ms: seances.reduce((n, s) => n + s.fin - s.debut, 0),
    records: seances.reduce((n, s) => n + (recordsParSeance.get(s.id) ?? 0), 0),
    cheats: (await valeurs('SELECT 1 AS v FROM repas WHERE cheat = 1 AND jour BETWEEN ? AND ?')).length,
    sommeil_min: moyenne(nuits.map((n) => dureeNuit(n.coucher, n.lever))),
    proteines: moyenne(await valeurs('SELECT SUM(proteines) AS v FROM repas WHERE proteines IS NOT NULL AND jour BETWEEN ? AND ? GROUP BY jour')),
    eau_ml: moyenne(await valeurs('SELECT SUM(ml) AS v FROM eau WHERE jour BETWEEN ? AND ? GROUP BY jour')),
    poids: moyenne(await valeurs('SELECT kg AS v FROM pesee WHERE jour BETWEEN ? AND ?')),
  };
}
