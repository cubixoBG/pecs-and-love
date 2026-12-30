import type { SQLiteDatabase } from 'expo-sqlite';

import type { ChampSerie, TypeExercice } from '../domaine/exercices';

/** Partie d'expo-sqlite utilisée par l'app, reproduite dans les tests. */
export type Db = Pick<
  SQLiteDatabase,
  'execAsync' | 'getAllAsync' | 'getFirstAsync' | 'runAsync' | 'withTransactionAsync'
>;

export type Mode = 'fixe' | 'rotation';
export type Programme = { id: number; nom: string; mode: Mode; jours: number[] };
export type SeanceModele = { id: number; programme_id: number; nom: string; position: number; jour: number | null; nb_exercices: number };
export type ExerciceModele = {
  id: number;
  seance_modele_id: number;
  exercice_id: string;
  position: number;
  series: number;
  objectif: number;
  repos_s: number;
  enchaine_suivant: number;
};
export type SeanceRealisee = { id: number; seance_modele_id: number | null; nom: string; jour: string; debut: number; fin: number | null };

export type Planifiee = {
  id: number;
  seance_modele_id: number;
  nom: string;
  jour: string;
  jour_origine: string;
  statut: 'prevue' | 'faite' | 'sautee';
};

export const typesSerie = { echauffement: 'Échauf.', normale: 'Normale', dropset: 'Dropset', echec: 'Échec' } as const;
export type TypeSerie = keyof typeof typesSerie;
export type ValeursSerie = Record<ChampSerie, number | null> & { type: TypeSerie; rpe: number | null; note: string | null };
export type Serie = ValeursSerie & { id: number; exercice_realise_id: number; position: number };
export type ExerciceRealise = Omit<ExerciceModele, 'seance_modele_id'> & {
  nom: string;
  type: TypeExercice;
  faites: Serie[];
  precedentes: Serie[];
  /** Toutes les séries des séances terminées avant celle-ci, pour repérer les records. */
  avant: Serie[];
};
