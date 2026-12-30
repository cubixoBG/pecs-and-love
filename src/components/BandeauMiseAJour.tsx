import * as Updates from 'expo-updates';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Bouton } from '@/components/ui';
import { couleurs, polices } from '@/theme';

export function BandeauMiseAJour() {
  const { isUpdatePending } = Updates.useUpdates();

  if (!isUpdatePending) return null;

  return (
    <Animated.View entering={FadeInUp.duration(300)} style={styles.bandeau}>
      <Text style={styles.texte}>Mise à jour prête</Text>
      <Bouton titre="Redémarrer" onPress={() => Updates.reloadAsync()} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: couleurs.carte,
  },
  texte: { flex: 1, color: couleurs.texte, fontSize: 16, fontFamily: polices.gras },
});
