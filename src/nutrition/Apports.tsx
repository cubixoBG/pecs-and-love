import { StyleSheet, Text, View } from 'react-native';

import { ecrireNombre } from '@/domaine/nombres';
import { clesMacros, macros, totaux, uniteMacro, type Macros } from '@/domaine/nutrition';
import { couleurs, polices } from '@/theme';

/** Calories et macros d'un ou de plusieurs aliments, sur une ligne. « ≥ » : un aliment n'a pas cette valeur. */
export function Apports({ lignes }: { lignes: Macros[] }) {
  const total = totaux(lignes);
  return (
    <View style={styles.ligne}>
      {clesMacros.map((m) => {
        const { valeur, partiel } = total[m];
        const inconnu = lignes.every((l) => l[m] === null);
        const texte = `${ecrireNombre(Math.round(valeur))} ${uniteMacro(m)}`;
        return (
          <View key={m} accessible accessibilityLabel={`${macros[m]} : ${inconnu ? 'inconnu' : `${partiel ? 'au moins ' : ''}${texte}`}`} style={styles.case}>
            <Text style={[styles.valeur, m === 'kcal' && { color: couleurs.accent }]} numberOfLines={1} adjustsFontSizeToFit>
              {inconnu ? '?' : `${partiel ? '≥ ' : ''}${texte}`}
            </Text>
            <Text style={styles.libelle} numberOfLines={1} adjustsFontSizeToFit>
              {macros[m]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: 6 },
  case: { flex: 1, alignItems: 'center' },
  valeur: { color: couleurs.texte, fontSize: 17, lineHeight: 23, fontFamily: polices.gras, fontVariant: ['tabular-nums'] },
  libelle: { color: couleurs.texteSecondaire, fontSize: 13, fontFamily: polices.texte },
});
