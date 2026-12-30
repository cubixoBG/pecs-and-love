import { useLocalSearchParams } from 'expo-router';

import { Ecran, Texte } from '@/components/Ecran';
import { Progression } from '@/components/Progression';
import { Silhouette } from '@/components/Silhouette';
import { Carte, Titre } from '@/components/ui';
import { listerExercices } from '@/db/programme';
import { muscles } from '@/domaine/exercices';
import { useDonnees } from '@/hooks/useDonnees';

export default function FicheExercice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { donnees } = useDonnees(listerExercices);
  const e = donnees?.find((x) => x.id === id);
  if (!e) return <Ecran>{null}</Ecran>;

  return (
    <Ecran>
      <Titre>{e.nom}</Titre>
      <Silhouette exercice={e} hauteur={220} />
      <Carte>
        {e.consigne !== '' && <Texte>{e.consigne}</Texte>}
        <Texte>Matériel : {e.materiel}</Texte>
        {e.principaux.length > 0 && <Texte>Principaux : {e.principaux.map((m) => muscles[m]).join(', ')}</Texte>}
        {e.secondaires.length > 0 && <Texte>Secondaires : {e.secondaires.map((m) => muscles[m]).join(', ')}</Texte>}
      </Carte>
      <Progression key={e.id} exercice={e} />
    </Ecran>
  );
}
