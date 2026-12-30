import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { NavJour } from '@/components/NavJour';
import { Bouton, Carte, Ligne, Titre } from '@/components/ui';
import { effacerPhoto, fichierPhoto, garderPhoto } from '@/corps/fichiersPhotos';
import { ajouterPhoto, listerPhotos, type Photo } from '@/db/corps';
import type { Db } from '@/db/types';
import { jourLocal } from '@/domaine/dates';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs, polices } from '@/theme';

// Après une restauration Android, la liste revient mais pas les fichiers : on ne montre que ceux présents.
const lire = async (db: Db) => (await listerPhotos(db)).filter((p) => fichierPhoto(p.fichier).exists);
const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5 };
const ecrireDate = (jour: string) => jour.split('-').reverse().join('/');

export default function Photos() {
  const { donnees: photos, agir } = useDonnees(lire);
  const [jour, setJour] = useState(jourLocal(new Date()));
  const [choisies, setChoisies] = useState<number[]>([]);
  if (!photos) return <Ecran>{null}</Ecran>;

  const ajouter = (source: 'camera' | 'galerie') =>
    agir(async (db) => {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          if (!permission.canAskAgain) await Linking.openSettings();
          return;
        }
      }
      const r = await (source === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
      if (!r.canceled) await ajouterPhoto(db, jour, await garderPhoto(r.assets[0].uri));
    });
  const effacer = (p: Photo) =>
    Alert.alert('Effacer cette photo ?', 'Elle ne pourra pas être récupérée.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Effacer', style: 'destructive', onPress: () => agir((db) => effacerPhoto(db, p)) },
    ]);
  // Au-delà de deux, la plus ancienne sélection laisse sa place.
  const choisir = (id: number) =>
    setChoisies((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-2)));

  const comparees = photos.filter((p) => choisies.includes(p.id)).reverse();

  return (
    <Ecran>
      <Texte>Tes photos restent dans l’app, sur ce téléphone. Elles ne sont sauvegardées que si tu coches la case dans l’export.</Texte>
      <NavJour jour={jour} onJour={setJour} />
      <Ligne>
        <Bouton titre="Prendre une photo" icone="photo" onPress={() => ajouter('camera')} />
        <Bouton titre="Galerie" variante="secondaire" onPress={() => ajouter('galerie')} />
      </Ligne>
      {comparees.length === 2 && (
        <Carte>
          <Titre>Avant / après</Titre>
          <View style={styles.rangee}>
            {comparees.map((p) => (
              <View key={p.id} style={{ flex: 1, gap: 4 }}>
                <Image source={{ uri: fichierPhoto(p.fichier).uri }} style={styles.comparee} resizeMode="contain" />
                <Text style={styles.date}>{ecrireDate(p.jour)}</Text>
              </View>
            ))}
          </View>
        </Carte>
      )}
      {photos.length === 0 && <Texte>Ajoute ta première photo : c’est le « avant ».</Texte>}
      {photos.length > 1 && comparees.length < 2 && <Texte>Touche deux photos pour les comparer.</Texte>}
      <View style={styles.grille}>
        {photos.map((p) => {
          const choisie = choisies.includes(p.id);
          return (
            <View key={p.id} style={styles.case}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Photo du ${ecrireDate(p.jour)}`}
                accessibilityState={{ selected: choisie }}
                onPress={() => choisir(p.id)}
                style={[styles.cadre, choisie && { borderColor: couleurs.accent }]}>
                <Image source={{ uri: fichierPhoto(p.fichier).uri }} style={styles.vignette} />
              </Pressable>
              <Text style={styles.date}>{ecrireDate(p.jour)}</Text>
              <Bouton titre="Effacer" libelle={`Effacer la photo du ${ecrireDate(p.jour)}`} variante="danger" onPress={() => effacer(p)} />
            </View>
          );
        })}
      </View>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  rangee: { flexDirection: 'row', gap: 8 },
  comparee: { width: '100%', aspectRatio: 3 / 4, borderRadius: 12, backgroundColor: couleurs.fond },
  date: { color: couleurs.texteSecondaire, fontSize: 14, fontFamily: polices.texte, textAlign: 'center' },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  case: { width: '47%', gap: 4 },
  cadre: { borderWidth: 3, borderColor: couleurs.fond, borderRadius: 14, overflow: 'hidden' },
  vignette: { width: '100%', aspectRatio: 3 / 4 },
});
