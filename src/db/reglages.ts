import type { Db } from './types';

export async function lireReglage(db: Db, cle: string): Promise<string | null> {
  const r = await db.getFirstAsync<{ valeur: string }>('SELECT valeur FROM reglage WHERE cle = ?', [cle]);
  return r?.valeur ?? null;
}

export async function ecrireReglage(db: Db, cle: string, valeur: string) {
  await db.runAsync('INSERT OR REPLACE INTO reglage (cle, valeur) VALUES (?, ?)', [cle, valeur]);
}
