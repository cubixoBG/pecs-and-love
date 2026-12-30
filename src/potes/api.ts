import type { Records, Score } from '../domaine/potes';
import { CLE_PUBLIQUE, URL_POTES } from './config.ts';

export type Identite = { id: string; secret: string };
/** Ligne reçue du serveur. `perso` peut venir d'une version plus récente de l'app, et les records manquer sur un ancien classement. */
export type LignePote = Omit<Score, 'records'> & Partial<Records> & { id: string; nom: string; perso: string; vu_le: number; moi: boolean };
export type Reponse<T> = { etat: 'ok'; valeur: T } | { etat: 'hors-ligne' | 'refuse' };

const DELAI_MS = 10_000;

async function appeler<T>(fonction: string, corps: object, lire: (r: Response) => Promise<T>): Promise<Reponse<T>> {
  if (!CLE_PUBLIQUE) return { etat: 'hors-ligne' };
  const arret = new AbortController();
  const minuterie = setTimeout(() => arret.abort(), DELAI_MS);
  try {
    const reponse = await fetch(`${URL_POTES}/rest/v1/rpc/${fonction}`, {
      method: 'POST',
      // Pas d'en-tête Authorization : une clé sb_publishable_ n'est pas un JWT.
      headers: { apikey: CLE_PUBLIQUE, 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
      signal: arret.signal,
    });
    if (reponse.ok) return { etat: 'ok', valeur: await lire(reponse) };
    // 408, 429 et 5xx sont passagers : on réessaiera, comme sans réseau.
    const definitif = reponse.status >= 400 && reponse.status < 500 && ![408, 429].includes(reponse.status);
    return { etat: definitif ? 'refuse' : 'hors-ligne' };
  } catch {
    return { etat: 'hors-ligne' };
  } finally {
    clearTimeout(minuterie);
  }
}

/** Un portail Wi-Fi peut répondre 200 avec sa propre page : seule une réponse vide (ou null) confirme l'action. */
const lireVide = async (r: Response) => {
  if (!['', 'null'].includes((await r.text()).trim())) throw new Error('Réponse inattendue');
};

const lireLignes = async (r: Response): Promise<LignePote[]> => {
  const lignes = await r.json();
  if (!Array.isArray(lignes)) throw new Error('Réponse inattendue');
  return lignes;
};

export const envoyerScore = ({ id, secret }: Identite, profil: { nom: string; perso: string }, s: Score) =>
  appeler(
    'potes_envoyer',
    {
      p_id: id, p_secret: secret, p_nom: profil.nom, p_perso: profil.perso,
      // L'ancien total de la semaine n'est plus envoyé, mais le serveur attend encore un nombre.
      p_semaine: s.semaine, p_seances: s.seances, p_serie: s.serie, p_kilos: 0, p_records: s.records,
    },
    lireVide
  );

export const chercherClassement = ({ id, secret }: Identite) =>
  appeler('potes_classement', { p_id: id, p_secret: secret }, lireLignes);

export const effacerPote = ({ id, secret }: Identite) => appeler('potes_quitter', { p_id: id, p_secret: secret }, lireVide);
