import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Vibration } from 'react-native';

import { ecrireReglage, lireReglage } from '@/db/reglages';
import { CHRONO_NEUF, etatChrono, type Chrono } from '@/domaine/chrono';
import { etatMinuteur, type Minuteur } from '@/domaine/minuteur';
import { alerteErreur } from '@/hooks/useDonnees';
import { useMaintenant } from '@/hooks/useMaintenant';
import { annulerMinuteur, preparerAlertes, programmerMinuteur, sonner } from '@/repos/alertes';
import { CLE_ALERTE } from '@/repos/ReposProvider';

const CLE_MINUTEUR = 'minuteur';
const CLE_CHRONO = 'chrono';
const VIBRATION = [0, 800, 400, 800, 400, 800];

type Chronos = {
  minuteur: Minuteur;
  /** Notifications refusées : le minuteur ne prévient que si l'app est ouverte. */
  bloque: boolean;
  lancerMinuteur: (total_s: number, restant_ms: number) => void;
  /** Met en pause avec le temps restant, ou arrête avec null. */
  arreterMinuteur: (restant_ms: number | null) => void;
  chrono: Chrono;
  regler: (changement: Partial<Pick<Chrono, 'mode' | 'champs'>>) => void;
  basculer: () => void;
  remettreAZero: () => void;
};

const Contexte = createContext<Chronos | null>(null);

export function useChronos() {
  const chronos = useContext(Contexte);
  if (!chronos) throw new Error('ChronoProvider manquant');
  return chronos;
}

/** Garde les chronos en marche quand on change d'écran ou qu'on ferme l'app : seules les heures comptent. */
export function ChronoProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [minuteur, setMinuteur] = useState<Minuteur>({ total_s: 60, fin: null, restant_ms: null });
  const [bloque, setBloque] = useState(false);
  const [chrono, setChrono] = useState(CHRONO_NEUF);

  useEffect(() => {
    (async () => {
      const ancien = await lireReglage(db, CLE_CHRONO);
      const lu: Chrono | null = ancien ? JSON.parse(ancien) : null;
      if (lu && !etatChrono(lu, Date.now()).fini) setChrono(lu);
      const texte = await lireReglage(db, CLE_MINUTEUR);
      if (texte) setMinuteur(JSON.parse(texte));
    })().catch(alerteErreur);
  }, [db]);

  const valeur = useMemo<Chronos>(() => {
    const changerMinuteur = async (m: Minuteur) => {
      setMinuteur(m);
      await ecrireReglage(db, CLE_MINUTEUR, JSON.stringify(m));
      if (m.fin === null) return annulerMinuteur();
      const autorise = await preparerAlertes();
      setBloque(!autorise);
      if (autorise) await programmerMinuteur(m.fin);
    };
    const changerChrono = (c: Chrono) => {
      setChrono(c);
      ecrireReglage(db, CLE_CHRONO, JSON.stringify(c)).catch(alerteErreur);
    };
    return {
      minuteur,
      bloque,
      lancerMinuteur: (total_s, restant_ms) => {
        changerMinuteur({ total_s, fin: Date.now() + restant_ms, restant_ms: null }).catch(alerteErreur);
      },
      arreterMinuteur: (restant_ms) => {
        changerMinuteur({ total_s: minuteur.total_s, fin: null, restant_ms }).catch(alerteErreur);
      },
      chrono,
      regler: (changement) => changerChrono({ ...chrono, ...changement, cumul: 0, reprise: null }),
      basculer: () =>
        changerChrono(
          chrono.reprise === null
            ? { ...chrono, reprise: Date.now() }
            : { ...chrono, cumul: chrono.cumul + Date.now() - chrono.reprise, reprise: null }
        ),
      remettreAZero: () => changerChrono({ ...chrono, cumul: 0, reprise: null }),
    };
  }, [db, minuteur, bloque, chrono]);

  return (
    <Contexte value={valeur}>
      {children}
      <Signaux />
    </Contexte>
  );
}

/** Vibre et sonne quel que soit l'écran affiché. À part, pour ne pas redessiner toute l'app à chaque seconde. */
function Signaux() {
  const db = useSQLiteContext();
  const { minuteur, bloque, chrono } = useChronos();
  const maintenant = useMaintenant(chrono.reprise !== null || (bloque && minuteur.fin !== null));

  // Signal à chaque changement de phase ou de tour, sauf au départ.
  const { etat } = etatChrono(chrono, maintenant);
  const repere = etat && chrono.reprise !== null ? `${etat.phase}-${etat.tour}` : null;
  const precedent = useRef<string | null>(null);
  useEffect(() => {
    if (repere && precedent.current && repere !== precedent.current) {
      lireReglage(db, CLE_ALERTE)
        .then((alerte) => {
          if (alerte !== '1') return;
          Vibration.vibrate(400);
          return sonner(repere.startsWith('repos') ? 'Repos' : repere.startsWith('fini') ? 'Terminé' : 'Effort');
        })
        .catch(alerteErreur);
    }
    precedent.current = repere;
  }, [db, repere]);

  const sansNotif = bloque && etatMinuteur(minuteur, maintenant).phase === 'fini';
  useEffect(() => {
    if (sansNotif) Vibration.vibrate(VIBRATION);
  }, [sansNotif]);
  return null;
}
