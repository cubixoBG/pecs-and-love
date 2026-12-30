import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Alert, Linking, Switch, Text, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Carte, Titre } from '@/components/ui';
import { ecrirePhotos, fichierPhoto, lirePhotos } from '@/corps/fichiersPhotos';
import { listerPhotos } from '@/db/corps';
import { ecrireReglage, lireReglage } from '@/db/reglages';
import { exporter, restaurer, verifierSauvegarde } from '@/db/sauvegarde';
import type { Db } from '@/db/types';
import { jourLocal } from '@/domaine/dates';
import { compter } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { potesActifs } from '@/potes/config';
import { ReglagesPotes } from '@/potes/ReglagesPotes';
import { annulerFinRepos, preparerAlertes } from '@/repos/alertes';
import { CLE_ALERTE, useRepos } from '@/repos/ReposProvider';
import { couleurs, polices } from '@/theme';

const lireAlerte = async (db: Db) => (await lireReglage(db, CLE_ALERTE)) === '1';

async function partagerExport(db: Db, avecPhotos: boolean) {
  const contenu = await exporter(db, avecPhotos ? await lirePhotos(await listerPhotos(db)) : undefined);
  const fichier = new File(Paths.cache, `pecs-and-love-${jourLocal(new Date())}.json`);
  fichier.create({ overwrite: true });
  fichier.write(contenu);
  await Sharing.shareAsync(fichier.uri, { mimeType: 'application/json', dialogTitle: 'Enregistrer ma sauvegarde' });
}

function Interrupteur({ libelle, actif, onChange }: { libelle: string; actif: boolean; onChange: (actif: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
      <Text style={{ flex: 1, color: couleurs.texte, fontSize: 17, fontFamily: polices.texte }}>{libelle}</Text>
      <Switch
        accessibilityLabel={libelle}
        value={actif}
        onValueChange={onChange}
        trackColor={{ true: couleurs.accentAttenue, false: couleurs.champ }}
        thumbColor={actif ? couleurs.accent : couleurs.texteSecondaire}
      />
    </View>
  );
}

export default function Parametres() {
  const { donnees: alerte = false, agir } = useDonnees(lireAlerte);
  const { arreter } = useRepos();
  const [avecPhotos, setAvecPhotos] = useState(false);

  const changerAlerte = (active: boolean) =>
    agir(async (db) => {
      if (active && !(await preparerAlertes())) {
        Alert.alert('Notifications bloquées', 'Autorise-les dans les réglages du téléphone.', [
          { text: 'Plus tard', style: 'cancel' },
          { text: 'Ouvrir les réglages', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      await ecrireReglage(db, CLE_ALERTE, active ? '1' : '0');
      if (!active) await annulerFinRepos();
    });

  const importer = () =>
    agir(async (db) => {
      const choix = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'application/octet-stream', 'text/plain'] });
      if (choix.canceled) return;
      const sauvegarde = await verifierSauvegarde(db, await new File(choix.assets[0].uri).text());
      const seances = sauvegarde.tables.seance_realisee?.length ?? 0;
      Alert.alert(
        'Remplacer toutes tes données ?',
        `La sauvegarde du ${new Date(sauvegarde.date).toLocaleDateString('fr-FR')} contient ${compter(seances, 'séance faite', 'séances faites')}. Tes données actuelles seront effacées${sauvegarde.photos ? ', photos comprises' : ', sauf tes photos'}.`,
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: 'Remplacer',
            style: 'destructive',
            onPress: () =>
              agir(async (base) => {
                const anciennes = sauvegarde.photos ? await listerPhotos(base) : [];
                if (sauvegarde.photos) ecrirePhotos(sauvegarde.photos);
                await restaurer(base, sauvegarde);
                for (const { fichier } of anciennes) {
                  if (!(fichier in sauvegarde.photos!) && fichierPhoto(fichier).exists) fichierPhoto(fichier).delete();
                }
                arreter();
                Alert.alert('C’est fait', 'Tes données ont été restaurées.');
              }),
          },
        ]
      );
    });

  return (
    <Ecran titre="Paramètres">
      <Carte>
        <Interrupteur libelle="Alerte de fin de repos et d’intervalle" actif={alerte} onChange={changerAlerte} />
      </Carte>
      <Bouton titre="Régler mes rappels" variante="secondaire" onPress={() => router.push('/rappels')} />
      {potesActifs && <ReglagesPotes />}
      <Carte>
        <Titre>Sauvegarde</Titre>
        <Texte>Garde ce fichier hors du téléphone, par exemple sur Drive ou par mail. Il n’est pas chiffré : garde-le pour toi.</Texte>
        <Interrupteur libelle="Ajouter mes photos avant / après" actif={avecPhotos} onChange={setAvecPhotos} />
        <Texte>
          {avecPhotos
            ? 'Tes photos seront lisibles par toute personne qui a le fichier.'
            : 'Sans cette case, tes photos ne sont sauvegardées nulle part.'}
        </Texte>
        <Bouton titre="Exporter mes données" onPress={() => agir((db) => partagerExport(db, avecPhotos))} />
        <Bouton titre="Importer une sauvegarde" variante="secondaire" onPress={importer} />
      </Carte>
      <Carte>
        <Titre>À propos</Titre>
        <Texte>Données produits : Open Food Facts, sous licence ODbL.</Texte>
        <Texte>Version {Constants.expoConfig?.version}</Texte>
        <Texte>Canal : {Updates.channel || 'développement'}</Texte>
        <Texte>Mise à jour : {Updates.updateId?.slice(0, 8) ?? 'version d’origine de l’APK'}</Texte>
      </Carte>
    </Ecran>
  );
}
