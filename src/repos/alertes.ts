import * as Notifications from 'expo-notifications';

const CANAL = 'chrono';
const CANAL_MINUTEUR = 'minuteur';
const ID_REPOS = 'fin-repos';
const ID_MINUTEUR = 'minuteur';

// App ouverte : les rappels et le minuteur s'affichent. Pour le chrono, le son suffit, l'écran le montre déjà.
Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const rappel = Boolean(request.content.data?.rappel) || request.identifier === ID_MINUTEUR;
    return { shouldShowBanner: rappel, shouldShowList: rappel, shouldPlaySound: true, shouldSetBadge: false };
  },
});

/** Crée le canal et demande l'autorisation. Renvoie false si elle est refusée. */
export async function preparerAlertes(): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Fin de repos et intervalles',
    importance: Notifications.AndroidImportance.MAX,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    vibrationPattern: [0, 400, 200, 400],
    audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM },
  });
  await Notifications.setNotificationChannelAsync(CANAL_MINUTEUR, {
    name: 'Minuteur',
    importance: Notifications.AndroidImportance.MAX,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    vibrationPattern: [0, 800, 400, 800, 400, 800],
    audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM },
  });
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Les demandes sont traitées dans l'ordre : deux appuis rapides ne laissent pas d'ancienne alarme.
let file: Promise<unknown> = Promise.resolve();
const enFile = (tache: () => Promise<unknown>) => (file = file.then(tache).catch(console.warn));

export function programmerFinRepos(fin: number) {
  return enFile(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID_REPOS);
    if (fin <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: ID_REPOS,
      content: { title: 'Allez mon cœur, on y retourne', body: 'Repos terminé.' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fin,
        channelId: CANAL,
        delivery: 'alarmClock',
      },
    });
  });
}

export function annulerFinRepos() {
  return enFile(() => Notifications.cancelScheduledNotificationAsync(ID_REPOS));
}

export function programmerMinuteur(fin: number) {
  return enFile(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID_MINUTEUR);
    await Notifications.scheduleNotificationAsync({
      identifier: ID_MINUTEUR,
      content: { title: 'Ding ding, c’est fini !', body: 'Ton minuteur est arrivé à zéro.' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fin,
        channelId: CANAL_MINUTEUR,
        delivery: 'alarmClock',
      },
    });
  });
}

/** Annule le minuteur et retire sa notification si elle est affichée. */
export function annulerMinuteur() {
  return enFile(async () => {
    await Notifications.cancelScheduledNotificationAsync(ID_MINUTEUR);
    await Notifications.dismissNotificationAsync(ID_MINUTEUR);
  });
}

export function sonner(titre: string) {
  return enFile(() => Notifications.scheduleNotificationAsync({ content: { title: titre }, trigger: { channelId: CANAL } }));
}
