import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useCallback } from 'react';
import { Alert } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { AvecIcone, Bouton, Carte, Titre } from '@/components/ui';
import { supprimerDeLHistorique } from '@/db/progression';
import { lireExercicesRealises, lireSeanceRealisee } from '@/db/realise';
import type { Db } from '@/db/types';
import { ecrireJour, jourLocal } from '@/domaine/dates';
import { ecrireDuree } from '@/domaine/nombres';
import { ecrireMesure, recordsBattus } from '@/domaine/progression';
import { ecrireSerie } from '@/domaine/series';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs } from '@/theme';

export default function SeancePassee() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const lire = useCallback(
    async (db: Db) => ({ seance: await lireSeanceRealisee(db, id), exercices: await lireExercicesRealises(db, id) }),
    [id]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees?.seance) return <Ecran>{null}</Ecran>;
  const { seance, exercices } = donnees;

  const supprimer = () =>
    Alert.alert('Supprimer cette séance ?', 'Ses séries, records et points de courbe seront effacés.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () =>
          agir(async (db) => {
            await supprimerDeLHistorique(db, id, jourLocal(new Date()));
            router.back();
          }),
      },
    ]);

  return (
    <Ecran>
      <Stack.Screen options={{ title: seance.nom }} />
      <Texte>
        {ecrireJour(seance.jour)}, {ecrireDuree((seance.fin ?? seance.debut) - seance.debut)}
      </Texte>
      {exercices
        .filter((e) => e.faites.length > 0)
        .map((e) => {
          const battus = recordsBattus(e.type, e.avant, e.faites);
          return (
            <Carte key={e.id}>
              <Titre>{e.nom}</Titre>
              {e.faites.map((s) => (
                <Fragment key={s.id}>
                  <Texte>
                    {ecrireSerie(e.type, s)}
                    {s.rpe !== null ? `, RPE ${s.rpe}` : ''}
                    {s.note ? `, ${s.note}` : ''}
                  </Texte>
                  {(battus.get(s.id) ?? []).map((r) => (
                    <AvecIcone key={r.mesure.cle} nom="trophee" couleur={couleurs.chaud}>
                      <Texte>
                        {r.mesure.libelle} : {ecrireMesure(r.mesure, r.valeur)}
                      </Texte>
                    </AvecIcone>
                  ))}
                </Fragment>
              ))}
              <Bouton titre="Voir ma progression" variante="secondaire" onPress={() => router.push(`/exercice/${e.exercice_id}`)} />
            </Carte>
          );
        })}
      <Bouton titre="Image à partager" icone="partage" variante="secondaire" onPress={() => router.push(`/recap/${id}`)} />
      <Bouton titre="Supprimer la séance" variante="danger" onPress={supprimer} />
    </Ecran>
  );
}
