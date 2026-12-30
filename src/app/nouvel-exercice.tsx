import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Silhouette } from '@/components/Silhouette';
import { Bouton, Champ, Choix, Titre } from '@/components/ui';
import { ajouterExercice, creerExercice, programmeActif } from '@/db/programme';
import { muscles, typesExercice, type Muscle, type TypeExercice } from '@/domaine/exercices';
import { useDonnees } from '@/hooks/useDonnees';

const optionsTypes = (Object.entries(typesExercice) as [TypeExercice, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));
const optionsMuscles = (Object.entries(muscles) as [Muscle, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));

export default function NouvelExercice() {
  const seance = Number(useLocalSearchParams<{ seance: string }>().seance);
  const { agir } = useDonnees(programmeActif);
  const [nom, setNom] = useState('');
  const [type, setType] = useState<TypeExercice>('charge');
  const [materiel, setMateriel] = useState('');
  const [consigne, setConsigne] = useState('');
  const [principaux, setPrincipaux] = useState<Muscle[]>([]);
  const [secondaires, setSecondaires] = useState<Muscle[]>([]);

  // Un appui : principal. Deuxième : secondaire. Troisième : retiré.
  const changerMuscle = (m: Muscle) => {
    if (principaux.includes(m)) {
      setPrincipaux(principaux.filter((x) => x !== m));
      setSecondaires([...secondaires, m]);
    } else if (secondaires.includes(m)) setSecondaires(secondaires.filter((x) => x !== m));
    else setPrincipaux([...principaux, m]);
  };

  const enregistrer = () =>
    agir(async (db) => {
      const id = await creerExercice(db, {
        nom: nom.trim(), type, materiel: materiel.trim() || 'Aucun', principaux, secondaires, consigne: consigne.trim(),
      });
      await ajouterExercice(db, seance, { id, type });
      router.dismiss(2);
    });

  return (
    <Ecran>
      <Champ libelle="Nom" value={nom} onChangeText={setNom} />
      <Choix options={optionsTypes} choisis={[type]} onChoix={setType} />
      <Champ libelle="Matériel (facultatif)" value={materiel} onChangeText={setMateriel} />
      <Champ libelle="Consigne (facultatif)" value={consigne} onChangeText={setConsigne} multiline />
      <Titre>Muscles travaillés</Titre>
      <Texte>Un appui pour un muscle principal, deux pour un muscle secondaire.</Texte>
      <Silhouette exercice={{ principaux, secondaires }} hauteur={220} />
      <Choix
        options={optionsMuscles.map((o) => (secondaires.includes(o.valeur) ? { ...o, libelle: `${o.libelle} (secondaire)` } : o))}
        choisis={[...principaux, ...secondaires]}
        onChoix={changerMuscle}
      />
      <Bouton titre="Créer et ajouter à la séance" desactive={!nom.trim()} onPress={enregistrer} />
    </Ecran>
  );
}
