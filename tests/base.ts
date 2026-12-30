import { DatabaseSync } from 'node:sqlite';

import { migrer } from '../src/db/migrations.ts';
import type { Db } from '../src/db/types';

/** Vraie base SQLite en mémoire, avec la même interface qu'expo-sqlite. */
export async function baseDeTest(): Promise<Db> {
  const sqlite = new DatabaseSync(':memory:');
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    getAllAsync: async (sql: string, p: any[] = []) => sqlite.prepare(sql).all(...p).map((l) => ({ ...l })),
    getFirstAsync: async (sql: string, p: any[] = []) => {
      const l = sqlite.prepare(sql).get(...p);
      return l ? { ...l } : null;
    },
    runAsync: async (sql: string, p: any[] = []) => {
      const r = sqlite.prepare(sql).run(...p);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    withTransactionAsync: async (tache: () => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await tache();
        sqlite.exec('COMMIT');
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as Db;
  await migrer(db);
  return db;
}
