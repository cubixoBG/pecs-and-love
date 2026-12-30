import { useCallback, useState } from 'react';

import { Courbe } from '@/components/Courbe';
import { Texte } from '@/components/Ecran';
import { Carte, Choix, Titre } from '@/components/ui';
import { historiqueExercice } from '@/db/progression';
import type { Db } from '@/db/types';
import { ecrireJour } from '@/domaine/dates';
import type { Exercice } from '@/domaine/exercices';
import { ecrireMesure, mesuresParType, records, sansEchauffement } from '@/domaine/progression';
import { ecrireSerie } from '@/domaine/series';
import { useDonnees } from '@/hooks/useDonnees';

const SEANCES_LISTEES = 10;

export function Progression({ exercice }: { exercice: Exercice }) {
  const { donnees: seances } = useDonnees(useCallback((db: Db) => historiqueExercice(db, exercice.id), [exercice.id]));
  const mesures = mesuresParType[exercice.type];
  const [cle, setCle] = useState(mesures[0].cle);
  if (!seances) return null;
  if (seances.length === 0) {
    return (
      <Carte>
        <Titre>Progression</Titre>
        <Texte>Ta courbe et tes records s’afficheront après ta première séance.</Texte>
      </Carte>
    );
  }

  const mesure = mesures.find((m) => m.cle === cle)!;
  const points = seances.flatMap((s) => {
    const valeur = mesure.calculer(sansEchauffement(s.series));
    return valeur === null ? [] : [{ id: s.seance_id, jour: s.jour, date: s.debut, valeur }];
  });
  const meilleurs = records(exercice.type, seances.flatMap((s) => s.series));

  return (
    <>
      <Carte>
        <Titre>Progression</Titre>
        {mesures.length > 1 && (
          <Choix options={mesures.map((m) => ({ valeur: m.cle, libelle: m.libelle }))} choisis={[cle]} onChoix={setCle} />
        )}
        <Courbe key={cle} titre={mesure.libelle} points={points} ecrire={(v) => ecrireMesure(mesure, v)} />
        {points.length === 0 && <Texte>Aucune valeur pour cette mesure.</Texte>}
        {points.length === 1 && <Texte>La courbe apparaîtra à partir de deux séances.</Texte>}
        {cle === '1rm' && <Texte>Estimation à partir de tes séries de 12 reps ou moins.</Texte>}
      </Carte>
      {meilleurs.length > 0 && (
        <Carte>
          <Titre>Mes records</Titre>
          {meilleurs.map((r) => (
            <Texte key={r.mesure.cle}>
              {r.mesure.libelle} : {ecrireMesure(r.mesure, r.valeur)}
            </Texte>
          ))}
        </Carte>
      )}
      <Carte>
        <Titre>Dernières séances</Titre>
        {seances.slice(-SEANCES_LISTEES).reverse().map((s) => (
          <Texte key={s.seance_id}>
            {ecrireJour(s.jour)} : {s.series.map((x) => ecrireSerie(exercice.type, x)).join(', ')}
          </Texte>
        ))}
      </Carte>
    </>
  );
}
