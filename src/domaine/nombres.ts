/** Lit une saisie française (« 62,5 »). Vide ou invalide : null, jamais 0. */
export function lireNombre(saisie: string): number | null {
  const texte = saisie.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$/.test(texte)) return null;
  return Number(texte);
}

export function ecrireNombre(valeur: number | null | undefined): string {
  if (valeur == null) return '';
  return String(Math.round(valeur * 100) / 100).replace('.', ',');
}

export function ecrireDuree(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** « 1 séance », « 3 séances ». Préciser le pluriel quand il ne prend pas un simple « s ». */
export function compter(n: number, singulier: string, pluriel = `${singulier}s`): string {
  return `${ecrireNombre(n)} ${n >= 2 ? pluriel : singulier}`;
}
