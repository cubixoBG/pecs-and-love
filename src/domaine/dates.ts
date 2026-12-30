export const joursSemaine = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

/** Jour local au format AAAA-MM-JJ (ADR 0006). */
export function jourLocal(date: Date): string {
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${mois}-${String(date.getDate()).padStart(2, '0')}`;
}

/** 1 = lundi ... 7 = dimanche. */
export function jourDeSemaine(date: Date): number {
  return date.getDay() || 7;
}

export function dateDe(jour: string): Date {
  const [a, m, j] = jour.split('-').map(Number);
  return new Date(a, m - 1, j);
}

export function ajouterJours(jour: string, n: number): string {
  const d = dateDe(jour);
  return jourLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

/** Nombre de jours de a vers b. L'arrondi absorbe les changements d'heure. */
export function ecartJours(a: string, b: string): number {
  return Math.round((dateDe(b).getTime() - dateDe(a).getTime()) / 86_400_000);
}

export function lundiDe(jour: string): string {
  return ajouterJours(jour, 1 - jourDeSemaine(dateDe(jour)));
}

/** « mardi 5/01 » */
export function ecrireJour(jour: string): string {
  const d = dateDe(jour);
  return `${joursSemaine[jourDeSemaine(d) - 1].toLowerCase()} ${d.getDate()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}
