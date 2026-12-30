import { compter, ecrireNombre } from './nombres.ts';
import { clesMacros, pourQuantite, totaux, type Macros } from './nutrition.ts';
import { tableAliments } from './tableAliments.ts';

export type Portion = { nom: string; g: number };
/** Aliment proposé dans la recherche. Valeurs pour 100 g. */
export type Aliment = Macros & { cle: string; nom: string; portions: Portion[]; synonymes: string };

/**
 * Aliment d'un repas ou d'un favori. Valeurs pour 100 g, copiées : l'historique ne bouge pas si la table change.
 * `portion` à null : quantité saisie en grammes.
 */
export type AlimentChoisi = Macros & { cle: string; nom: string; grammes: number; portion: string | null; portion_g: number | null };

/** Clé d'une saisie à la main : ses valeurs sont celles d'une portion, dont le poids est inconnu. */
export const LIBRE = 'libre';

const nombre = (t: string) => (t === '' ? null : Number(t));

export const aliments: Aliment[] = tableAliments.split('\n').map((ligne) => {
  const [cle, nom, kcal, proteines, glucides, lipides, portions, synonymes] = ligne.split('|');
  return {
    cle, nom, synonymes,
    kcal: nombre(kcal), proteines: nombre(proteines), glucides: nombre(glucides), lipides: nombre(lipides),
    portions: portions ? portions.split(';').map((p) => ({ nom: p.split('=')[0], g: Number(p.split('=')[1]) })) : [],
  };
});

export const alimentLibre = (nom: string, m: Macros): AlimentChoisi => ({ ...m, cle: LIBRE, nom, grammes: 100, portion: 'portion', portion_g: 100 });

export const alimentProduit = (p: Macros & { code: string; nom: string }): Aliment => ({
  cle: `p${p.code}`, nom: p.nom, portions: [], synonymes: '',
  kcal: p.kcal, proteines: p.proteines, glucides: p.glucides, lipides: p.lipides,
});

// Recherche

const PETITS_MOTS = new Set(['a', 'au', 'aux', 'd', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les', 'un', 'une']);

/** Mots sans accent, sans majuscule et sans pluriel. */
function mots(texte: string): string[] {
  return texte
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((m) => m !== '' && !PETITS_MOTS.has(m))
    .map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m));
}

export type Index = { aliment: Aliment; nom: string[]; synonymes: string[] }[];
export const indexer = (liste: Aliment[]): Index =>
  liste.map((aliment) => ({ aliment, nom: mots(aliment.nom), synonymes: mots(aliment.synonymes) }));

/** Chaque mot tapé doit être le début d'un mot de l'aliment, dans n'importe quel ordre. À égalité, l'ordre de la liste. */
export function chercher(index: Index, saisie: string): Aliment[] {
  const cherches = mots(saisie);
  if (cherches.length === 0) return [];
  const trouves: { aliment: Aliment; points: number }[] = [];
  for (const { aliment, nom, synonymes } of index) {
    let points = 0;
    for (const m of cherches) {
      const tous = [...nom, ...synonymes];
      const p = nom[0] === m ? 6 : tous.includes(m) ? 4 : nom[0]?.startsWith(m) ? 2 : tous.some((x) => x.startsWith(m)) ? 1 : 0;
      if (p === 0) {
        points = 0;
        break;
      }
      points += p;
    }
    if (points > 0) trouves.push({ aliment, points });
  }
  return trouves.sort((a, b) => b.points - a.points).map((t) => t.aliment);
}

// Quantités

/** Première quantité proposée : une portion, sinon 100 g. */
export function choisir(a: Aliment): AlimentChoisi {
  const portion = a.portions[0];
  return {
    cle: a.cle, nom: a.nom, grammes: portion?.g ?? 100, portion: portion?.nom ?? null, portion_g: portion?.g ?? null,
    kcal: a.kcal, proteines: a.proteines, glucides: a.glucides, lipides: a.lipides,
  };
}

export const apports = (a: AlimentChoisi): Macros => pourQuantite(a, a.grammes);

/** « petites boîtes », « cuillères à soupe » : tout s'accorde jusqu'au premier petit mot. */
function auPluriel(portion: string): string {
  const parts = portion.split(' ');
  const fin = parts.findIndex((m) => ['à', 'de', 'au', 'aux'].includes(m));
  return parts.map((m, i) => ((fin !== -1 && i >= fin) || /[sxz]$/.test(m) ? m : m + (/eau$/.test(m) ? 'x' : 's'))).join(' ');
}

/** « 2 tranches (80 g) », « 150 g ». */
export function ecrireQuantite(a: AlimentChoisi): string {
  const poids = `${ecrireNombre(a.grammes)} g`;
  if (!a.portion || !a.portion_g) return poids;
  const compte = compter(a.grammes / a.portion_g, a.portion, auPluriel(a.portion));
  return a.cle === LIBRE ? compte : `${compte} (${poids})`;
}

/** Ce qu'on enregistre pour le repas entier : la somme de ce qui est connu, null seulement si rien ne l'est. */
export function totalRepas(choisis: AlimentChoisi[]): Macros & { quantite_g: number | null } {
  const lignes = choisis.map(apports);
  const somme = totaux(lignes);
  const total: Macros = { kcal: null, proteines: null, glucides: null, lipides: null };
  for (const m of clesMacros) if (lignes.some((l) => l[m] !== null)) total[m] = Math.round(somme[m].valeur * 100) / 100;
  const pese = choisis.every((a) => a.cle !== LIBRE || a.portion === null);
  return { ...total, quantite_g: pese ? Math.round(choisis.reduce((n, a) => n + a.grammes, 0) * 10) / 10 : null };
}

/** « Poulet, riz blanc, brocoli ». Les détails après la virgule et les taux de matière grasse sont retirés. */
export function nomAuto(choisis: AlimentChoisi[]): string {
  // Un produit scanné ou une saisie à la main garde son nom tel quel : c'est souvent une marque.
  const noms = choisis.map((a, i) => {
    if (!/^[cu]\d/.test(a.cle)) return a.nom;
    const court = a.nom.split(',')[0].replace(/ \d.*%.*$/, '');
    return i > 0 ? court[0].toLowerCase() + court.slice(1) : court;
  });
  const uniques = noms.filter((n, i) => noms.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i);
  const reste = uniques.length - 3;
  return uniques.slice(0, 3).join(', ') + (reste > 0 ? ` et ${compter(reste, 'autre')}` : '');
}
