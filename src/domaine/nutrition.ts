import { ecrireNombre } from './nombres.ts';

export const contenants = [
  { cle: 'gorgee', nom: 'Gorgée' },
  { cle: 'verre', nom: 'Verre' },
  { cle: 'bouteille', nom: 'Bouteille' },
  { cle: 'gourde', nom: 'Gourde' },
] as const;
export type Contenances = Record<(typeof contenants)[number]['cle'], number>;

export const macros = { kcal: 'Calories', proteines: 'Protéines', glucides: 'Glucides', lipides: 'Lipides' } as const;
export type Macro = keyof typeof macros;
export const clesMacros = Object.keys(macros) as Macro[];
export type Macros = Record<Macro, number | null>;

export const uniteMacro = (m: Macro) => (m === 'kcal' ? 'kcal' : 'g');

export const moments = { matin: 'Petit-déj', midi: 'Déjeuner', collation: 'Collation', soir: 'Dîner' } as const;
export type Moment = keyof typeof moments;

export function momentDe(date: Date): Moment {
  const h = date.getHours();
  if (h >= 4 && h < 11) return 'matin';
  if (h >= 11 && h < 15) return 'midi';
  if (h >= 18 && h < 23) return 'soir';
  return 'collation';
}

export type Total = { valeur: number; /** Au moins un repas n'a pas cette valeur. */ partiel: boolean };

export function totaux(repas: Macros[]): Record<Macro, Total> {
  const total = (m: Macro): Total => ({
    valeur: repas.reduce((n, r) => n + (r[m] ?? 0), 0),
    partiel: repas.some((r) => r[m] === null),
  });
  return { kcal: total('kcal'), proteines: total('proteines'), glucides: total('glucides'), lipides: total('lipides') };
}

/** Valeurs pour une quantité, à partir des valeurs pour 100 g. Une valeur inconnue reste inconnue. */
export function pourQuantite(pour100: Macros, grammes: number | null): Macros {
  const calculer = (v: number | null) => (v === null || grammes === null ? null : Math.round(v * grammes) / 100);
  return {
    kcal: calculer(pour100.kcal),
    proteines: calculer(pour100.proteines),
    glucides: calculer(pour100.glucides),
    lipides: calculer(pour100.lipides),
  };
}

export function ecrireMacros(m: Macros): string {
  return clesMacros
    .filter((c) => m[c] !== null)
    .map((c) => (c === 'kcal' ? `${ecrireNombre(Math.round(m[c]!))} kcal` : `${ecrireNombre(Math.round(m[c]!))} g ${macros[c].toLowerCase()}`))
    .join(', ');
}

export const activites = { faible: 'Peu actif', legere: 'Léger', moyenne: 'Actif', forte: 'Très actif' } as const;
export const buts = { perte: 'Perdre du gras', maintien: 'Maintenir', prise: 'Prendre du muscle' } as const;
export type Profil = {
  sexe: 'homme' | 'femme';
  age: number;
  taille_cm: number;
  poids_kg: number;
  activite: keyof typeof activites;
  but: keyof typeof buts;
};
export type Objectifs = Macros & { eau_ml: number | null };

const FACTEUR_ACTIVITE = { faible: 1.2, legere: 1.375, moyenne: 1.55, forte: 1.725 };
const FACTEUR_BUT = { perte: 0.85, maintien: 1, prise: 1.1 };

/**
 * Estimation de départ (Mifflin-St Jeor). null si la formule ne convient pas : moins de 18 ans ou
 * valeurs improbables. Le déficit ne descend jamais sous le métabolisme de base et n'est pas
 * appliqué à quelqu'un déjà en dessous d'un IMC de 18,5.
 */
export function calculerObjectifs(p: Profil): Objectifs | null {
  if (p.age < 18 || p.age > 100 || p.taille_cm < 120 || p.taille_cm > 230 || p.poids_kg < 30 || p.poids_kg > 300) return null;
  const base = 10 * p.poids_kg + 6.25 * p.taille_cm - 5 * p.age + (p.sexe === 'homme' ? 5 : -161);
  const imc = p.poids_kg / (p.taille_cm / 100) ** 2;
  const but = p.but === 'perte' && imc < 18.5 ? 'maintien' : p.but;
  const kcal = Math.round(Math.max(base, base * FACTEUR_ACTIVITE[p.activite] * FACTEUR_BUT[but]) / 10) * 10;
  const proteines = Math.round(p.poids_kg * 1.8);
  const lipides = Math.round((kcal * 0.3) / 9);
  return {
    kcal,
    proteines,
    lipides,
    glucides: Math.max(0, Math.round((kcal - proteines * 4 - lipides * 9) / 4)),
    eau_ml: Math.round((p.poids_kg * 35) / 50) * 50,
  };
}

export const codeBarresValide = (code: string) => /^(\d{8}|\d{12,14})$/.test(code);

/** Réponse d'Open Food Facts (API v3). Tout est vérifié : les données viennent de contributeurs. */
export function lireProduit(reponse: unknown): ({ nom: string } & Macros) | null {
  const produit = objet(objet(reponse)?.product);
  if (!produit) return null;
  const n = objet(produit.nutriments) ?? {};
  const nombre = (cle: string, maximum: number) => {
    const v = n[cle];
    return typeof v === 'number' && v >= 0 && v <= maximum ? Math.round(v * 10) / 10 : null;
  };
  const kj = nombre('energy-kj_100g', 4000);
  const nom = [produit.product_name_fr, produit.product_name].find((x): x is string => typeof x === 'string' && x.trim() !== '');
  return {
    nom: (nom ?? '').trim().slice(0, 100),
    kcal: nombre('energy-kcal_100g', 950) ?? (kj === null ? null : Math.round(kj / 4.184)),
    proteines: nombre('proteins_100g', 100),
    glucides: nombre('carbohydrates_100g', 100),
    lipides: nombre('fat_100g', 100),
  };
}

const objet = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : null);
