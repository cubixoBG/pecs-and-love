import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Scanner } from '@/components/Scanner';
import { Bouton, Carte, Titre } from '@/components/ui';
import { importerPartage } from '@/db/partage';
import { programmeActif } from '@/db/programme';
import { catalogue } from '@/domaine/catalogue';
import { joursSemaine } from '@/domaine/dates';
import { lirePartage, MAX_FICHIER, type Partage } from '@/domaine/partage';
import { alerteErreur, useDonnees } from '@/hooks/useDonnees';

const noms = new Map(catalogue.map((e) => [e.id, e.nom]));
const connus = new Set(noms.keys());

export default function Recevoir() {
  const { donnees: actif, agir } = useDonnees(programmeActif);
  const [recu, setRecu] = useState<Partage | null>(null);
  const [essai, setEssai] = useState(0);
  if (actif === undefined) return <Ecran>{null}</Ecran>;

  const ouvrirCode = (code: string) => {
    try {
      setRecu(lirePartage(code, connus));
    } catch (e) {
      alerteErreur(e);
      setEssai((n) => n + 1);
    }
  };
  const ouvrirFichier = () =>
    agir(async () => {
      const choix = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'application/octet-stream', 'text/plain'] });
      if (choix.canceled) return;
      if ((choix.assets[0].size ?? 0) > MAX_FICHIER) throw new Error('Ce fichier est trop gros pour être un programme.');
      setRecu(lirePartage(await new File(choix.assets[0].uri).text(), connus));
    });
  const importer = (vers: 'actif' | 'nouveau') =>
    agir(async (db) => {
      await importerPartage(db, recu!, vers);
      router.back();
    });

  if (!recu) {
    return (
      <Ecran>
        <Scanner key={essai} types={['qr']} raison="La caméra sert à lire le QR code. Aucune photo n’est prise." onCode={ouvrirCode} />
        <Texte>Place le QR code de ton pote devant la caméra.</Texte>
        <Bouton titre="Ouvrir un fichier" variante="secondaire" onPress={ouvrirFichier} />
      </Ecran>
    );
  }

  const nom = (id: string) => noms.get(id) ?? recu.perso.find((e) => e.id === id)?.nom;
  return (
    <Ecran>
      <Titre>{recu.nom}</Titre>
      <Texte>{recu.mode === 'fixe' ? 'Jours fixes' : 'Rotation'}</Texte>
      {recu.seances.map((s, i) => (
        <Carte key={i}>
          <Titre>{s.nom}</Titre>
          {s.jour !== null && <Texte>{joursSemaine[s.jour - 1]}</Texte>}
          <Texte>{s.exercices.map((e) => `${e.series} × ${nom(e.id)}`).join('\n')}</Texte>
        </Carte>
      ))}
      {actif && <Bouton titre={`Ajouter à « ${actif.nom} »`} onPress={() => importer('actif')} />}
      <Bouton titre="Créer un nouveau programme" variante={actif ? 'secondaire' : 'principal'} onPress={() => importer('nouveau')} />
      {actif && <Texte>Un nouveau programme remplace « {actif.nom} » au planning. L’ancien est gardé et peut être repris.</Texte>}
      <Bouton titre="Annuler" variante="secondaire" onPress={() => setRecu(null)} />
    </Ecran>
  );
}
