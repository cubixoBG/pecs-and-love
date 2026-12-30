import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, AppState } from 'react-native';

import type { Db } from '@/db/types';

export function alerteErreur(e: unknown) {
  Alert.alert('Oups', e instanceof Error ? e.message : String(e));
}

/** Lit la base à chaque retour sur l'écran ou dans l'app (le jour a pu changer). `lire` doit être stable (useCallback ou fonction de module). */
export function useDonnees<T>(lire: (db: Db) => Promise<T>) {
  const db = useSQLiteContext();
  const [donnees, setDonnees] = useState<T>();
  const recharger = useCallback(async () => setDonnees(await lire(db)), [db, lire]);

  useFocusEffect(
    useCallback(() => {
      recharger().catch(alerteErreur);
      const abonnement = AppState.addEventListener('change', (etat) => {
        if (etat === 'active') recharger().catch(alerteErreur);
      });
      return () => abonnement.remove();
    }, [recharger])
  );

  /** Écrit puis recharge l'écran, en signalant toute erreur. */
  const agir = useCallback(
    (action: (db: Db) => Promise<unknown>) => action(db).then(recharger).catch(alerteErreur),
    [db, recharger]
  );
  return { db, donnees, agir };
}
