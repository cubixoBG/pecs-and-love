import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Silhouette } from '@/components/Silhouette';
import { Bouton, Champ, Choix, Ligne } from '@/components/ui';
import { ajouterExercice, listerExercices } from '@/db/programme';
import { typesExercice, type TypeExercice } from '@/domaine/exercices';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs, polices } from '@/theme';

const simplifier = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const optionsTypes = (Object.entries(typesExercice) as [TypeExercice, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));

export default function ChoisirExercice() {
  const seance = Number(useLocalSearchParams<{ seance: string }>().seance);
  const { bottom } = useSafeAreaInsets();
  const { donnees = [], agir } = useDonnees(listerExercices);
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState<TypeExercice | null>(null);
  const visibles = donnees.filter((e) => (!type || e.type === type) && simplifier(e.nom).includes(simplifier(recherche.trim())));

  return (
    <FlatList
      data={visibles}
      keyExtractor={(e) => e.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: bottom + 24 }}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Champ libelle="Rechercher" value={recherche} onChangeText={setRecherche} placeholder="Ex. squat" />
          <Choix options={optionsTypes} choisis={type ? [type] : []} onChoix={(t) => setType(t === type ? null : t)} />
          <Bouton titre="Créer mon exercice" variante="secondaire" onPress={() => router.push(`/nouvel-exercice?seance=${seance}`)} />
        </View>
      }
      ListEmptyComponent={<Text style={styles.detail}>Aucun exercice trouvé. Tu peux créer le tien.</Text>}
      renderItem={({ item }) => (
        <View style={styles.ligne}>
          <Silhouette exercice={item} hauteur={90} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={styles.nom}>{item.nom}</Text>
            <Text style={styles.detail}>{item.materiel}</Text>
            <Ligne>
              <Bouton titre="Fiche" variante="secondaire" onPress={() => router.push(`/exercice/${item.id}`)} />
              <Bouton
                titre="Ajouter"
                onPress={() =>
                  agir(async (db) => {
                    await ajouterExercice(db, seance, item);
                    router.back();
                  })
                }
              />
            </Ligne>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, backgroundColor: couleurs.carte },
  nom: { color: couleurs.texte, fontSize: 17, fontFamily: polices.gras },
  detail: { color: couleurs.texteSecondaire, fontSize: 15, fontFamily: polices.texte },
});
