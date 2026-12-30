import type { NomIcone } from '../dessins/traces';
import { ajouterJours, lundiDe } from './dates.ts';

export const OBJECTIF_SEANCES = 3;

const compterParSemaine = (jours: string[]) => {
  const semaines = new Map<string, number>();
  for (const j of jours) semaines.set(lundiDe(j), (semaines.get(lundiDe(j)) ?? 0) + 1);
  return semaines;
};

export type Serie = { actuelle: number; meilleure: number; cetteSemaine: number };

/**
 * Semaines d'affilée où l'objectif est atteint. La semaine en cours ajoute 1 dès qu'elle est
 * réussie, et ne casse rien tant qu'elle n'est pas finie.
 */
export function serieDeSemaines(jours: string[], objectif: number, aujourdhui: string): Serie {
  const semaines = compterParSemaine(jours);
  const reussie = (lundi: string) => (semaines.get(lundi) ?? 0) >= objectif;
  const lundi = lundiDe(aujourdhui);

  const longueurAvant = (l: string) => {
    let n = 0;
    for (let x = l; reussie(x); x = ajouterJours(x, -7)) n++;
    return n;
  };
  const actuelle = longueurAvant(reussie(lundi) ? lundi : ajouterJours(lundi, -7));
  let meilleure = 0;
  let courante = 0;
  let precedente = '';
  for (const l of [...semaines.keys()].filter(reussie).sort()) {
    courante = precedente && ajouterJours(precedente, 7) === l ? courante + 1 : 1;
    meilleure = Math.max(meilleure, courante);
    precedente = l;
  }
  return { actuelle, meilleure, cetteSemaine: semaines.get(lundi) ?? 0 };
}

export type Stats = {
  seances: number;
  meilleureSerie: number;
  records: number;
  /** Séances commencées avant 8 h, ou après 21 h. */
  matinales: number;
  tardives: number;
  exercices: number;
  series: number;
  /** Séances de plus d'une heure et demie. */
  longues: number;
};

type Badge = { cle: string; icone: NomIcone; nom: string; description: string; stat: keyof Stats; seuil: number };

export const badges: Badge[] = [
  { cle: 'seance-1', icone: 'cupidon', nom: 'Premier rencard', description: '1 séance terminée', stat: 'seances', seuil: 1 },
  { cle: 'seance-10', icone: 'biceps', nom: 'Ça devient sérieux', description: '10 séances terminées', stat: 'seances', seuil: 10 },
  { cle: 'seance-50', icone: 'bague', nom: 'Fiançailles', description: '50 séances terminées', stat: 'seances', seuil: 50 },
  { cle: 'seance-100', icone: 'alliances', nom: 'Mariage avec la fonte', description: '100 séances terminées', stat: 'seances', seuil: 100 },
  { cle: 'serie-2', icone: 'etincelle', nom: 'Étincelle', description: '2 semaines réussies d’affilée', stat: 'meilleureSerie', seuil: 2 },
  { cle: 'serie-4', icone: 'passion', nom: 'Passion', description: '4 semaines réussies d’affilée', stat: 'meilleureSerie', seuil: 4 },
  { cle: 'serie-12', icone: 'volcan', nom: 'Amour brûlant', description: '12 semaines réussies d’affilée', stat: 'meilleureSerie', seuil: 12 },
  { cle: 'record-1', icone: 'trophee', nom: 'Premier record', description: '1 record battu', stat: 'records', seuil: 1 },
  { cle: 'record-25', icone: 'couronne', nom: 'Collectionneur', description: '25 records battus', stat: 'records', seuil: 25 },
  { cle: 'series-500', icone: 'haltere', nom: 'Forçat', description: '500 séries validées', stat: 'series', seuil: 500 },
  { cle: 'exercices-20', icone: 'papillon', nom: 'Papillon', description: '20 exercices différents', stat: 'exercices', seuil: 20 },
  { cle: 'matin-5', icone: 'coq', nom: 'Le coq', description: '5 séances avant 8 h', stat: 'matinales', seuil: 5 },
  { cle: 'soir-5', icone: 'hibou', nom: 'Le hibou', description: '5 séances après 21 h', stat: 'tardives', seuil: 5 },
  { cle: 'longue-1', icone: 'tortue', nom: 'Fallait pas me lancer', description: '1 séance de plus d’une heure et demie', stat: 'longues', seuil: 1 },
];

export const badgesObtenus = (s: Stats) => badges.filter((b) => s[b.stat] >= b.seuil);
