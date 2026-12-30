import { File, Paths } from 'expo-file-system';
import { useKeepAwake } from 'expo-keep-awake';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Choix, Titre } from '@/components/ui';
import { preparerPartage } from '@/db/partage';
import { listerSeances, programmeActif } from '@/db/programme';
import type { Db } from '@/db/types';
import { ecrirePartage, MAX_QR } from '@/domaine/partage';
import { useDonnees } from '@/hooks/useDonnees';
import { CodeQR } from '@/partage/CodeQR';

async function envoyerFichier(contenu: string) {
  const fichier = new File(Paths.cache, 'programme-pecs-and-love.json');
  fichier.create({ overwrite: true });
  fichier.write(contenu);
  await Sharing.shareAsync(fichier.uri, { mimeType: 'application/json', dialogTitle: 'Envoyer mon programme' });
}

export default function Partager() {
  useKeepAwake();
  // null : tout le programme.
  const [choisies, setChoisies] = useState<number[] | null>(null);
  const lire = useCallback(
    async (db: Db) => {
      const programme = await programmeActif(db);
      if (!programme) return null;
      const seances = (await listerSeances(db, programme.id, programme.mode)).filter((s) => s.nb_exercices > 0);
      const ids = choisies ?? seances.map((s) => s.id);
      return { seances, ids, contenu: ids.length > 0 ? ecrirePartage(await preparerPartage(db, programme, ids)) : null };
    },
    [choisies]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran>{null}</Ecran>;
  const { seances, ids, contenu } = donnees;

  return (
    <Ecran>
      <Texte>Seuls les exercices, les séries, les objectifs et les repos sont partagés. Jamais tes charges ni tes notes.</Texte>
      <Titre>Séances à partager</Titre>
      <Choix
        options={seances.map((s) => ({ valeur: s.id, libelle: s.nom }))}
        choisis={ids}
        onChoix={(id) => setChoisies(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])}
      />
      {seances.length === 0 && <Texte>Ajoute d’abord des exercices à une séance.</Texte>}
      {contenu && (
        <>
          {contenu.length <= MAX_QR ? (
            <>
              <CodeQR contenu={contenu} />
              <Texte>Ton pote ouvre Planning, Mon programme, puis « Recevoir un programme ».</Texte>
            </>
          ) : (
            <Texte>Trop de contenu pour un QR code. Choisis moins de séances, ou envoie le fichier.</Texte>
          )}
          <Bouton titre="Envoyer un fichier" onPress={() => agir(() => envoyerFichier(contenu))} />
        </>
      )}
    </Ecran>
  );
}
