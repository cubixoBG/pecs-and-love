import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';

import { prendreComplements } from '@/db/corps';
import { lirePlanifiee } from '@/db/planning';
import { demarrerSeance } from '@/db/realise';
import { alerteErreur } from '@/hooks/useDonnees';
import { ACTION_DECALER, ACTION_PARTIR, ACTION_PRIS, synchroniserRappels } from '@/rappels/rappels';

/** Réagit aux boutons « C'est parti » et « Décaler », même si l'app était fermée. */
export function ReponsesRappels() {
  const db = useSQLiteContext();
  const reponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!reponse) return;
    const { actionIdentifier: action, notification } = reponse;
    const { planifieeId, rappel } = notification.request.content.data ?? {};
    if (typeof planifieeId !== 'number' && rappel !== 'bilan' && rappel !== 'complements') return;

    (async () => {
      await Notifications.clearLastNotificationResponseAsync();
      if (rappel === 'bilan') return router.push('/bilan');
      if (rappel === 'complements') {
        await Notifications.dismissNotificationAsync(notification.request.identifier);
        if (action === ACTION_PRIS) {
          // Le jour de la notification, même si on répond après minuit.
          await prendreComplements(db, notification.request.identifier.split('|')[2]);
          await synchroniserRappels(db);
        }
        return router.navigate(`/nutrition?maj=${Date.now()}`);
      }
      if (typeof planifieeId !== 'number') return;
      await Notifications.dismissNotificationAsync(notification.request.identifier);
      const p = await lirePlanifiee(db, planifieeId);
      if (p?.statut !== 'prevue') return;
      if (action === ACTION_DECALER) router.push(`/decaler/${p.id}`);
      else if (action === ACTION_PARTIR) router.push(`/seance/${await demarrerSeance(db, p.seance_modele_id, p.id)}`);
    })().catch(alerteErreur);
  }, [db, reponse]);

  return null;
}
