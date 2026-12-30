import type { TypeExercice } from './exercices';
import { ecrireDuree, ecrireNombre } from './nombres.ts';

export type SerieFaite = {
  type: string;
  poids: number | null;
  reps: number | null;
  duree_s: number | null;
  distance_m: number | null;
};

const REPS_MAX_1RM = 12;

/** Charge maximale estimée (Epley). null au-delà de 12 reps : trop imprécis. */
export function estimer1RM(poids: number | null, reps: number | null): number | null {
  if (!poids || !reps || reps > REPS_MAX_1RM) return null;
  return reps === 1 ? poids : poids * (1 + reps / 30);
}

export type Mesure = {
  cle: string;
  libelle: string;
  unite: 'kg' | 'reps' | 'duree' | 'km';
  /** Un record suit cette mesure. */
  record: boolean;
  calculer: (series: SerieFaite[]) => number | null;
};

const max = (valeurs: (number | null)[]) => {
  const v = valeurs.filter((x): x is number => x !== null && x > 0);
  return v.length > 0 ? Math.max(...v) : null;
};

const poidsMax: Mesure = { cle: 'poids', libelle: 'Poids max', unite: 'kg', record: true, calculer: (s) => max(s.map((x) => x.poids)) };
const reps: Mesure = { cle: 'reps', libelle: 'Reps max', unite: 'reps', record: true, calculer: (s) => max(s.map((x) => x.reps)) };
const duree: Mesure = { cle: 'duree', libelle: 'Durée', unite: 'duree', record: true, calculer: (s) => max(s.map((x) => x.duree_s)) };

export const mesuresParType: Record<TypeExercice, Mesure[]> = {
  charge: [
    { cle: '1rm', libelle: 'Max estimé (1RM)', unite: 'kg', record: true, calculer: (s) => max(s.map((x) => estimer1RM(x.poids, x.reps))) },
    poidsMax,
    {
      cle: 'moyen',
      libelle: 'Poids moyen',
      unite: 'kg',
      record: false,
      calculer: (s) => {
        const lestees = s.filter((x) => x.poids && x.reps);
        const total = lestees.reduce((n, x) => n + x.reps!, 0);
        return total > 0 ? lestees.reduce((n, x) => n + x.poids! * x.reps!, 0) / total : null;
      },
    },
  ],
  poids_du_corps: [
    reps,
    { ...poidsMax, cle: 'lest', libelle: 'Lest max' },
    {
      cle: 'total',
      libelle: 'Reps totales',
      unite: 'reps',
      record: false,
      calculer: (s) => s.reduce((n, x) => n + (x.reps ?? 0), 0) || null,
    },
  ],
  duree: [duree],
  cardio: [{ cle: 'distance', libelle: 'Distance', unite: 'km', record: true, calculer: (s) => max(s.map((x) => x.distance_m)) }, duree],
  intervalles: [duree],
};

export function ecrireMesure(m: Mesure, valeur: number): string {
  if (m.unite === 'duree') return ecrireDuree(valeur * 1000);
  if (m.unite === 'km') return `${ecrireNombre(valeur / 1000)} km`;
  return `${ecrireNombre(Math.round(valeur * 10) / 10)} ${m.unite}`;
}

export const sansEchauffement = <T extends SerieFaite>(series: T[]) => series.filter((s) => s.type !== 'echauffement');

/** Meilleure valeur de chaque mesure à record. */
export function records(type: TypeExercice, series: SerieFaite[]): { mesure: Mesure; valeur: number }[] {
  const comptees = sansEchauffement(series);
  return mesuresParType[type]
    .filter((m) => m.record)
    .flatMap((mesure) => {
      const valeur = mesure.calculer(comptees);
      return valeur === null ? [] : [{ mesure, valeur }];
    });
}

/**
 * Records battus par chaque série d'une séance, par rapport aux séances d'avant et aux séries
 * déjà faites. La première fois qu'on note une mesure n'est pas un record : rien n'est battu.
 */
export function recordsBattus<T extends SerieFaite & { id: number }>(type: TypeExercice, avant: SerieFaite[], faites: T[]) {
  const resultat = new Map<number, { mesure: Mesure; valeur: number }[]>();
  const meilleurs = new Map(records(type, avant).map((r) => [r.mesure.cle, r.valeur]));
  for (const serie of faites) {
    const battus = records(type, [serie]).filter(({ mesure, valeur }) => {
      const meilleur = meilleurs.get(mesure.cle);
      return meilleur !== undefined && valeur > meilleur + 1e-9;
    });
    for (const { mesure, valeur } of battus) meilleurs.set(mesure.cle, valeur);
    if (battus.length > 0) resultat.set(serie.id, battus);
  }
  return resultat;
}

const PALIER_KG = 2.5;

/** Charge à tenter si toutes les séries normales de la dernière fois ont atteint l'objectif. */
export function suggererCharge(
  exercice: { type: TypeExercice; series: number; objectif: number },
  precedentes: SerieFaite[]
): number | null {
  if (exercice.type !== 'charge') return null;
  const normales = precedentes.filter((s) => s.type === 'normale');
  const nbEchauffements = precedentes.filter((s) => s.type === 'echauffement').length;
  if (normales.length === 0 || normales.length + nbEchauffements < exercice.series) return null;
  if (!normales.every((s) => s.poids && s.reps && s.reps >= exercice.objectif)) return null;
  return Math.max(...normales.map((s) => s.poids!)) + PALIER_KG;
}
