import { VERSION_SCHEMA } from './migrations.ts';
import { CLE_PROFIL, REFUS } from './potes.ts';
import { ecrireReglage, lireReglage } from './reglages.ts';
import { transaction } from './transaction.ts';
import type { Db } from './types';

const FORMAT = 1;
type Valeur = string | number | null;
type Ligne = Record<string, Valeur>;
type Sauvegarde = {
  app: 'pecs-and-love';
  format: number;
  schema: number;
  date: string;
  tables: Record<string, Ligne[]>;
  /** Nom de fichier → base64. Absent si l'utilisateur n'a pas demandé ses photos. */
  photos?: Record<string, string>;
};

async function colonnesParTable(db: Db) {
  const tables = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'android_%'"
  );
  const resultat = new Map<string, Set<string>>();
  for (const { name } of tables) {
    const colonnes = await db.getAllAsync<{ name: string }>(`PRAGMA table_info("${name}")`);
    resultat.set(name, new Set(colonnes.map((c) => c.name)));
  }
  return resultat;
}

/** Sans `photos`, la sauvegarde ne dit rien des photos : la restaurer garde celles du téléphone. */
export async function exporter(db: Db, photos?: Record<string, string>): Promise<string> {
  const tables: Sauvegarde['tables'] = {};
  for (const table of (await colonnesParTable(db)).keys()) {
    tables[table] = await db.getAllAsync<Ligne>(`SELECT * FROM "${table}"`);
  }
  if (photos) tables.photo = tables.photo.filter((p) => String(p.fichier) in photos);
  else delete tables.photo;
  const contenu: Sauvegarde = { app: 'pecs-and-love', format: FORMAT, schema: VERSION_SCHEMA, date: new Date().toISOString(), tables, photos };
  return JSON.stringify(contenu);
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const invalide = () => new Error('Ce fichier n’est pas une sauvegarde Pecs & Love valide.');

/** Vérifie tout le fichier sans toucher aux données. */
export async function verifierSauvegarde(db: Db, texte: string): Promise<Sauvegarde> {
  let contenu: unknown;
  try {
    contenu = JSON.parse(texte);
  } catch {
    throw invalide();
  }
  if (!estObjet(contenu) || contenu.app !== 'pecs-and-love' || !estObjet(contenu.tables)) throw invalide();
  if (typeof contenu.format !== 'number' || typeof contenu.schema !== 'number') throw invalide();
  if (contenu.format > FORMAT || contenu.schema > VERSION_SCHEMA) {
    throw new Error('Cette sauvegarde vient d’une version plus récente. Mets d’abord l’app à jour.');
  }
  const connues = await colonnesParTable(db);
  for (const [table, lignes] of Object.entries(contenu.tables)) {
    const colonnes = connues.get(table);
    if (!colonnes || !Array.isArray(lignes)) throw invalide();
    for (const ligne of lignes) {
      if (!estObjet(ligne) || Object.keys(ligne).length === 0) throw invalide();
      for (const [cle, valeur] of Object.entries(ligne)) {
        const type = typeof valeur;
        if (!colonnes.has(cle) || (valeur !== null && type !== 'string' && type !== 'number')) throw invalide();
      }
    }
  }
  const { photos } = contenu;
  if (photos !== undefined) {
    if (!estObjet(photos)) throw invalide();
    for (const [nom, base64] of Object.entries(photos)) {
      // Le nom sert de chemin : rien qui puisse sortir du dossier des photos.
      if (!/^[\w-]+\.jpg$/.test(nom) || typeof base64 !== 'string') throw invalide();
    }
  }
  const listees = (contenu.tables.photo ?? []) as Ligne[];
  const noms = new Set(Object.keys(photos ?? {}));
  if (!listees.every((p) => typeof p.fichier === 'string' && noms.has(p.fichier))) throw invalide();
  return contenu as Sauvegarde;
}

/** Remplace toutes les données. En cas d'erreur, la transaction laisse tout intact. */
export async function restaurer(db: Db, sauvegarde: Sauvegarde) {
  const tables = [...(await colonnesParTable(db)).keys()].filter((t) => t !== 'photo' || sauvegarde.tables.photo);
  await transaction(db, async () => {
    const profilPotes = await lireReglage(db, CLE_PROFIL);
    await db.execAsync('PRAGMA defer_foreign_keys = ON');
    for (const table of tables) await db.execAsync(`DELETE FROM "${table}"`);
    for (const [table, lignes] of Object.entries(sauvegarde.tables)) {
      for (const ligne of lignes) {
        const cles = Object.keys(ligne);
        await db.runAsync(
          `INSERT INTO "${table}" (${cles.map((c) => `"${c}"`).join(', ')}) VALUES (${cles.map(() => '?').join(', ')})`,
          Object.values(ligne)
        );
      }
    }
    // Inscription ou retrait du coin potes fait sur ce téléphone : une vieille sauvegarde ne doit ni perdre
    // le secret qui permet d'effacer sa ligne, ni réinscrire une personne qui s'est retirée.
    if (profilPotes && profilPotes !== REFUS) await ecrireReglage(db, CLE_PROFIL, profilPotes);
  });
}
