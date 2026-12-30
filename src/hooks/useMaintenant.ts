import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Heure actuelle, rafraîchie tant que `actif` est vrai et au retour dans l'app. */
export function useMaintenant(actif: boolean): number {
  const [maintenant, setMaintenant] = useState(Date.now);
  useEffect(() => {
    if (!actif) return;
    const maj = () => setMaintenant(Date.now());
    maj();
    const minuterie = setInterval(maj, 200);
    const abonnement = AppState.addEventListener('change', maj);
    return () => {
      clearInterval(minuterie);
      abonnement.remove();
    };
  }, [actif]);
  return maintenant;
}
