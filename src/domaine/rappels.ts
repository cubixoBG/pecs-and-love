import { ajouterJours, dateDe, jourDeSemaine, jourLocal } from './dates.ts';

export type ReglagesRappels = {
  seance: { actif: boolean; heure: string };
  eau: { actif: boolean; debut: string; fin: string; intervalle_h: number };
  complements: { actif: boolean; heure: string };
  repas: { actif: boolean; heure: string };
  coucher: { actif: boolean; heure: string };
  pesee: { actif: boolean; heure: string; jour: number };
  bilan: { actif: boolean; heure: string };
};
export type TypeRappel = keyof ReglagesRappels;

export const rappelsParDefaut: ReglagesRappels = {
  seance: { actif: true, heure: '09:00' },
  eau: { actif: true, debut: '10:00', fin: '20:00', intervalle_h: 2 },
  complements: { actif: true, heure: '12:30' },
  repas: { actif: true, heure: '20:30' },
  coucher: { actif: true, heure: '22:30' },
  pesee: { actif: true, heure: '08:00', jour: 1 },
  bilan: { actif: true, heure: '19:00' },
};

/** Lit « 18:30 », « 18h30 », « 18h » ou « 18 ». Invalide : null. */
export function lireHeure(saisie: string): string | null {
  const m = /^(\d{1,2})(?:\s*[:h]\s*(\d{2})?)?$/i.exec(saisie.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export type Rappel = {
  /** Contient tout ce qui change le rappel : même id, même rappel. */
  id: string;
  type: TypeRappel;
  date: number;
  titre: string;
  corps: string;
  planifieeId?: number;
};

const minutes = (heure: string) => Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3));
const JOURS_PROGRAMMES = 14;

/** Tous les rappels des 14 prochains jours (ADR 0005). */
export function calculerRappels(
  r: ReglagesRappels,
  prevues: { id: number; nom: string; jour: string }[],
  maintenant: Date,
  /** Compléments suivis ; `pris` vaut pour aujourd'hui. */
  complements: { nom: string; pris: number }[] = []
): Rappel[] {
  const rappels: Rappel[] = [];
  const ajouter = (type: TypeRappel, jour: string, minute: number, titre: string, corps: string, seance?: { id: number; nom: string }, variante?: string) => {
    const d = dateDe(jour);
    const date = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, minute).getTime();
    if (date <= maintenant.getTime()) return;
    const id = ['rappel', type, jour, minute, ...(seance ? [seance.id, seance.nom] : []), ...(variante ? [variante] : [])].join('|');
    rappels.push({ id, type, date, titre, corps, ...(seance && { planifieeId: seance.id }) });
  };

  const aujourdhui = jourLocal(maintenant);
  for (let n = 0; n < JOURS_PROGRAMMES; n++) {
    const jour = ajouterJours(aujourdhui, n);
    if (r.seance.actif) {
      for (const p of prevues.filter((x) => x.jour === jour)) {
        ajouter('seance', jour, minutes(r.seance.heure), `Aujourd’hui : ${p.nom}`, 'Pecs & Love t’attend, viens faire un câlin à la barre.', p);
      }
    }
    if (r.eau.actif) {
      for (let m = minutes(r.eau.debut); m <= minutes(r.eau.fin); m += Math.max(1, r.eau.intervalle_h) * 60) {
        ajouter('eau', jour, m, 'Un verre d’eau ?', 'Tes muscles ont soif.');
      }
    }
    // Aujourd'hui, seulement ce qui reste à prendre.
    const aPrendre = complements.filter((c) => n > 0 || !c.pris).map((c) => c.nom).join(', ');
    if (r.complements.actif && aPrendre) {
      ajouter('complements', jour, minutes(r.complements.heure), 'Tes compléments t’attendent', `À prendre : ${aPrendre}.`, undefined, aPrendre);
    }
    if (r.repas.actif) ajouter('repas', jour, minutes(r.repas.heure), 'Et les protéines ?', 'Pense à faire le point sur tes repas du jour.');
    if (r.coucher.actif) ajouter('coucher', jour, minutes(r.coucher.heure), 'Au lit, mon cœur', 'Les muscles poussent la nuit.');
    if (r.pesee.actif && jourDeSemaine(dateDe(jour)) === r.pesee.jour) {
      ajouter('pesee', jour, minutes(r.pesee.heure), 'C’est l’heure de la pesée', 'À jeun, c’est plus fiable.');
    }
    if (r.bilan.actif && jourDeSemaine(dateDe(jour)) === 7) {
      ajouter('bilan', jour, minutes(r.bilan.heure), 'Ton bilan de la semaine est prêt', 'Séances, records, sommeil : viens voir.');
    }
  }
  return rappels;
}
