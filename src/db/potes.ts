import { avatars, type NomAvatar } from '../dessins/avatars.ts';
import { ajouterJours, jourLocal, lundiDe } from '../domaine/dates.ts';
import { EXOS_FORCE, type Pote, type Profil, type Records, type Score } from '../domaine/potes.ts';
import { chercherClassement, effacerPote, envoyerScore, type Identite, type LignePote } from '../potes/api.ts';
import { potesActifs } from '../potes/config.ts';
import { lireSerie } from './motivation.ts';
import { ecrireReglage, lireReglage } from './reglages.ts';
import { transaction } from './transaction.ts';
import type { Db } from './types';

/** Inscription en JSON, ou RETIRE. REFUS vient d'une ancienne version : le profil est redemandé. */
export const CLE_PROFIL = 'potes_profil';
export const REFUS = 'refus';
const RETIRE = 'retire';
const CLE_CLASSEMENT = 'potes_classement';

type Inscription = Identite & { nom: string; perso: string };

const PERSO_DEFAUT: NomAvatar = 'colosse';
const persoConnu = (p: string) => (Object.hasOwn(avatars, p) ? (p as NomAvatar) : PERSO_DEFAUT);

async function lireInscription(db: Db): Promise<Inscription | null> {
  const v = await lireReglage(db, CLE_PROFIL);
  return v && v !== REFUS && v !== RETIRE ? JSON.parse(v) : null;
}

export async function lireProfil(db: Db): Promise<Profil | null> {
  const i = await lireInscription(db);
  return i && { nom: i.nom, perso: persoConnu(i.perso) };
}

/** Uuid v4 et secret de 256 bits, tirés par SQLite : l'app n'a pas d'autre générateur sûr. */
async function creerIdentite(db: Db): Promise<Identite> {
  const { u, secret } = (await db.getFirstAsync<{ u: string; secret: string }>(
    'SELECT lower(hex(randomblob(16))) AS u, lower(hex(randomblob(32))) AS secret'
  ))!;
  const variante = '89ab'[parseInt(u[16], 16) % 4];
  return { id: `${u.slice(0, 8)}-${u.slice(8, 12)}-4${u.slice(13, 16)}-${variante}${u.slice(17, 20)}-${u.slice(20)}`, secret };
}

/** Enregistre le profil et l'accord de la personne. L'envoi se fait avec `synchroniser`. */
export async function ecrireProfil(db: Db, profil: Profil): Promise<void> {
  await transaction(db, async () => {
    const { id, secret } = (await lireInscription(db)) ?? (await creerIdentite(db));
    await ecrireReglage(db, CLE_PROFIL, JSON.stringify({ id, secret, nom: profil.nom.trim(), perso: profil.perso }));
  });
}

/** Faux tant qu'il faut demander un profil. Vrai aussi pour une personne qui s'est retirée. */
export async function aRepondu(db: Db): Promise<boolean> {
  return ![null, REFUS].includes(await lireReglage(db, CLE_PROFIL));
}

/** Records de toujours : charge la plus lourde soulevée au moins une fois, échauffement exclu. */
async function lireRecords(db: Db): Promise<Records> {
  const lignes = await db.getAllAsync<{ exercice_id: string; kg: number }>(
    `SELECT e.exercice_id, MAX(s.poids) AS kg
     FROM serie s JOIN exercice_realise e ON e.id = s.exercice_realise_id JOIN seance_realisee r ON r.id = e.seance_realisee_id
     WHERE r.fin IS NOT NULL AND s.type <> 'echauffement' AND s.poids > 0 AND s.reps >= 1
       AND e.exercice_id IN (${EXOS_FORCE.map(() => '?').join(', ')})
     GROUP BY e.exercice_id`,
    EXOS_FORCE.map((x) => x.exercice)
  );
  const kg = (exercice: string) => lignes.find((l) => l.exercice_id === exercice)?.kg ?? null;
  return Object.fromEntries(EXOS_FORCE.map((x) => [x.valeur, kg(x.exercice)])) as Records;
}

export async function lireScore(db: Db, maintenant = new Date()): Promise<Score> {
  const semaine = lundiDe(jourLocal(maintenant));
  const { actuelle, cetteSemaine } = await lireSerie(db, maintenant);
  return { semaine, seances: cetteSemaine, serie: actuelle, records: await lireRecords(db) };
}

/** Dernier classement reçu. Les scores périmés sont remis à zéro ici : leur propriétaire n'a pas rouvert l'app depuis. Les records restent. */
export async function lireClassement(db: Db): Promise<{ potes: Pote[]; maj: number } | null> {
  const v = await lireReglage(db, CLE_CLASSEMENT);
  if (!v) return null;
  const { lignes, maj } = JSON.parse(v) as { lignes: LignePote[]; maj: number };
  const lundi = lundiDe(jourLocal(new Date()));
  const potes = lignes.map(({ semaine, ...p }) => ({
    ...p,
    perso: persoConnu(p.perso),
    seances: semaine < lundi ? 0 : p.seances,
    serie: semaine < ajouterJours(lundi, -7) ? 0 : p.serie,
    developpe_couche: p.developpe_couche ?? null,
    squat: p.squat ?? null,
    souleve_de_terre: p.souleve_de_terre ?? null,
  }));
  return { potes, maj };
}

type Resultat = 'ok' | 'hors-ligne' | 'refuse' | 'inactif';

// Un échange à la fois avec le serveur : un envoi en cours ne doit pas réinscrire la personne qui quitte.
let file: Promise<unknown> = Promise.resolve();
function aLaSuite<T>(tache: () => Promise<T>): Promise<T> {
  const resultat = file.then(tache);
  file = resultat.catch(() => {});
  return resultat;
}

let enAttente: Promise<Resultat> | null = null;

/**
 * Envoie le score, puis récupère le classement. Les appels simultanés partagent le même échange ;
 * un appel fait pendant un échange en prévoit un seul autre, pour ne pas perdre un score ou un nom tout neuf.
 */
export function synchroniser(db: Db): Promise<Resultat> {
  enAttente ??= aLaSuite(() => {
    enAttente = null;
    return echanger(db);
  });
  return enAttente;
}

async function echanger(db: Db): Promise<Resultat> {
  const moi = potesActifs ? await lireInscription(db) : null;
  if (!moi) return 'inactif';
  const envoi = await envoyerScore(moi, moi, await lireScore(db));
  if (envoi.etat !== 'ok') return envoi.etat;
  const recu = await chercherClassement(moi);
  if (recu.etat !== 'ok') return recu.etat;
  // En transaction : l'écriture ne doit pas tomber au milieu de la restauration d'une sauvegarde.
  await transaction(db, () => ecrireReglage(db, CLE_CLASSEMENT, JSON.stringify({ lignes: recu.valeur, maj: Date.now() })));
  return 'ok';
}

/** Efface la ligne du serveur, puis l'inscription. false : rien n'est effacé, à réessayer. */
export function quitter(db: Db): Promise<boolean> {
  return aLaSuite(async () => {
    const moi = await lireInscription(db);
    if (moi && (await effacerPote(moi)).etat !== 'ok') return false;
    await transaction(db, async () => {
      await ecrireReglage(db, CLE_PROFIL, RETIRE);
      await db.runAsync('DELETE FROM reglage WHERE cle = ?', [CLE_CLASSEMENT]);
    });
    return true;
  });
}
