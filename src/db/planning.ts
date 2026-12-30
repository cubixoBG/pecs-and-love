import { ajouterJours, jourLocal, lundiDe } from '../domaine/dates.ts';
import { calculerDecalage, genererFixe, genererRotation } from '../domaine/planning.ts';
import { listerSeances, programmeActif } from './programme.ts';
import { derniereSeanceFaite } from './realise.ts';
import { ecrireReglage, lireReglage } from './reglages.ts';
import { transaction } from './transaction.ts';
import type { Db, Planifiee } from './types';

const CLE_SIGNATURE = 'planning_signature';
const SELECT = `SELECT p.id, p.seance_modele_id, m.nom, p.jour, p.jour_origine, p.statut
  FROM seance_planifiee p JOIN seance_modele m ON m.id = p.seance_modele_id`;

/**
 * Complète le planning sur 4 semaines. Sans changement de programme, rien d'existant ne bouge.
 * Après un changement, seules les séances futures encore prévues et non décalées sont refaites.
 */
export async function synchroniserPlanning(db: Db, maintenant = new Date()) {
  const programme = await programmeActif(db);
  if (!programme) return;
  const aujourdhui = jourLocal(maintenant);
  const fin = ajouterJours(lundiDe(aujourdhui), 27);

  await transaction(db, async () => {
    const seances = (await listerSeances(db, programme.id, programme.mode)).filter((s) => s.nb_exercices > 0);
    const signature = JSON.stringify([programme.mode, programme.id, programme.jours, seances.map((s) => [s.id, s.jour])]);
    const ancienne = await lireReglage(db, CLE_SIGNATURE);

    if (ancienne !== signature) {
      const memeMode = ancienne?.startsWith(`["${programme.mode}",${programme.id},`);
      const garderDecalees = memeMode && programme.mode === 'fixe' ? 'AND jour = jour_origine' : '';
      await db.runAsync(
        `DELETE FROM seance_planifiee WHERE statut = 'prevue' AND jour >= ? AND seance_realisee_id IS NULL ${garderDecalees}`,
        [aujourdhui]
      );
      await ecrireReglage(db, CLE_SIGNATURE, signature);
    }
    // Oubliées depuis plus d'une semaine : on ne les propose plus.
    await db.runAsync("UPDATE seance_planifiee SET statut = 'sautee' WHERE statut = 'prevue' AND jour < ?", [
      ajouterJours(aujourdhui, -7),
    ]);

    const derniere = await db.getFirstAsync<{ seance_modele_id: number; jour_origine: string }>(
      'SELECT seance_modele_id, jour_origine FROM seance_planifiee ORDER BY jour_origine DESC, id DESC'
    );
    let debut = aujourdhui;
    if (!derniere) {
      const faite = await db.getFirstAsync('SELECT id FROM seance_realisee WHERE jour = ? AND fin IS NOT NULL', [aujourdhui]);
      if (faite) debut = ajouterJours(aujourdhui, 1);
    } else if (programme.mode === 'rotation' && derniere.jour_origine >= aujourdhui) {
      debut = ajouterJours(derniere.jour_origine, 1);
    }

    const occurrences =
      programme.mode === 'fixe'
        ? genererFixe(seances, debut, fin)
        : genererRotation(
            seances,
            programme.jours,
            derniere?.seance_modele_id ?? (await derniereSeanceFaite(db, programme.id)),
            debut,
            fin
          );
    for (const o of occurrences) {
      await db.runAsync(
        `INSERT INTO seance_planifiee (seance_modele_id, jour, jour_origine) SELECT ?1, ?2, ?2
         WHERE NOT EXISTS (SELECT 1 FROM seance_planifiee WHERE seance_modele_id = ?1 AND jour_origine = ?2)`,
        [o.seance_modele_id, o.jour]
      );
    }
  });
}

export function listerPlanifiees(db: Db, du: string, au: string) {
  return db.getAllAsync<Planifiee>(`${SELECT} WHERE p.jour BETWEEN ? AND ? ORDER BY p.jour, p.id`, [du, au]);
}

export function listerPrevues(db: Db) {
  return db.getAllAsync<Planifiee>(`${SELECT} WHERE p.statut = 'prevue' ORDER BY p.jour, p.id`);
}

export function lirePlanifiee(db: Db, id: number) {
  return db.getFirstAsync<Planifiee>(`${SELECT} WHERE p.id = ?`, [id]);
}

/** Séance faite en avance : on relie la prochaine prévue, pour ne pas la proposer une deuxième fois. */
export async function prevueAAvancer(db: Db, modeleId: number, mode: 'fixe' | 'rotation', maintenant = new Date()): Promise<number | null> {
  const aujourdhui = jourLocal(maintenant);
  const limite = mode === 'fixe' ? ajouterJours(lundiDe(aujourdhui), 6) : ajouterJours(aujourdhui, 7);
  const p = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM seance_planifiee WHERE statut = 'prevue' AND seance_modele_id = ? AND jour BETWEEN ? AND ? ORDER BY jour",
    [modeleId, aujourdhui, limite]
  );
  return p?.id ?? null;
}

export async function changerStatut(db: Db, id: number, statut: 'prevue' | 'sautee') {
  await db.runAsync('UPDATE seance_planifiee SET statut = ? WHERE id = ?', [statut, id]);
}

export async function preparerDecalage(db: Db, id: number, cible: string, pousser: boolean) {
  const prevues = await listerPrevues(db);
  const choisie = prevues.find((p) => p.id === id);
  const programme = await programmeActif(db);
  if (!choisie || !programme) throw new Error('Cette séance n’est plus à faire.');
  return { ...calculerDecalage(prevues, choisie, cible, pousser, programme), mode: programme.mode, choisie: id };
}

export async function appliquerDecalage(
  db: Db,
  d: Awaited<ReturnType<typeof preparerDecalage>>,
  debordements: 'garder' | 'annuler'
) {
  await transaction(db, async () => {
    for (const { id, jour } of [...d.deplacements, ...(debordements === 'garder' ? d.debordent : [])]) {
      // En rotation, les suivantes changent simplement de place dans la suite.
      const origine = d.mode === 'rotation' && id !== d.choisie ? jour : null;
      await db.runAsync('UPDATE seance_planifiee SET jour = ?1, jour_origine = COALESCE(?2, jour_origine) WHERE id = ?3', [jour, origine, id]);
    }
    if (debordements === 'annuler') {
      for (const { id } of d.debordent) await db.runAsync("UPDATE seance_planifiee SET statut = 'sautee' WHERE id = ?", [id]);
    }
  });
}
