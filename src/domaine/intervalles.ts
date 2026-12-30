export type ConfigIntervalles =
  | { mode: 'tabata'; travail_s: number; repos_s: number; tours: number }
  | { mode: 'emom'; minutes: number }
  | { mode: 'amrap'; minutes: number };

export type EtatIntervalles = {
  phase: 'travail' | 'repos' | 'fini';
  tour: number;
  tours: number;
  restant_ms: number;
};

/** État calculé depuis le temps écoulé : reste juste après une mise en veille. */
export function etatIntervalles(config: ConfigIntervalles, ecoule_ms: number): EtatIntervalles {
  const tours = config.mode === 'tabata' ? config.tours : config.mode === 'emom' ? config.minutes : 1;
  const travail = (config.mode === 'tabata' ? config.travail_s : config.mode === 'emom' ? 60 : config.minutes * 60) * 1000;
  const repos = config.mode === 'tabata' ? config.repos_s * 1000 : 0;
  const cycle = travail + repos;
  // Pas de repos après le dernier tour.
  if (ecoule_ms >= cycle * tours - repos) return { phase: 'fini', tour: tours, tours, restant_ms: 0 };

  const index = Math.floor(ecoule_ms / cycle);
  const dansCycle = ecoule_ms - index * cycle;
  return dansCycle < travail
    ? { phase: 'travail', tour: index + 1, tours, restant_ms: travail - dansCycle }
    : { phase: 'repos', tour: index + 1, tours, restant_ms: cycle - dansCycle };
}
