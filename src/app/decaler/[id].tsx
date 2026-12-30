import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Choix, Titre } from '@/components/ui';
import { appliquerDecalage, lirePlanifiee, listerPrevues, preparerDecalage } from '@/db/planning';
import type { Db } from '@/db/types';
import { ajouterJours, ecrireJour, jourLocal } from '@/domaine/dates';
import { useDonnees } from '@/hooks/useDonnees';

export default function Decaler() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const lire = useCallback(async (db: Db) => ({ seance: await lirePlanifiee(db, id), prevues: await listerPrevues(db) }), [id]);
  const { donnees, agir } = useDonnees(lire);
  const [cible, setCible] = useState<string | null>(null);

  if (!donnees?.seance) return <Ecran>{null}</Ecran>;
  const { seance, prevues } = donnees;
  const aujourdhui = jourLocal(new Date());
  const jours = Array.from({ length: 10 }, (_, n) => ajouterJours(aujourdhui, n)).filter((j) => j !== seance.jour);
  const dejaLa = prevues.filter((p) => p.jour === cible && p.id !== id).map((p) => p.nom);

  const decaler = (pousser: boolean) =>
    agir(async (db) => {
      const decalage = await preparerDecalage(db, id, cible!, pousser);
      const appliquer = (choix: 'garder' | 'annuler') =>
        agir(async (base) => {
          await appliquerDecalage(base, decalage, choix);
          router.back();
        });
      if (decalage.debordent.length === 0) return appliquer('garder');
      const noms = decalage.debordent.map((d) => `${prevues.find((p) => p.id === d.id)?.nom} (${ecrireJour(d.jour)})`).join(', ');
      Alert.alert('Ça déborde sur la semaine prochaine', `${noms} : tu annules ou tu gardes ?`, [
        { text: 'Retour', style: 'cancel' },
        { text: 'Annuler ces séances', style: 'destructive', onPress: () => appliquer('annuler') },
        { text: 'Garder', onPress: () => appliquer('garder') },
      ]);
    });

  return (
    <Ecran>
      <Titre>{seance.nom}</Titre>
      <Texte>Prévue {ecrireJour(seance.jour)}. Tu la fais quand ?</Texte>
      <Choix
        options={jours.map((j) => ({ valeur: j, libelle: j === aujourdhui ? 'aujourd’hui' : ecrireJour(j) }))}
        choisis={cible ? [cible] : []}
        onChoix={setCible}
      />
      {cible && (
        <>
          {dejaLa.length > 0 && <Texte>Déjà prévu ce jour-là : {dejaLa.join(', ')}.</Texte>}
          <Titre>Et les séances suivantes ?</Titre>
          <Bouton titre="Bouger seulement celle-ci" onPress={() => decaler(false)} />
          {cible > seance.jour && (
            <Bouton titre="Pousser toutes les suivantes" variante="secondaire" onPress={() => decaler(true)} />
          )}
        </>
      )}
    </Ecran>
  );
}
