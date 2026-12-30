import { router } from 'expo-router';

import { Bouton } from '@/components/ui';

/** Accès aux chronos, en haut à droite des écrans. */
export function BoutonChrono() {
  return <Bouton titre="Chrono" icone="chrono" variante="secondaire" compact onPress={() => router.push('/chrono')} />;
}
