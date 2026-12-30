import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton, Ligne } from '@/components/ui';
import { Anneau } from '@/dessins/Anneau';
import { Battement } from '@/dessins/Battement';
import { ecrireDuree } from '@/domaine/nombres';
import { useMaintenant } from '@/hooks/useMaintenant';
import { useRepos } from '@/repos/ReposProvider';
import { couleurs, polices } from '@/theme';

const FIN_PROCHE_MS = 10_000;

export function BarreRepos() {
  const { fin, ajuster, arreter } = useRepos();
  const maintenant = useMaintenant(fin !== null);
  const { bottom } = useSafeAreaInsets();
  // Durée de référence de l'anneau : le plus long restant vu pour ce repos.
  const total = useRef(0);
  if (fin === null) {
    total.current = 0;
    return <View style={{ height: bottom }} />;
  }
  const restant = Math.max(0, fin - maintenant);
  total.current = Math.max(total.current, restant);
  const proche = restant < FIN_PROCHE_MS;
  const couleur = proche ? couleurs.chaud : couleurs.accent;

  return (
    <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOutDown.duration(180)} style={[styles.barre, { paddingBottom: bottom + 12 }]}>
      <Battement fois={proche ? -1 : 0} cle={proche}>
        <Anneau part={total.current ? restant / total.current : 0} taille={104} epaisseur={9} couleur={couleur} duree={400}>
          <Text accessibilityRole="timer" style={[styles.temps, { color: couleur }]} numberOfLines={1} adjustsFontSizeToFit>
            {ecrireDuree(fin - maintenant + 999)}
          </Text>
        </Anneau>
      </Battement>
      <View style={{ flex: 1, gap: 8 }}>
        <Text style={styles.message}>{proche ? 'On y retourne !' : 'Repos, souffle un peu'}</Text>
        <Ligne>
          <Bouton titre="-15 s" variante="secondaire" onPress={() => ajuster(-15)} />
          <Bouton titre="+15 s" variante="secondaire" onPress={() => ajuster(15)} />
          <Bouton titre="Passer" onPress={arreter} />
        </Ligne>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  barre: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14,
    backgroundColor: couleurs.carte, borderTopWidth: 1, borderColor: couleurs.bord, borderTopLeftRadius: 26, borderTopRightRadius: 26,
  },
  message: { color: couleurs.texte, fontSize: 16, fontFamily: polices.gras },
  temps: { fontSize: 28, fontFamily: polices.gras, textAlign: 'center', fontVariant: ['tabular-nums'], maxWidth: 80 },
});
