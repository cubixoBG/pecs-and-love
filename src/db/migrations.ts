import type { Db } from './types';

// Migrations additives uniquement (ADR 0002) : ne jamais modifier une entrée déjà publiée.
const migrations = [
  `CREATE TABLE reglage (cle TEXT PRIMARY KEY NOT NULL, valeur TEXT NOT NULL);`,

  `CREATE TABLE exercice_perso (
    id TEXT PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    type TEXT NOT NULL,
    materiel TEXT NOT NULL,
    principaux TEXT NOT NULL,
    secondaires TEXT NOT NULL,
    consigne TEXT NOT NULL
  );
  CREATE TABLE programme (
    id INTEGER PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('fixe', 'rotation')),
    jours TEXT NOT NULL DEFAULT '[]',
    actif INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE seance_modele (
    id INTEGER PRIMARY KEY NOT NULL,
    programme_id INTEGER NOT NULL REFERENCES programme(id) ON DELETE CASCADE,
    nom TEXT NOT NULL,
    position INTEGER NOT NULL,
    jour INTEGER
  );
  CREATE TABLE exercice_modele (
    id INTEGER PRIMARY KEY NOT NULL,
    seance_modele_id INTEGER NOT NULL REFERENCES seance_modele(id) ON DELETE CASCADE,
    exercice_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    series INTEGER NOT NULL,
    objectif INTEGER NOT NULL,
    repos_s INTEGER NOT NULL,
    enchaine_suivant INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE seance_realisee (
    id INTEGER PRIMARY KEY NOT NULL,
    seance_modele_id INTEGER REFERENCES seance_modele(id) ON DELETE SET NULL,
    nom TEXT NOT NULL,
    jour TEXT NOT NULL,
    debut INTEGER NOT NULL,
    fin INTEGER
  );
  CREATE TABLE exercice_realise (
    id INTEGER PRIMARY KEY NOT NULL,
    seance_realisee_id INTEGER NOT NULL REFERENCES seance_realisee(id) ON DELETE CASCADE,
    exercice_id TEXT NOT NULL,
    nom TEXT NOT NULL,
    type TEXT NOT NULL,
    position INTEGER NOT NULL,
    series INTEGER NOT NULL,
    objectif INTEGER NOT NULL,
    repos_s INTEGER NOT NULL,
    enchaine_suivant INTEGER NOT NULL
  );
  CREATE TABLE serie (
    id INTEGER PRIMARY KEY NOT NULL,
    exercice_realise_id INTEGER NOT NULL REFERENCES exercice_realise(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    type TEXT NOT NULL DEFAULT 'normale',
    poids REAL,
    reps INTEGER,
    duree_s INTEGER,
    distance_m REAL,
    rpe REAL,
    note TEXT,
    faite_a INTEGER NOT NULL,
    UNIQUE (exercice_realise_id, position)
  );
  CREATE INDEX idx_exercice_realise ON exercice_realise (exercice_id, seance_realisee_id);`,

  `CREATE TABLE seance_planifiee (
    id INTEGER PRIMARY KEY NOT NULL,
    seance_modele_id INTEGER NOT NULL REFERENCES seance_modele(id) ON DELETE CASCADE,
    jour TEXT NOT NULL,
    jour_origine TEXT NOT NULL,
    statut TEXT NOT NULL DEFAULT 'prevue' CHECK (statut IN ('prevue', 'faite', 'sautee')),
    seance_realisee_id INTEGER REFERENCES seance_realisee(id) ON DELETE SET NULL
  );
  CREATE INDEX idx_seance_planifiee ON seance_planifiee (jour);`,

  `CREATE TABLE eau (id INTEGER PRIMARY KEY NOT NULL, jour TEXT NOT NULL, ml INTEGER NOT NULL);
  CREATE INDEX idx_eau ON eau (jour);
  CREATE TABLE produit (
    code TEXT PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    kcal REAL,
    proteines REAL,
    glucides REAL,
    lipides REAL
  );
  CREATE TABLE favori (
    id INTEGER PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    kcal REAL,
    proteines REAL,
    glucides REAL,
    lipides REAL
  );
  CREATE TABLE repas (
    id INTEGER PRIMARY KEY NOT NULL,
    jour TEXT NOT NULL,
    moment TEXT NOT NULL,
    nom TEXT NOT NULL,
    quantite_g REAL,
    kcal REAL,
    proteines REAL,
    glucides REAL,
    lipides REAL,
    cheat INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_repas ON repas (jour);`,

  `CREATE TABLE pesee (jour TEXT PRIMARY KEY NOT NULL, kg REAL NOT NULL);
  CREATE TABLE mensuration (
    jour TEXT NOT NULL,
    zone TEXT NOT NULL,
    cm REAL NOT NULL,
    PRIMARY KEY (jour, zone)
  );
  CREATE TABLE photo (id INTEGER PRIMARY KEY NOT NULL, jour TEXT NOT NULL, fichier TEXT NOT NULL);
  CREATE TABLE nuit (
    jour TEXT PRIMARY KEY NOT NULL,
    coucher TEXT NOT NULL,
    lever TEXT NOT NULL,
    qualite INTEGER,
    source TEXT NOT NULL DEFAULT 'manuel'
  );
  CREATE TABLE complement (id INTEGER PRIMARY KEY NOT NULL, nom TEXT NOT NULL, actif INTEGER NOT NULL DEFAULT 1);
  CREATE TABLE complement_pris (
    complement_id INTEGER NOT NULL REFERENCES complement(id) ON DELETE CASCADE,
    jour TEXT NOT NULL,
    PRIMARY KEY (complement_id, jour)
  );`,

  // Aliments d'un repas ou d'un favori. kcal et macros : valeurs pour 100 g.
  `CREATE TABLE aliment_repas (
    id INTEGER PRIMARY KEY NOT NULL,
    repas_id INTEGER REFERENCES repas(id) ON DELETE CASCADE,
    favori_id INTEGER REFERENCES favori(id) ON DELETE CASCADE,
    cle TEXT NOT NULL,
    nom TEXT NOT NULL,
    grammes REAL NOT NULL,
    portion TEXT,
    portion_g REAL,
    kcal REAL,
    proteines REAL,
    glucides REAL,
    lipides REAL,
    CHECK ((repas_id IS NULL) <> (favori_id IS NULL))
  );
  CREATE INDEX idx_aliment_repas ON aliment_repas (repas_id);
  CREATE INDEX idx_aliment_favori ON aliment_repas (favori_id);`,
];

export const VERSION_SCHEMA = migrations.length;

export async function migrer(db: Db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const ligne = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = ligne?.user_version ?? 0; version < migrations.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
