import type { NomAvatar } from '../dessins/avatars';
import { ecartJours, jourLocal } from './dates.ts';

/** Exercices du classement de force. `exercice` : identifiant du catalogue, les variantes ne comptent pas. */
export const EXOS_FORCE = [
  { valeur: 'developpe_couche', exercice: 'developpe-couche', libelle: 'Développé couché', au: 'au développé couché' },
  { valeur: 'squat', exercice: 'squat', libelle: 'Squat', au: 'au squat' },
  { valeur: 'souleve_de_terre', exercice: 'souleve-de-terre', libelle: 'Soulevé de terre', au: 'au soulevé de terre' },
] as const;
export type ExoForce = (typeof EXOS_FORCE)[number]['valeur'];
/** Charge la plus lourde soulevée, en kg. null : pas encore de record. */
export type Records = Record<ExoForce, number | null>;

/** Seules données qui quittent le téléphone, avec le nom et le perso. */
export type Score = { semaine: string; seances: number; serie: number; records: Records };

export type Pote = Records & {
  id: string;
  nom: string;
  perso: NomAvatar;
  seances: number;
  /** Semaines réussies d'affilée. */
  serie: number;
  /** Dernière visite, en millisecondes. */
  vu_le: number;
  moi: boolean;
};

export type Profil = { nom: string; perso: NomAvatar };
export type Critere = 'seances' | 'serie' | ExoForce;

/** Du meilleur au moins bon, sans record en dernier. Les ex æquo ont le même rang (1, 1, 3) et sont affichés par nom. */
export function classer(potes: Pote[], critere: Critere): (Pote & { rang: number })[] {
  const score = (p: Pote) => p[critere] ?? 0;
  return [...potes]
    .sort((a, b) => score(b) - score(a) || a.nom.localeCompare(b.nom, 'fr') || (a.id < b.id ? -1 : 1))
    .map((p) => ({ ...p, rang: 1 + potes.filter((x) => score(x) > score(p)).length }));
}

/** Ma meilleure place parmi les exercices de force. À égalité, le premier de la liste. null sans aucun record. */
export function maPlaceForce(potes: Pote[]) {
  const places = EXOS_FORCE.flatMap((exo) => {
    const moi = classer(potes, exo.valeur).find((p) => p.moi);
    const kg = moi?.[exo.valeur];
    return moi && kg ? [{ exo, rang: moi.rang, kg }] : [];
  });
  return places.sort((a, b) => a.rang - b.rang)[0] ?? null;
}

/** « vu à l'instant », « vu il y a 3 h », « vu hier ». Une heure en avance, si le téléphone retarde, vaut « à l'instant ». */
export function ecrireVu(vu_le: number, maintenant: number | Date): string {
  const minutes = Math.floor((Number(maintenant) - vu_le) / 60_000);
  if (minutes < 1) return 'vu à l’instant';
  if (minutes < 60) return `vu il y a ${minutes} min`;
  const jours = ecartJours(jourLocal(new Date(vu_le)), jourLocal(new Date(maintenant)));
  if (jours === 0) return `vu il y a ${Math.floor(minutes / 60)} h`;
  return jours === 1 ? 'vu hier' : `vu il y a ${jours} jours`;
}
