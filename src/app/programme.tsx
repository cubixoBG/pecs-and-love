import { router } from 'expo-router';
import { useState } from 'react';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Champ, Choix, Titre } from '@/components/ui';
import { autresProgrammes, reactiverProgramme } from '@/db/partage';
import { creerProgramme, modifierProgramme, programmeActif } from '@/db/programme';
import type { Db, Mode, Programme } from '@/db/types';
import { joursSemaine } from '@/domaine/dates';
import { useDonnees } from '@/hooks/useDonnees';

const optionsJours = joursSemaine.map((j, i) => ({ valeur: i + 1, libelle: j.slice(0, 3) }));

const lire = async (db: Db) => ({ actif: await programmeActif(db), autres: await autresProgrammes(db) });

export default function EcranProgramme() {
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return <Ecran>{null}</Ecran>;
  const { actif, autres } = donnees;
  return (
    <Formulaire
      initial={actif}
      autres={autres}
      reprendre={(id) =>
        agir(async (db) => {
          await reactiverProgramme(db, id);
          router.back();
        })
      }
      enregistrer={(p) =>
        agir(async (db) => {
          if (actif) await modifierProgramme(db, { ...p, id: actif.id });
          else await creerProgramme(db, p.nom, p.mode, p.jours);
          router.back();
        })
      }
    />
  );
}

function Formulaire({
  initial,
  autres,
  reprendre,
  enregistrer,
}: {
  initial: Programme | null;
  autres: { id: number; nom: string }[];
  reprendre: (id: number) => void;
  enregistrer: (p: Omit<Programme, 'id'>) => void;
}) {
  const [nom, setNom] = useState(initial?.nom ?? '');
  const [mode, setMode] = useState<Mode>(initial?.mode ?? 'fixe');
  const [jours, setJours] = useState(initial?.jours ?? []);
  const incomplet = !nom.trim() || (mode === 'rotation' && jours.length === 0);

  return (
    <Ecran>
      <Champ libelle="Nom du programme" value={nom} onChangeText={setNom} placeholder="Ex. Prise de masse" />
      <Titre>Organisation</Titre>
      <Choix
        options={[
          { valeur: 'fixe', libelle: 'Jours fixes' },
          { valeur: 'rotation', libelle: 'Rotation' },
        ]}
        choisis={[mode]}
        onChoix={setMode}
      />
      <Texte>
        {mode === 'fixe'
          ? 'Chaque séance a son jour de la semaine.'
          : 'Les séances s’enchaînent dans l’ordre sur tes jours d’entraînement.'}
      </Texte>
      {mode === 'rotation' && (
        <>
          <Titre>Mes jours d’entraînement</Titre>
          <Choix
            options={optionsJours}
            choisis={jours}
            onChoix={(j) => setJours((a) => (a.includes(j) ? a.filter((x) => x !== j) : [...a, j].sort()))}
          />
        </>
      )}
      <Bouton titre="Enregistrer" desactive={incomplet} onPress={() => enregistrer({ nom: nom.trim(), mode, jours })} />
      {autres.length > 0 && (
        <>
          <Titre>Mes autres programmes</Titre>
          <Texte>Reprendre un programme met l’actuel de côté, sans l’effacer.</Texte>
          {autres.map((a) => (
            <Bouton key={a.id} titre={`Reprendre « ${a.nom} »`} variante="secondaire" onPress={() => reprendre(a.id)} />
          ))}
        </>
      )}
    </Ecran>
  );
}
