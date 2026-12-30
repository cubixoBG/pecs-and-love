import * as Sharing from 'expo-sharing';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { Ecran, Texte } from '@/components/Ecran';
import { AvecIcone, Bouton } from '@/components/ui';
import { gainsDeSeance, lireSerie } from '@/db/motivation';
import { lireResume } from '@/db/realise';
import type { Db } from '@/db/types';
import { Battement } from '@/dessins/Battement';
import { Celebration } from '@/dessins/Celebration';
import { Degrade } from '@/dessins/Degrade';
import { Icone } from '@/dessins/Icone';
import { Liquide } from '@/dessins/Liquide';
import { ecrireHeures } from '@/domaine/corps';
import { ecrireJour } from '@/domaine/dates';
import { compter, ecrireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs, polices } from '@/theme';

export default function Recap() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const lire = useCallback(
    async (db: Db) => ({ seance: await lireResume(db, id), gains: await gainsDeSeance(db, id), serie: await lireSerie(db) }),
    [id]
  );
  const { donnees, agir } = useDonnees(lire);
  const image = useRef<ComponentRef<typeof View>>(null);
  if (!donnees?.seance) return <Ecran>{null}</Ecran>;
  const { seance, gains, serie } = donnees;

  const partager = () =>
    agir(async () => {
      const uri = await captureRef(image, { format: 'png', result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Partager ma séance' });
    });
  const minutes = Math.round((seance.fin! - seance.debut) / 60_000);
  const chiffres: { valeur: string; libelle: string; fete?: boolean }[] = [
    { valeur: minutes < 60 ? `${minutes} min` : ecrireHeures(minutes), libelle: 'Durée' },
    { valeur: String(seance.nb_series), libelle: seance.nb_series >= 2 ? 'Séries' : 'Série' },
    ...(seance.poids_moyen ? [{ valeur: `${ecrireNombre(Math.round(seance.poids_moyen * 10) / 10)} kg`, libelle: 'Poids moyen' }] : []),
    ...(gains.records > 0 ? [{ valeur: String(gains.records), libelle: gains.records >= 2 ? 'Records battus' : 'Record battu', fete: true }] : []),
  ];

  return (
    <Ecran>
      <Stack.Screen options={{ title: 'Bien joué !' }} />
      {/* collapsable : sans ça, Android peut supprimer la vue et la capture échoue. */}
      <View>
        <View ref={image} collapsable={false} style={styles.image}>
          <Degrade de="#17564E" vers="#101B1E" />
          <Text style={styles.marque}>Pecs & Love</Text>
          <View style={{ alignItems: 'center' }}>
            <Battement fois={2}>
              <Liquide forme="coeur" part={1} taille={130}>
                <Icone nom="haltere" taille={62} couleur={couleurs.fond} />
              </Liquide>
            </Battement>
          </View>
          <View>
            <Text style={styles.nom}>{seance.nom}</Text>
            <Text style={styles.date}>{ecrireJour(seance.jour)}</Text>
          </View>
          <View style={styles.chiffres}>
            {chiffres.map((c) => (
              <View key={c.libelle} style={{ minWidth: '45%' }}>
                <Text style={[styles.valeur, c.fete && { color: couleurs.chaud }]}>{c.valeur}</Text>
                <Text style={styles.date}>{c.libelle}</Text>
              </View>
            ))}
          </View>
          {serie.actuelle > 0 && (
            <AvecIcone nom="flamme" couleur={couleurs.chaud}>
              <Text style={styles.gain}>{compter(serie.actuelle, 'semaine')} d’affilée</Text>
            </AvecIcone>
          )}
          {gains.badges.map((b) => (
            <AvecIcone key={b.cle} nom={b.icone} couleur={couleurs.chaud}>
              <Text style={styles.gain}>Nouveau badge : {b.nom}</Text>
            </AvecIcone>
          ))}
        </View>
        <Celebration />
      </View>
      <Texte>L’image partagée est exactement celle-ci.</Texte>
      <Bouton titre="Partager l’image" icone="partage" onPress={partager} />
      <Bouton titre="Voir le détail" variante="secondaire" onPress={() => router.dismissTo(`/historique/${id}`)} />
      <Bouton titre="Fermer" variante="secondaire" onPress={() => router.back()} />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  image: { gap: 20, padding: 24, borderRadius: 26, overflow: 'hidden', backgroundColor: couleurs.carte },
  marque: { color: couleurs.accent, fontSize: 18, fontFamily: polices.titre },
  nom: { color: couleurs.texte, fontSize: 32, fontFamily: polices.titre },
  date: { color: couleurs.texteSecondaire, fontSize: 16, fontFamily: polices.texte },
  chiffres: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  valeur: { color: couleurs.texte, fontSize: 28, fontFamily: polices.titre },
  gain: { color: couleurs.texte, fontSize: 17, fontFamily: polices.texte },
});
