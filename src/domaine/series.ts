import type { TypeExercice } from './exercices';
import { ecrireDuree, ecrireNombre } from './nombres.ts';
import type { SerieFaite } from './progression';

/** « 62,5 kg × 8 », « 15 reps + 5 kg », « 1:30 », « 5,2 km en 28:00 » */
export function ecrireSerie(type: TypeExercice, s: SerieFaite): string {
  const poids = s.poids ? `${ecrireNombre(s.poids)} kg` : '';
  const duree = s.duree_s ? ecrireDuree(s.duree_s * 1000) : '';
  let texte: string;
  if (type === 'charge') texte = poids ? `${poids} × ${s.reps}` : `${s.reps} reps`;
  else if (type === 'poids_du_corps') texte = `${s.reps} reps${poids && ` + ${poids}`}`;
  else if (s.distance_m) texte = `${ecrireNombre(s.distance_m / 1000)} km en ${duree}`;
  else texte = duree + (poids && ` + ${poids}`);
  return s.type === 'echauffement' ? `${texte} (échauf.)` : texte;
}
