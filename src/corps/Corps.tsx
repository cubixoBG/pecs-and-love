import { router } from 'expo-router';
import { useState } from 'react';

import { Courbe } from '@/components/Courbe';
import { Texte } from '@/components/Ecran';
import { NavJour } from '@/components/NavJour';
import { Bouton, Carte, Champ, Choix, Ligne, Titre } from '@/components/ui';
import {
  enregistrerMensuration,
  enregistrerPesee,
  listerMensurations,
  listerPesees,
  supprimerMensuration,
  supprimerPesee,
} from '@/db/corps';
import type { Db } from '@/db/types';
import { moyenne7Jours, zones, type Zone } from '@/domaine/corps';
import { dateDe, ecrireJour, jourLocal } from '@/domaine/dates';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';

const lire = async (db: Db) => ({ pesees: await listerPesees(db), mensurations: await listerMensurations(db) });
const optionsZones = (Object.entries(zones) as [Zone, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));
const NB_DERNIERES = 5;

const enPoints = (mesures: { jour: string; valeur: number }[]) =>
  mesures.map(({ jour, valeur }) => ({ id: dateDe(jour).getTime(), jour, date: dateDe(jour).getTime(), valeur }));
const ecrireKg = (v: number) => `${ecrireNombre(Math.round(v * 10) / 10)} kg`;
const ecrireCm = (v: number) => `${ecrireNombre(v)} cm`;

export function Corps() {
  const { donnees, agir } = useDonnees(lire);
  const [jour, setJour] = useState(jourLocal(new Date()));
  const [courbe, setCourbe] = useState<'poids' | 'moyenne'>('poids');
  const [zone, setZone] = useState<Zone>('bras');
  if (!donnees) return null;
  const { pesees, mensurations } = donnees;
  const deLaZone = mensurations.filter((m) => m.zone === zone);

  return (
    <>
      <Bouton titre="Mes photos avant / après" icone="photo" onPress={() => router.push('/photos')} />
      <NavJour jour={jour} onJour={setJour} />
      <Carte>
        <Titre>Poids</Titre>
        <Saisie
          key={`poids-${jour}`}
          libelle="Poids (kg)"
          initial={pesees.find((p) => p.jour === jour)?.kg ?? null}
          min={20}
          max={400}
          enregistrer={(kg) => agir((db) => enregistrerPesee(db, jour, kg))}
        />
        {pesees.length > 1 && (
          <Choix
            options={[
              { valeur: 'poids', libelle: 'Chaque pesée' },
              { valeur: 'moyenne', libelle: 'Moyenne 7 jours' },
            ]}
            choisis={[courbe]}
            onChoix={setCourbe}
          />
        )}
        <Courbe
          titre={courbe === 'poids' ? 'Poids' : 'Moyenne sur 7 jours'}
          points={enPoints((courbe === 'poids' ? pesees : moyenne7Jours(pesees)).map((p) => ({ jour: p.jour, valeur: p.kg })))}
          ecrire={ecrireKg}
        />
        <Dernieres
          mesures={pesees.map((p) => ({ jour: p.jour, valeur: p.kg }))}
          ecrire={ecrireKg}
          supprimer={(j) => agir((db) => supprimerPesee(db, j))}
        />
      </Carte>
      <Carte>
        <Titre>Mensurations</Titre>
        <Choix options={optionsZones} choisis={[zone]} onChoix={setZone} />
        <Saisie
          key={`${zone}-${jour}`}
          libelle={`${zones[zone]} (cm)`}
          initial={deLaZone.find((m) => m.jour === jour)?.cm ?? null}
          min={5}
          max={300}
          enregistrer={(cm) => agir((db) => enregistrerMensuration(db, { jour, zone, cm }))}
        />
        <Courbe titre={zones[zone]} points={enPoints(deLaZone.map((m) => ({ jour: m.jour, valeur: m.cm })))} ecrire={ecrireCm} />
        <Dernieres
          mesures={deLaZone.map((m) => ({ jour: m.jour, valeur: m.cm }))}
          ecrire={ecrireCm}
          supprimer={(j) => agir((db) => supprimerMensuration(db, j, zone))}
        />
      </Carte>
    </>
  );
}

function Saisie({
  libelle,
  initial,
  min,
  max,
  enregistrer,
}: {
  libelle: string;
  initial: number | null;
  min: number;
  max: number;
  enregistrer: (v: number) => void;
}) {
  const [texte, setTexte] = useState(ecrireNombre(initial));
  const v = lireNombre(texte);
  return (
    <Ligne>
      <Champ libelle={libelle} keyboardType="decimal-pad" value={texte} onChangeText={setTexte} />
      <Bouton
        titre="Enregistrer"
        libelle={`Enregistrer ${libelle}`}
        desactive={v === null || v < min || v > max || v === initial}
        onPress={() => enregistrer(v!)}
      />
    </Ligne>
  );
}

function Dernieres({
  mesures,
  ecrire,
  supprimer,
}: {
  mesures: { jour: string; valeur: number }[];
  ecrire: (v: number) => string;
  supprimer: (jour: string) => void;
}) {
  return mesures
    .slice(-NB_DERNIERES)
    .reverse()
    .map(({ jour, valeur }) => (
      <Ligne key={jour}>
        <Texte>
          {ecrireJour(jour)} : {ecrire(valeur)}
        </Texte>
        <Bouton titre="Effacer" libelle={`Effacer la mesure du ${ecrireJour(jour)}`} variante="danger" onPress={() => supprimer(jour)} />
      </Ligne>
    ));
}
