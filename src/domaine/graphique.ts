/** Graduations rondes qui encadrent les valeurs, de 3 à 6 lignes. */
export function graduations(min: number, max: number): number[] {
  const etendue = max - min || Math.abs(max) * 0.1 || 1;
  const brut = etendue / 3;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map((f) => f * puissance).find((p) => p >= brut)!;
  const debut = Math.max(0, Math.floor((min === max ? min - pas : min) / pas));
  const fin = Math.ceil((min === max ? max + pas : max) / pas);
  return Array.from({ length: fin - debut + 1 }, (_, i) => Number(((debut + i) * pas).toPrecision(12)));
}
