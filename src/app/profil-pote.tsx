import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { AvecIcone, Bouton, Carte, Champ, Titre } from '@/components/ui';
import { ecrireProfil, lireProfil } from '@/db/potes';
import type { Db } from '@/db/types';
import { avatars, type NomAvatar } from '@/dessins/avatars';
import { Perso } from '@/dessins/Perso';
import type { Profil } from '@/domaine/potes';
import { useDonnees } from '@/hooks/useDonnees';
import { actualiserEnSilence } from '@/potes/synchro';
import { couleurs, polices } from '@/theme';

const persos = Object.keys(avatars) as NomAvatar[];
const visibles = ['Ton nom et ton perso', 'Tes records au développé couché, au squat et au soulevé de terre', 'Tes séances de la semaine', 'Tes semaines réussies d’affilée', 'Ta dernière visite dans l’app'];

export default function EcranProfilPote() {
  const { donnees: profil, agir } = useDonnees(lireProfil);
  if (profil === undefined) return <Ecran>{null}</Ecran>;
  return <Formulaire profil={profil} agir={agir} />;
}

function Formulaire({ profil, agir }: { profil: Profil | null; agir: (action: (db: Db) => Promise<unknown>) => unknown }) {
  // Figé à l'ouverture : l'écran ne change pas de visage pendant qu'on valide.
  const [nouveau] = useState(profil === null);
  const [nom, setNom] = useState(profil?.nom ?? '');
  const [perso, setPerso] = useState(() => profil?.perso ?? persos[Math.floor(Math.random() * persos.length)]);
  // Ouvert d'office : tout le monde figure au classement, on ne sort pas sans profil.
  const obligatoire = useLocalSearchParams<{ obligatoire?: string }>().obligatoire === '1';
  useEffect(() => {
    if (!obligatoire) return;
    const abonnement = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => abonnement.remove();
  }, [obligatoire]);
  const { width } = useWindowDimensions();
  // Quatre par ligne, une fois retirées les marges de l'écran, de la carte et des cases.
  const taille = Math.floor((width - 66 - 3 * 6) / 4 - 10);

  const valider = () =>
    agir(async (db) => {
      await ecrireProfil(db, { nom: nom.trim(), perso });
      if (nouveau) return router.replace('/potes');
      actualiserEnSilence(db);
      router.back();
    });

  return (
    <Ecran>
      <Stack.Screen options={{ title: nouveau ? 'Coin potes' : 'Mon perso', headerBackVisible: !obligatoire }} />
      {nouveau && <Texte>Un classement entre potes pour se motiver. Choisis ton nom et ton perso.</Texte>}
      <Carte>
        <Champ libelle="Ton nom" value={nom} onChangeText={setNom} maxLength={20} autoCapitalize="words" autoCorrect={false} placeholder="20 caractères maximum" />
        <Text style={styles.libelle}>Ton perso</Text>
        <View style={styles.grille}>
          {persos.map((cle) => (
            <Pressable
              key={cle}
              accessibilityRole="radio"
              accessibilityLabel={avatars[cle].nom}
              accessibilityState={{ checked: cle === perso }}
              onPress={() => setPerso(cle)}
              style={[styles.case, cle === perso && styles.choisie]}>
              <Perso perso={cle} taille={taille} />
              <Text style={[styles.nomPerso, cle === perso && { color: couleurs.accent }]} numberOfLines={1} adjustsFontSizeToFit>
                {avatars[cle].nom}
              </Text>
            </Pressable>
          ))}
        </View>
      </Carte>
      <Carte>
        <Titre>Ce que les autres verront</Titre>
        <Texte>Toutes les personnes qui ont l’app verront :</Texte>
        <View style={{ gap: 6 }}>
          {visibles.map((v) => (
            <AvecIcone key={v} nom="coche">
              <Text style={styles.visible}>{v}</Text>
            </AvecIcone>
          ))}
        </View>
        <AvecIcone nom="cadenas">
          <Texte>Ton poids, tes photos, tes repas et ton sommeil ne sont jamais envoyés.</Texte>
        </AvecIcone>
      </Carte>
      {nom.trim() === '' && <Texte>Il manque ton nom, tout en haut.</Texte>}
      <Bouton titre={nouveau ? 'Rejoindre les potes' : 'Enregistrer'} desactive={nom.trim() === ''} onPress={valider} />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  libelle: { color: couleurs.texteSecondaire, fontSize: 14, fontFamily: polices.texte },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  case: { padding: 3, gap: 2, alignItems: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: 20 },
  choisie: { borderColor: couleurs.accent, backgroundColor: couleurs.champ },
  nomPerso: { color: couleurs.texteSecondaire, fontSize: 12, fontFamily: polices.gras },
  visible: { color: couleurs.texte, fontSize: 16, lineHeight: 22, fontFamily: polices.texte },
});
