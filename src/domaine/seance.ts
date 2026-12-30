type ExerciceEnchaine = { repos_s: number; enchaine_suivant: number };

/**
 * Repos à lancer après une série, en secondes. null au milieu d'un superset :
 * on enchaîne, et seul le dernier exercice du groupe lance le repos.
 */
export function reposApres(exercices: ExerciceEnchaine[], index: number): number | null {
  const enchaine = exercices[index].enchaine_suivant === 1 && index < exercices.length - 1;
  if (enchaine || exercices[index].repos_s <= 0) return null;
  return exercices[index].repos_s;
}

/** Séance suivante d'une rotation, après la dernière faite. */
export function prochaineDeRotation<T extends { id: number }>(
  seances: T[],
  derniereId: number | null
): T | null {
  if (seances.length === 0) return null;
  const index = seances.findIndex((s) => s.id === derniereId);
  return seances[(index + 1) % seances.length];
}
