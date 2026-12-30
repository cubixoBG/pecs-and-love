import { router } from 'expo-router';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Ligne, Titre } from '@/components/ui';
import { creerSeance, echangerPositions } from '@/db/programme';
import type { Db, Programme as TypeProgramme, SeanceModele } from '@/db/types';
import { joursSemaine } from '@/domaine/dates';
import { compter } from '@/domaine/nombres';

export function Programme({
  programme,
  seances,
  agir,
}: {
  programme: TypeProgramme;
  seances: SeanceModele[];
  agir: (action: (db: Db) => Promise<unknown>) => void;
}) {
  const rotation = programme.mode === 'rotation';
  const ajouter = () =>
    agir(async (db) => {
      const id = await creerSeance(db, programme.id, `Séance ${seances.length + 1}`, rotation ? null : 1);
      router.push(`/seance-modele/${id}`);
    });

  return (
    <>
      <Titre>{programme.nom}</Titre>
      <Texte>
        {rotation
          ? `Rotation, les ${programme.jours.map((j) => joursSemaine[j - 1].toLowerCase()).join(', ')}`
          : 'Jours fixes'}
      </Texte>
      {seances.map((s, i) => (
        <Carte key={s.id}>
          <Titre>{s.nom}</Titre>
          <Texte>
            {rotation ? '' : s.jour ? `${joursSemaine[s.jour - 1]}, ` : 'Jour à choisir, '}
            {compter(s.nb_exercices, 'exercice')}
          </Texte>
          <Ligne>
            <Bouton titre="Modifier" variante="secondaire" onPress={() => router.push(`/seance-modele/${s.id}`)} />
            {rotation && i > 0 && (
              <Bouton
                icone="haut"
                libelle={`Monter ${s.nom}`}
                variante="secondaire"
                onPress={() => agir((db) => echangerPositions(db, 'seance_modele', s, seances[i - 1]))}
              />
            )}
          </Ligne>
        </Carte>
      ))}
      <Bouton titre="Ajouter une séance" icone="plus" onPress={ajouter} />
      <Bouton titre="Modifier le programme" variante="secondaire" onPress={() => router.push('/programme')} />
      <Bouton titre="Partager" icone="partage" variante="secondaire" onPress={() => router.push('/partager')} />
      <Bouton titre="Recevoir un programme" icone="scan" variante="secondaire" onPress={() => router.push('/recevoir')} />
    </>
  );
}
