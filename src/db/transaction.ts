import type { Db } from './types';

let file: Promise<unknown> = Promise.resolve();

/** Une transaction à la fois : SQLite refuse d'en ouvrir une dans une autre. Ne pas imbriquer. */
export function transaction(db: Db, tache: () => Promise<void>): Promise<void> {
  const resultat = file.then(() => db.withTransactionAsync(tache));
  file = resultat.catch(() => {});
  return resultat;
}
