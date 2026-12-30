import { muscles, typesExercice, type Exercice, type Muscle } from './exercices.ts';

const VERSION = 1;
/** Au-delà, le QR devient trop dense pour être lu d'un téléphone à l'autre. */
export const MAX_QR = 1200;
export const MAX_FICHIER = 500_000;
const PREFIXE_PERSO = '#';

export type ExercicePartage = Pick<Exercice, 'id'> & { series: number; objectif: number; repos_s: number; enchaine_suivant: number };
export type Partage = {
  nom: string;
  mode: 'fixe' | 'rotation';
  jours: number[];
  seances: { nom: string; jour: number | null; exercices: ExercicePartage[] }[];
  /** Exercices personnels cités par les séances. */
  perso: Exercice[];
};

/** JSON compact, en ASCII pour que tous les lecteurs de QR le rendent à l'identique. */
export function ecrirePartage(p: Partage): string {
  const index = new Map(p.perso.map((e, i) => [e.id, `${PREFIXE_PERSO}${i}`]));
  const contenu = {
    app: 'pecs-and-love',
    v: VERSION,
    n: p.nom,
    m: p.mode,
    j: p.jours,
    s: p.seances.map((s) => [
      s.nom,
      s.jour,
      s.exercices.map((e) => [index.get(e.id) ?? e.id, e.series, e.objectif, e.repos_s, e.enchaine_suivant]),
    ]),
    x: p.perso.map((e) => [e.nom, e.type, e.materiel, e.principaux, e.secondaires, e.consigne]),
  };
  return JSON.stringify(contenu).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

const invalide = () => new Error('Ce code ou ce fichier n’est pas un programme Pecs & Love valide.');

function verifier(condition: unknown): asserts condition {
  if (!condition) throw invalide();
}
const texte = (v: unknown, max: number, vide = false): string => {
  verifier(typeof v === 'string' && v.length <= max && (vide || v.trim() !== ''));
  return v as string;
};
const entier = (v: unknown, min: number, max: number): number => {
  verifier(Number.isInteger(v) && (v as number) >= min && (v as number) <= max);
  return v as number;
};
const liste = (v: unknown, max: number): unknown[] => {
  verifier(Array.isArray(v) && v.length <= max);
  return v as unknown[];
};
const muscle = (v: unknown): Muscle => {
  verifier(typeof v === 'string' && Object.keys(muscles).includes(v));
  return v as Muscle;
};

/** Vérifie tout : le contenu vient d'un autre téléphone, ou de n'importe où. */
export function lirePartage(brut: string, catalogue: ReadonlySet<string>): Partage {
  verifier(brut.length <= MAX_FICHIER);
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(brut);
  } catch {
    throw invalide();
  }
  verifier(typeof c === 'object' && c !== null && c.app === 'pecs-and-love' && typeof c.v === 'number');
  if (c.v > VERSION) throw new Error('Ce programme vient d’une version plus récente. Mets d’abord l’app à jour.');

  const perso = liste(c.x, 100).map((brutExercice, i): Exercice => {
    const [nom, type, materiel, principaux, secondaires, consigne] = liste(brutExercice, 6);
    verifier(typeof type === 'string' && Object.keys(typesExercice).includes(type));
    return {
      id: `${PREFIXE_PERSO}${i}`,
      nom: texte(nom, 100),
      type: type as Exercice['type'],
      materiel: texte(materiel, 100, true),
      principaux: liste(principaux, 16).map(muscle),
      secondaires: liste(secondaires, 16).map(muscle),
      consigne: texte(consigne, 1000, true),
    };
  });
  const connus = new Set([...catalogue, ...perso.map((e) => e.id)]);
  const seances = liste(c.s, 50).map((brutSeance) => {
    const [nom, jour, exercices] = liste(brutSeance, 3);
    return {
      nom: texte(nom, 100),
      jour: jour === null ? null : entier(jour, 1, 7),
      exercices: liste(exercices, 50).map((brutLigne) => {
        const [id, series, objectif, repos, enchaine] = liste(brutLigne, 5);
        if (typeof id === 'string' && !connus.has(id) && /^[a-z0-9-]+$/.test(id)) {
          throw new Error('Ce programme contient un exercice que ton app ne connaît pas. Mets-la à jour.');
        }
        verifier(typeof id === 'string' && connus.has(id));
        return {
          id,
          series: entier(series, 1, 20),
          objectif: entier(objectif, 1, 36_000),
          repos_s: entier(repos, 0, 3600),
          enchaine_suivant: entier(enchaine, 0, 1),
        };
      }),
    };
  });
  verifier(seances.length > 0 && (c.m === 'fixe' || c.m === 'rotation'));
  const jours = [...new Set(liste(c.j, 7).map((j) => entier(j, 1, 7)))].sort();
  verifier(c.m === 'fixe' || jours.length > 0);
  return { nom: texte(c.n, 100), mode: c.m as Partage['mode'], jours, seances, perso };
}
