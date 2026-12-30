import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Silhouette } from '@/components/Silhouette';
import { Bouton, Ligne } from '@/components/ui';
import { Degrade } from '@/dessins/Degrade';
import type { Muscle } from '@/domaine/exercices';
import { compter } from '@/domaine/nombres';
import { couleurs, polices } from '@/theme';

/** La séance du jour en grand, avec les muscles qu'elle fait travailler. */
export function SeanceDuJour({
  nom,
  nbExercices,
  principaux,
  secondaires,
  lancer,
  decaler,
}: {
  nom: string;
  nbExercices: number;
  principaux: Muscle[];
  secondaires: Muscle[];
  lancer: () => void;
  decaler: () => void;
}) {
  return (
    <Animated.View entering={FadeInDown.duration(380)} style={styles.carte}>
      <Degrade de="#17564E" vers="#101B1E" />
      <View style={styles.haut}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.surtitre}>Ton rencard du jour</Text>
          <Text style={styles.nom}>{nom}</Text>
          <Text style={styles.detail}>{compter(nbExercices, 'exercice')}</Text>
        </View>
        <Silhouette exercice={{ principaux, secondaires }} hauteur={150} />
      </View>
      <Ligne>
        <Bouton titre="C’est parti" icone="haltere" onPress={lancer} />
        <Bouton titre="Décaler" variante="secondaire" onPress={decaler} />
      </Ligne>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  carte: { borderRadius: 26, overflow: 'hidden', padding: 18, gap: 16 },
  haut: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  surtitre: { color: couleurs.accent, fontSize: 15, fontFamily: polices.gras },
  nom: { color: couleurs.texte, fontSize: 32, lineHeight: 36, fontFamily: polices.titre },
  detail: { color: couleurs.texte, fontSize: 16, fontFamily: polices.texte },
});
