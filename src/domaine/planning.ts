import { ajouterJours, dateDe, ecartJours, jourDeSemaine, lundiDe } from './dates.ts';
import { prochaineDeRotation } from './seance.ts';

type Occurrence = { seance_modele_id: number; jour: string };

function joursEntre(du: string, au: string): string[] {
  const jours: string[] = [];
  for (let j = du; j <= au; j = ajouterJours(j, 1)) jours.push(j);
  return jours;
}

export function genererFixe(seances: { id: number; jour: number | null }[], du: string, au: string): Occurrence[] {
  return joursEntre(du, au).flatMap((jour) =>
    seances.filter((s) => s.jour === jourDeSemaine(dateDe(jour))).map((s) => ({ seance_modele_id: s.id, jour }))
  );
}

/** Continue la rotation après `derniereId`, sur les jours d'entraînement choisis. */
export function genererRotation(
  seances: { id: number }[],
  joursEntrainement: number[],
  derniereId: number | null,
  du: string,
  au: string
): Occurrence[] {
  let derniere = derniereId;
  const resultat: Occurrence[] = [];
  for (const jour of joursEntre(du, au)) {
    if (!joursEntrainement.includes(jourDeSemaine(dateDe(jour)))) continue;
    const prochaine = prochaineDeRotation(seances, derniere);
    if (!prochaine) break;
    resultat.push({ seance_modele_id: prochaine.id, jour });
    derniere = prochaine.id;
  }
  return resultat;
}

type Prevue = { id: number; jour: string };
export type Decalage = {
  deplacements: Prevue[];
  /** Jours fixes : séances poussées au-delà du dimanche, à annuler ou à garder. */
  debordent: Prevue[];
};

/** Calcule un décalage sans l'appliquer (règles de l'ADR 0006). `prevues` : séances encore à faire. */
export function calculerDecalage(
  prevues: Prevue[],
  choisie: Prevue,
  cible: string,
  pousser: boolean,
  programme: { mode: 'fixe' | 'rotation'; jours: number[] }
): Decalage {
  const deplacements = [{ id: choisie.id, jour: cible }];
  if (!pousser) return { deplacements, debordent: [] };

  const suivantes = prevues
    .filter((p) => p.id !== choisie.id && p.jour > choisie.jour)
    .sort((a, b) => (a.jour === b.jour ? a.id - b.id : a.jour < b.jour ? -1 : 1));

  if (programme.mode === 'fixe') {
    const ecart = ecartJours(choisie.jour, cible);
    const dimanche = ajouterJours(lundiDe(choisie.jour), 6);
    const glissees = suivantes.filter((p) => p.jour <= dimanche).map((p) => ({ id: p.id, jour: ajouterJours(p.jour, ecart) }));
    return {
      deplacements: [...deplacements, ...glissees.filter((p) => p.jour <= dimanche)],
      debordent: glissees.filter((p) => p.jour > dimanche),
    };
  }

  if (programme.jours.length === 0) return { deplacements, debordent: [] };
  let jour = cible;
  for (const p of suivantes) {
    do jour = ajouterJours(jour, 1);
    while (!programme.jours.includes(jourDeSemaine(dateDe(jour))));
    // Un trou dans le planning absorbe le décalage : inutile d'avancer les séances suivantes.
    if (jour <= p.jour) break;
    deplacements.push({ id: p.id, jour });
  }
  return { deplacements, debordent: [] };
}
