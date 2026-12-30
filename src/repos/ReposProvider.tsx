import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { ecrireReglage, lireReglage } from '@/db/reglages';
import { alerteErreur } from '@/hooks/useDonnees';
import { annulerFinRepos, programmerFinRepos } from '@/repos/alertes';

export const CLE_ALERTE = 'alerte_chrono';
const CLE_FIN = 'fin_repos';

type Repos = {
  /** Heure de fin du repos, ou null. */
  fin: number | null;
  demarrer: (secondes: number) => void;
  ajuster: (secondes: number) => void;
  arreter: () => void;
};

const Contexte = createContext<Repos | null>(null);

export function useRepos() {
  const repos = useContext(Contexte);
  if (!repos) throw new Error('ReposProvider manquant');
  return repos;
}

export function ReposProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [fin, setFin] = useState<number | null>(null);

  const changer = useCallback(
    async (nouvelle: number | null) => {
      setFin(nouvelle);
      try {
        await ecrireReglage(db, CLE_FIN, String(nouvelle ?? 0));
        const alerte = (await lireReglage(db, CLE_ALERTE)) === '1';
        await (nouvelle !== null && alerte ? programmerFinRepos(nouvelle) : annulerFinRepos());
      } catch (e) {
        alerteErreur(e);
      }
    },
    [db]
  );

  // Un repos en cours survit à la fermeture de l'app.
  useEffect(() => {
    lireReglage(db, CLE_FIN).then((v) => Number(v) > Date.now() && setFin(Number(v)), alerteErreur);
  }, [db]);

  // Fin atteinte : on masque le chrono, la notification a déjà sonné.
  useEffect(() => {
    if (fin === null) return;
    const minuterie = setTimeout(() => setFin(null), Math.max(0, fin - Date.now()));
    return () => clearTimeout(minuterie);
  }, [fin]);

  const valeur = useMemo<Repos>(
    () => ({
      fin,
      demarrer: (s) => changer(Date.now() + s * 1000),
      ajuster: (s) => {
        if (fin === null) return;
        const nouvelle = fin + s * 1000;
        changer(nouvelle > Date.now() ? nouvelle : null);
      },
      arreter: () => changer(null),
    }),
    [fin, changer]
  );
  return <Contexte value={valeur}>{children}</Contexte>;
}
