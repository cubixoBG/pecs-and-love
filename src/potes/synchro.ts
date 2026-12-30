import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { synchroniser } from '@/db/potes';
import type { Db } from '@/db/types';

import { potesActifs } from './config';

export type Etat = Awaited<ReturnType<typeof synchroniser>>;

const PAUSE_MS = 5 * 60_000;
const abonnes = new Set<(etat: Etat) => void>();
let derniere = 0;

/** Envoie mon score, relit le classement, puis prévient les écrans ouverts. */
export async function actualiser(db: Db) {
  derniere = Date.now();
  const etat = await synchroniser(db);
  abonnes.forEach((prevenir) => prevenir(etat));
}

/** En arrière-plan : n'attend rien et ne montre jamais d'erreur. */
export function actualiserEnSilence(db: Db) {
  if (potesActifs) actualiser(db).catch(() => {});
}

/** Relit l'écran après chaque synchronisation, et donne le résultat de la dernière. */
export function useSynchro(agir: (action: (db: Db) => Promise<unknown>) => unknown) {
  const [etat, setEtat] = useState<Etat>();
  useEffect(() => {
    const prevenir = (nouvel: Etat) => {
      setEtat(nouvel);
      agir(async () => {});
    };
    abonnes.add(prevenir);
    return () => {
      abonnes.delete(prevenir);
    };
  }, [agir]);
  return etat;
}

/** Synchronise au lancement et au retour dans l'app. */
export function SynchroPotes() {
  const db = useSQLiteContext();
  useEffect(() => {
    actualiserEnSilence(db);
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active' && Date.now() - derniere > PAUSE_MS) actualiserEnSilence(db);
    });
    return () => abonnement.remove();
  }, [db]);
  return null;
}
