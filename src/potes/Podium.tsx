import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icone } from '@/dessins/Icone';
import { Perso } from '@/dessins/Perso';
import type { Pote } from '@/domaine/potes';
import { couleurs, polices } from '@/theme';

const HAUTEURS = [104, 82, 64];
/** De gauche à droite : deuxième, première, troisième place. */
const ORDRE = [1, 0, 2];

/** Les trois premières places. À égalité, même rang et même hauteur. Changer `key` relance l'animation. */
export function Podium({ potes, ecrire }: { potes: (Pote & { rang: number })[]; ecrire: (p: Pote) => string }) {
  return (
    <View style={styles.podium}>
      {ORDRE.map((i) => {
        const p = potes[i];
        const rang = p?.rang ?? i + 1;
        const premier = p !== undefined && rang === 1;
        return (
          // La troisième place arrive d'abord, la première en dernier. Coupé si le téléphone réduit les animations.
          <Animated.View key={i} entering={FadeInDown.duration(350).delay((2 - i) * 140)} accessible style={styles.place}>
            {premier && <Icone nom="couronne" taille={26} couleur={couleurs.chaud} />}
            {p && <Perso perso={p.perso} taille={premier ? 92 : 74} />}
            <Text style={[styles.nom, !p && styles.libre]} numberOfLines={2}>
              {p ? p.nom : 'Place à prendre'}
            </Text>
            <View style={[styles.marche, { minHeight: HAUTEURS[rang - 1] }, premier && styles.premiere, !p && styles.vide]}>
              <Text style={[styles.rang, premier && { color: couleurs.fond }, !p && styles.libre]}>{rang}</Text>
              {p && <Text style={[styles.valeur, premier && { color: couleurs.fond }]}>{ecrire(p)}</Text>}
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  place: { flex: 1, alignItems: 'center', gap: 6 },
  nom: { color: couleurs.texte, fontSize: 14, lineHeight: 18, fontFamily: polices.gras, textAlign: 'center' },
  libre: { color: couleurs.texteSecondaire },
  marche: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 8, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: couleurs.champ },
  premiere: { backgroundColor: couleurs.chaud },
  vide: { backgroundColor: couleurs.carte },
  rang: { color: couleurs.chaud, fontSize: 24, lineHeight: 28, fontFamily: polices.titre },
  valeur: { color: couleurs.texte, fontSize: 14, fontFamily: polices.gras, textAlign: 'center' },
});
