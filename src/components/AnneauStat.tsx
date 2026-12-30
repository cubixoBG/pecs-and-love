import { Pressable, StyleSheet, Text } from 'react-native';

import { Anneau } from '@/dessins/Anneau';
import { Icone } from '@/dessins/Icone';
import type { NomIcone } from '@/dessins/traces';
import { couleurs, polices } from '@/theme';

/** Petit anneau de l'accueil. Un appui ouvre l'écran où on le remplit. */
export function AnneauStat({
  icone,
  libelle,
  valeur,
  part,
  onPress,
}: {
  icone: NomIcone;
  libelle: string;
  valeur: string;
  part: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${libelle} : ${valeur}`}
      onPress={onPress}
      style={({ pressed }) => [styles.bloc, pressed && { opacity: 0.6 }]}>
      <Anneau part={part} taille={82}>
        <Icone nom={icone} taille={30} couleur={couleurs.accent} />
      </Anneau>
      <Text style={styles.valeur}>{valeur}</Text>
      <Text style={styles.libelle}>{libelle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bloc: { flex: 1, alignItems: 'center', gap: 2 },
  valeur: { color: couleurs.texte, fontSize: 16, fontFamily: polices.gras, marginTop: 6 },
  libelle: { color: couleurs.texteSecondaire, fontSize: 13, fontFamily: polices.texte },
});
