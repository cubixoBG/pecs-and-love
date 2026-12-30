/** `fin` : heure d'arrivée à 0 quand il tourne. `restant_ms` : ce qui reste quand il est en pause. */
export type Minuteur = { total_s: number; fin: number | null; restant_ms: number | null };
export type EtatMinuteur = { phase: 'pret' | 'encours' | 'pause' | 'fini'; restant_ms: number };

export const MAX_MINUTEUR_S = 10 * 3600;
/** Après ce délai, un minuteur terminé revient à sa durée de départ. */
const OUBLI_MS = 10 * 60_000;

export function etatMinuteur(m: Minuteur, maintenant: number): EtatMinuteur {
  const pret: EtatMinuteur = { phase: 'pret', restant_ms: m.total_s * 1000 };
  if (m.restant_ms !== null) return { phase: 'pause', restant_ms: m.restant_ms };
  if (m.fin === null || maintenant - m.fin > OUBLI_MS) return pret;
  return m.fin > maintenant ? { phase: 'encours', restant_ms: m.fin - maintenant } : { phase: 'fini', restant_ms: 0 };
}
