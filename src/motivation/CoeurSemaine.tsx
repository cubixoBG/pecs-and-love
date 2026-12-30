import { StyleSheet, Text, View } from 'react-native';

import { Battement } from '@/dessins/Battement';
import { Icone } from '@/dessins/Icone';
import { Liquide } from '@/dessins/Liquide';
import type { Serie } from '@/domaine/motivation';
import { compter } from '@/domaine/nombres';
import { couleurs, polices } from '@/theme';

/** Le cœur de la semaine : il se remplit à chaque séance et bat quand l'objectif est atteint. */
export function CoeurSemaine({ serie }: { serie: Serie & { objectif: number } }) {
  const { cetteSemaine, objectif, actuelle } = serie;
  const reste = objectif - cetteSemaine;
  return (
    <View style={styles.ligne}>
      <Battement fois={reste <= 0 ? 3 : 1} cle={cetteSemaine}>
        <Liquide forme="coeur" part={cetteSemaine / objectif} taille={112}>
          <Text style={styles.compte}>
            {cetteSemaine}/{objectif}
          </Text>
        </Liquide>
      </Battement>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={styles.titre}>{reste <= 0 ? 'Semaine réussie' : `Encore ${compter(reste, 'séance')}`}</Text>
        <Text style={styles.detail}>{reste <= 0 ? 'Ton cœur est plein, bravo.' : 'pour remplir ton cœur cette semaine'}</Text>
        {actuelle > 0 && (
          <View style={styles.flamme}>
            <Icone nom="flamme" taille={22} couleur={couleurs.chaud} />
            <Text style={styles.streak}>{compter(actuelle, 'semaine')} d’affilée</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  // Ombre : le chiffre reste lisible sur la partie vide comme sur la partie pleine.
  compte: { color: couleurs.texte, fontSize: 26, fontFamily: polices.titre, textShadowColor: couleurs.fond, textShadowRadius: 8 },
  titre: { color: couleurs.texte, fontSize: 22, lineHeight: 26, fontFamily: polices.titre },
  detail: { color: couleurs.texteSecondaire, fontSize: 15, lineHeight: 21, fontFamily: polices.texte },
  flamme: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streak: { color: couleurs.chaud, fontSize: 15, fontFamily: polices.gras },
});
