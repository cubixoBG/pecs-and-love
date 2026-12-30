import * as Notifications from 'expo-notifications';

import { listerComplements } from '@/db/corps';
import { listerPrevues } from '@/db/planning';
import { ecrireReglage, lireReglage } from '@/db/reglages';
import type { Db } from '@/db/types';
import { jourLocal } from '@/domaine/dates';
import { calculerRappels, rappelsParDefaut, type ReglagesRappels, type TypeRappel } from '@/domaine/rappels';

const CLE = 'rappels';
export const CATEGORIE_SEANCE = 'seance';
const CATEGORIE_COMPLEMENTS = 'complements';
export const ACTION_PRIS = 'pris';
export const ACTION_PARTIR = 'partir';
export const ACTION_DECALER = 'decaler';

export const nomsRappels: Record<TypeRappel, string> = {
  seance: 'Séance du jour',
  eau: 'Boire de l’eau',
  complements: 'Compléments',
  repas: 'Repas et protéines',
  coucher: 'Coucher',
  pesee: 'Pesée',
  bilan: 'Bilan de la semaine, le dimanche',
};

export async function lireRappels(db: Db): Promise<ReglagesRappels> {
  const texte = await lireReglage(db, CLE);
  return { ...rappelsParDefaut, ...(texte ? JSON.parse(texte) : null) };
}

export async function rappelsAutorises(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function autoriserRappels(): Promise<boolean> {
  await preparerCanaux(); // Android 13 n'affiche la demande que si un canal existe.
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function preparerCanaux() {
  for (const [type, name] of Object.entries(nomsRappels)) {
    await Notifications.setNotificationChannelAsync(`rappel-${type}`, {
      name,
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORIE_SEANCE, [
    { identifier: ACTION_PARTIR, buttonTitle: 'C’est parti', options: { opensAppToForeground: true } },
    { identifier: ACTION_DECALER, buttonTitle: 'Décaler', options: { opensAppToForeground: true } },
  ]);
  await Notifications.setNotificationCategoryAsync(CATEGORIE_COMPLEMENTS, [
    { identifier: ACTION_PRIS, buttonTitle: 'C’est pris', options: { opensAppToForeground: true } },
  ]);
}

let file: Promise<unknown> = Promise.resolve();

/** Aligne les rappels programmés sur le planning et les réglages, en ne touchant qu'aux différences. */
export function synchroniserRappels(db: Db): Promise<void> {
  const resultat = file.then(async () => {
    if (!(await rappelsAutorises())) return;
    await preparerCanaux();
    const maintenant = new Date();
    const complements = await listerComplements(db, jourLocal(maintenant));
    const voulus = calculerRappels(await lireRappels(db), await listerPrevues(db), maintenant, complements);
    const ids = new Set(voulus.map((r) => r.id));
    const programmes = new Set(
      (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier).filter((id) => id.startsWith('rappel|'))
    );
    for (const id of programmes) if (!ids.has(id)) await Notifications.cancelScheduledNotificationAsync(id);
    for (const r of voulus) {
      if (programmes.has(r.id)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: r.id,
        content: {
          title: r.titre,
          body: r.corps,
          data: { rappel: r.type, planifieeId: r.planifieeId ?? null },
          ...(r.type === 'seance' && { categoryIdentifier: CATEGORIE_SEANCE }),
          ...(r.type === 'complements' && { categoryIdentifier: CATEGORIE_COMPLEMENTS }),
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: `rappel-${r.type}` },
      });
    }
  });
  file = resultat.catch(() => {});
  return resultat;
}

export async function enregistrerRappels(db: Db, reglages: ReglagesRappels) {
  await ecrireReglage(db, CLE, JSON.stringify(reglages));
  await synchroniserRappels(db);
}
