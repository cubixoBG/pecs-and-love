import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bouton, Carte, Champ, Ligne, Tuile } from '@/components/ui';
import { ajouterEau, annulerDerniereEau } from '@/db/nutrition';
import type { Db } from '@/db/types';
import { Battement } from '@/dessins/Battement';
import { Liquide } from '@/dessins/Liquide';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { contenants, type Contenances } from '@/domaine/nutrition';
import { couleurs, polices } from '@/theme';

export function CarteEau({
  jour,
  ml,
  objectif,
  contenances,
  detail = false,
  agir,
}: {
  jour: string;
  ml: number;
  objectif: number | null;
  contenances: Contenances;
  /** Ajoute la quantité libre. */
  detail?: boolean;
  agir: (action: (db: Db) => Promise<unknown>) => void;
}) {
  const [libre, setLibre] = useState('');
  const quantite = lireNombre(libre);
  const atteint = objectif !== null && ml >= objectif;
  return (
    <Carte>
      <View style={styles.tete}>
        <Battement fois={atteint ? 2 : 0} cle={atteint}>
          <Liquide forme="goutte" part={objectif ? ml / objectif : ml > 0 ? 0.5 : 0} taille={84} />
        </Battement>
        <View accessible style={{ flex: 1 }}>
          <Text style={styles.valeur}>{ecrireNombre(ml / 1000) || '0'} L</Text>
          <Text style={styles.detail}>
            {atteint ? 'Objectif atteint, tes muscles te kiffent.' : objectif ? `d’eau sur ${ecrireNombre(objectif / 1000)} L` : 'd’eau aujourd’hui'}
          </Text>
        </View>
        {ml > 0 && (
          <View>
            <Bouton icone="annuler" libelle="Annuler le dernier ajout" variante="secondaire" onPress={() => agir((db) => annulerDerniereEau(db, jour))} />
          </View>
        )}
      </View>
      <View style={styles.tuiles}>
        {contenants.map((c) => (
          <Tuile
            key={c.cle}
            icone={c.cle}
            titre={c.nom}
            detail={`${contenances[c.cle]} ml`}
            libelle={`Ajouter une ${c.nom.toLowerCase()}, ${contenances[c.cle]} ml`.replace('une verre', 'un verre')}
            onPress={() => agir((db) => ajouterEau(db, jour, contenances[c.cle]))}
          />
        ))}
      </View>
      {detail && (
        <Ligne>
          <Champ libelle="Autre quantité (ml)" keyboardType="decimal-pad" value={libre} onChangeText={setLibre} />
          <Bouton
            titre="Ajouter"
            desactive={!quantite || quantite > 5000}
            onPress={() => {
              agir((db) => ajouterEau(db, jour, Math.round(quantite!)));
              setLibre('');
            }}
          />
        </Ligne>
      )}
    </Carte>
  );
}

const styles = StyleSheet.create({
  tete: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  valeur: { color: couleurs.texte, fontSize: 34, lineHeight: 40, fontFamily: polices.titre },
  detail: { color: couleurs.texteSecondaire, fontSize: 15, fontFamily: polices.texte },
  tuiles: { flexDirection: 'row', gap: 8 },
});
