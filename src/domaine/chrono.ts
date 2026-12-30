import { etatIntervalles, type ConfigIntervalles } from './intervalles.ts';
import { lireNombre } from './nombres.ts';

export type ModeChrono = 'libre' | 'tabata' | 'emom' | 'amrap';
export type Champs = { travail: string; repos: string; tours: string; minutes: string };
/** `cumul` : temps écoulé avant la dernière pause. `reprise` : heure de la dernière reprise, null en pause. */
export type Chrono = { mode: ModeChrono; champs: Champs; cumul: number; reprise: number | null };

export const CHRONO_NEUF: Chrono = {
  mode: 'libre',
  champs: { travail: '20', repos: '10', tours: '8', minutes: '10' },
  cumul: 0,
  reprise: null,
};

export function etatChrono({ mode, champs, cumul, reprise }: Chrono, maintenant: number) {
  const ecoule = cumul + (reprise === null ? 0 : Math.max(0, maintenant - reprise));
  const entier = (cle: keyof Champs) => Math.round(lireNombre(champs[cle]) ?? 0);
  const config: ConfigIntervalles | null =
    mode === 'libre'
      ? null
      : mode === 'tabata'
        ? { mode, travail_s: entier('travail'), repos_s: entier('repos'), tours: entier('tours') }
        : { mode, minutes: entier('minutes') };
  const valide = !config || (config.mode === 'tabata' ? config.travail_s > 0 && config.tours > 0 : config.minutes > 0);
  const etat = config && valide ? etatIntervalles(config, ecoule) : null;
  const fini = etat?.phase === 'fini';
  // Part restante de la phase. En chronomètre libre, l'anneau fait un tour par minute.
  const phase_s = !config || !etat ? 0 : config.mode === 'tabata' ? (etat.phase === 'repos' ? config.repos_s : config.travail_s) : config.mode === 'emom' ? 60 : config.minutes * 60;
  const part = etat ? (fini || phase_s === 0 ? 0 : etat.restant_ms / (phase_s * 1000)) : (ecoule % 60_000) / 60_000;
  return {
    etat,
    valide,
    fini,
    part,
    /** Démarré au moins une fois depuis la remise à zéro. */
    lance: cumul > 0 || reprise !== null,
    affiche_ms: etat ? (fini ? 0 : etat.restant_ms + 999) : ecoule,
  };
}
