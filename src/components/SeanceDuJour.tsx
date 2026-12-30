import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Silhouette } from '@/components/Silhouette';
import { Bouton, Ligne } from '@/components/ui';
import { Degrade } from '@/dessins/Degrade';
import type { Muscle } from '@/domaine/exercices';
import { couleurs, polices } from '@/theme';

/** La séance du jour, ou celle en cours, en grand, avec les muscles qu'elle fait travailler. */
export function SeanceDuJour({
  surtitre,
  nom,
  detail,
  principaux,
  secondaires,
  bouton,
  lancer,
  decaler,
}: {
  surtitre: string;
  nom: string;
  detail: string;
  principaux: Muscle[];
  secondaires: Muscle[];
  bouton: string;
  lancer: () => void;
  decaler?: () => void;
}) {
  return (
    <Animated.View entering={FadeInDown.duration(380)} style={styles.carte}>
      <Degrade de="#17564E" vers="#101B1E" />
      <View style={styles.haut}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.surtitre}>{surtitre}</Text>
          <Text style={styles.nom}>{nom}</Text>
          <Text style={styles.detail}>{detail}</Text>
        </View>
        <Silhouette exercice={{ principaux, secondaires }} hauteur={150} />
      </View>
      <Ligne>
        <Bouton titre={bouton} icone="haltere" onPress={lancer} />
        {decaler && <Bouton titre="Décaler" variante="secondaire" onPress={decaler} />}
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
