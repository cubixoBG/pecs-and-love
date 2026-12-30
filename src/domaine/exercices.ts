export const muscles = {
  pectoraux: 'Pectoraux',
  epaules: 'Épaules',
  epaules_arriere: 'Arrière des épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  avant_bras: 'Avant-bras',
  trapezes: 'Trapèzes',
  dorsaux: 'Dorsaux',
  lombaires: 'Lombaires',
  abdos: 'Abdos',
  obliques: 'Obliques',
  fessiers: 'Fessiers',
  quadriceps: 'Quadriceps',
  ischios: 'Ischio-jambiers',
  adducteurs: 'Adducteurs',
  mollets: 'Mollets',
} as const;
export type Muscle = keyof typeof muscles;

export const typesExercice = {
  charge: 'Charge',
  poids_du_corps: 'Poids du corps',
  duree: 'Durée',
  cardio: 'Cardio',
  intervalles: 'HIIT',
} as const;
export type TypeExercice = keyof typeof typesExercice;

export type Exercice = {
  id: string;
  nom: string;
  type: TypeExercice;
  materiel: string;
  principaux: Muscle[];
  secondaires: Muscle[];
  consigne: string;
};

export type ChampSerie = 'poids' | 'reps' | 'duree_s' | 'distance_m';

/** Champs saisis pour chaque type. La valeur enregistrée vaut saisie × facteur. */
export const champsParType: Record<
  TypeExercice,
  { cle: ChampSerie; libelle: string; facteur: number; requis: boolean }[]
> = {
  charge: [
    { cle: 'poids', libelle: 'kg', facteur: 1, requis: false },
    { cle: 'reps', libelle: 'reps', facteur: 1, requis: true },
  ],
  poids_du_corps: [
    { cle: 'poids', libelle: 'lest kg', facteur: 1, requis: false },
    { cle: 'reps', libelle: 'reps', facteur: 1, requis: true },
  ],
  duree: [
    { cle: 'poids', libelle: 'lest kg', facteur: 1, requis: false },
    { cle: 'duree_s', libelle: 's', facteur: 1, requis: true },
  ],
  cardio: [
    { cle: 'duree_s', libelle: 'min', facteur: 60, requis: true },
    { cle: 'distance_m', libelle: 'km', facteur: 1000, requis: false },
  ],
  intervalles: [{ cle: 'duree_s', libelle: 'min', facteur: 60, requis: true }],
};

/** Unité de l'objectif d'un exercice (l'objectif est enregistré en reps ou en secondes). */
export function uniteObjectif(type: TypeExercice) {
  const champ = champsParType[type].find((c) => c.requis)!;
  return { libelle: champ.libelle, facteur: champ.facteur };
}
