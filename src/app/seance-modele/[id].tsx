import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Carte, Champ, Choix, Ligne, Titre } from '@/components/ui';
import {
  echangerPositions,
  lireSeance,
  listerExercices,
  listerExercicesModele,
  modifierExerciceModele,
  modifierSeance,
  programmeActif,
  supprimerExerciceModele,
  supprimerSeance,
} from '@/db/programme';
import type { Db, ExerciceModele } from '@/db/types';
import { joursSemaine } from '@/domaine/dates';
import { uniteObjectif, type Exercice } from '@/domaine/exercices';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';

const optionsJours = joursSemaine.map((j, i) => ({ valeur: i + 1, libelle: j.slice(0, 3) }));

export default function EcranSeanceModele() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const lire = useCallback(
    async (db: Db) => ({
      seance: await lireSeance(db, id),
      programme: await programmeActif(db),
      exercices: await listerExercicesModele(db, id),
      catalogue: new Map((await listerExercices(db)).map((e) => [e.id, e])),
    }),
    [id]
  );
  const { donnees, agir } = useDonnees(lire);
  if (!donnees?.seance) return <Ecran>{null}</Ecran>;
  const { seance, programme, exercices, catalogue } = donnees;

  const supprimer = () =>
    Alert.alert('Supprimer cette séance ?', 'Ton historique est conservé.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => agir(async (db) => { await supprimerSeance(db, id); router.back(); }) },
    ]);

  return (
    <Ecran>
      <Champ
        libelle="Nom de la séance"
        defaultValue={seance.nom}
        onChangeText={(texte) => {
          const nom = texte.trim();
          if (nom) agir((db) => modifierSeance(db, id, nom, seance.jour));
        }}
      />
      {programme?.mode === 'fixe' && (
        <Choix
          options={optionsJours}
          choisis={seance.jour ? [seance.jour] : []}
          onChoix={(jour) => agir((db) => modifierSeance(db, id, seance.nom, jour))}
        />
      )}
      {exercices.length === 0 && <Texte>Ajoute les exercices de cette séance.</Texte>}
      {exercices.map((e, i) => {
        const exercice = catalogue.get(e.exercice_id);
        if (!exercice) return null;
        return (
          <LigneExercice
            key={e.id}
            ligne={e}
            exercice={exercice}
            dernier={i === exercices.length - 1}
            modifier={(m) => agir((db) => modifierExerciceModele(db, { ...e, ...m }))}
            monter={i > 0 ? () => agir((db) => echangerPositions(db, 'exercice_modele', e, exercices[i - 1])) : undefined}
            retirer={() => agir((db) => supprimerExerciceModele(db, e.id))}
          />
        );
      })}
      <Bouton titre="Ajouter un exercice" icone="plus" onPress={() => router.push(`/choisir-exercice?seance=${id}`)} />
      <Bouton titre="Supprimer la séance" variante="danger" onPress={supprimer} />
    </Ecran>
  );
}

function LigneExercice({
  ligne,
  exercice,
  dernier,
  modifier,
  monter,
  retirer,
}: {
  ligne: ExerciceModele;
  exercice: Exercice;
  dernier: boolean;
  modifier: (m: Partial<ExerciceModele>) => void;
  monter?: () => void;
  retirer: () => void;
}) {
  const unite = uniteObjectif(exercice.type);
  return (
    <Carte>
      <Titre>{exercice.nom}</Titre>
      <Ligne>
        <ChampEntier libelle="Séries" valeur={ligne.series} min={1} max={20} onValeur={(series) => modifier({ series })} />
        <ChampEntier
          libelle={`Objectif (${unite.libelle})`}
          valeur={ligne.objectif}
          facteur={unite.facteur}
          min={1}
          max={36000}
          onValeur={(objectif) => modifier({ objectif })}
        />
      </Ligne>
      <ChampsRepos valeur={ligne.repos_s} onValeur={(repos_s) => modifier({ repos_s })} />
      {!dernier && (
        <Choix
          options={[{ valeur: 1, libelle: 'Superset avec le suivant' }]}
          choisis={[ligne.enchaine_suivant]}
          onChoix={() => modifier({ enchaine_suivant: ligne.enchaine_suivant ? 0 : 1 })}
        />
      )}
      <Ligne>
        <Bouton titre="Fiche" variante="secondaire" onPress={() => router.push(`/exercice/${exercice.id}`)} />
        {monter && <Bouton icone="haut" libelle={`Monter ${exercice.nom}`} variante="secondaire" onPress={monter} />}
        <Bouton titre="Retirer" variante="danger" onPress={retirer} />
      </Ligne>
    </Carte>
  );
}

function ChampsRepos({ valeur, onValeur }: { valeur: number; onValeur: (secondes: number) => void }) {
  const [min, setMin] = useState(String(Math.floor(valeur / 60)));
  const [s, setS] = useState(String(valeur % 60));
  // Un champ vidé compte pour zéro : « 2 min » et rien en secondes donne 2:00.
  const lire = (m: string, sec: string) => {
    const total = Math.round((lireNombre(m) ?? 0) * 60 + (lireNombre(sec) ?? 0));
    return total <= 3600 ? total : null;
  };
  const enregistrer = (m: string, sec: string) => {
    const total = lire(m, sec);
    if (total !== null) onValeur(total);
  };
  // « 90 s » devient « 1 min 30 s » en quittant le champ.
  const normaliser = () => {
    const total = lire(min, s) ?? valeur;
    setMin(String(Math.floor(total / 60)));
    setS(String(total % 60));
  };
  return (
    <Ligne>
      <Champ
        libelle="Repos (min)"
        keyboardType="decimal-pad"
        value={min}
        onChangeText={(t) => { setMin(t); enregistrer(t, s); }}
        onBlur={normaliser}
      />
      <Champ
        libelle="Repos (s)"
        keyboardType="decimal-pad"
        value={s}
        onChangeText={(t) => { setS(t); enregistrer(min, t); }}
        onBlur={normaliser}
      />
    </Ligne>
  );
}

function ChampEntier({
  libelle,
  valeur,
  facteur = 1,
  min,
  max,
  onValeur,
}: {
  libelle: string;
  valeur: number;
  facteur?: number;
  min: number;
  max: number;
  onValeur: (v: number) => void;
}) {
  const [texte, setTexte] = useState(ecrireNombre(valeur / facteur));
  // Enregistré à chaque frappe valide : quitter l'écran en pleine saisie ne perd rien.
  const lire = (t: string) => {
    const lu = lireNombre(t);
    const nouvelle = lu === null ? null : Math.round(lu * facteur);
    return nouvelle !== null && nouvelle >= min && nouvelle <= max ? nouvelle : null;
  };
  const changer = (t: string) => {
    setTexte(t);
    const nouvelle = lire(t);
    if (nouvelle !== null) onValeur(nouvelle);
  };
  return (
    <Champ
      libelle={libelle}
      keyboardType="decimal-pad"
      value={texte}
      onChangeText={changer}
      onBlur={() => setTexte(ecrireNombre((lire(texte) ?? valeur) / facteur))}
    />
  );
}
