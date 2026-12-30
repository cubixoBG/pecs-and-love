import { ajouterJours } from './dates.ts';

export const zones = {
  bras: 'Bras',
  epaules: 'Épaules',
  poitrine: 'Poitrine',
  taille: 'Taille',
  hanches: 'Hanches',
  cuisse: 'Cuisse',
  mollet: 'Mollet',
} as const;
export type Zone = keyof typeof zones;

/** Moyenne des pesées des 7 derniers jours, pour chaque pesée (triées par jour). */
export function moyenne7Jours(pesees: { jour: string; kg: number }[]): { jour: string; kg: number }[] {
  return pesees.map(({ jour }) => {
    const debut = ajouterJours(jour, -6);
    const fenetre = pesees.filter((p) => p.jour >= debut && p.jour <= jour);
    return { jour, kg: fenetre.reduce((n, p) => n + p.kg, 0) / fenetre.length };
  });
}

const minutes = (heure: string) => Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3));

/** Durée d'une nuit en minutes. Un coucher « après » le lever a eu lieu la veille. */
export function dureeNuit(coucher: string, lever: string): number {
  return (minutes(lever) - minutes(coucher) + 1440) % 1440;
}

export function ecrireHeures(min: number): string {
  return `${Math.floor(min / 60)} h ${String(Math.round(min) % 60).padStart(2, '0')}`;
}

/** Qualité d'une nuit, de 1 à 5. */
export const qualites = ['Horrible', 'Bof', 'Correcte', 'Bonne', 'Parfaite'];
export const SOMMEIL_VISE_MIN = 480;
