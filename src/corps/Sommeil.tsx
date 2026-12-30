import { useState } from 'react';

import { Courbe } from '@/components/Courbe';
import { Texte } from '@/components/Ecran';
import { NavJour } from '@/components/NavJour';
import { Bouton, Carte, Champ, Choix, Ligne, Titre } from '@/components/ui';
import { enregistrerNuit, listerNuits, supprimerNuit, type Nuit } from '@/db/corps';
import { dureeNuit, ecrireHeures, qualites } from '@/domaine/corps';
import { dateDe, jourLocal } from '@/domaine/dates';
import { lireHeure } from '@/domaine/rappels';
import { useDonnees } from '@/hooks/useDonnees';

const optionsQualite = qualites.map((libelle, i) => ({ valeur: i + 1, libelle }));

export function Sommeil() {
  const { donnees: nuits, agir } = useDonnees(listerNuits);
  const [jour, setJour] = useState(jourLocal(new Date()));
  if (!nuits) return null;
  const nuit = nuits.find((n) => n.jour === jour);

  return (
    <>
      <NavJour jour={jour} onJour={setJour} />
      <Carte>
        <Titre>Nuit avant ce réveil</Titre>
        {/* La dernière nuit sert de point de départ : les horaires se ressemblent. */}
        <Formulaire
          key={`${jour}-${nuit ? 'faite' : 'vide'}`}
          initiale={nuit ?? { ...(nuits.at(-1) ?? { coucher: '23:00', lever: '07:00' }), qualite: null }}
          enregistrer={(n) => agir((db) => enregistrerNuit(db, { ...n, jour }))}
        />
        {nuit && <Bouton titre="Effacer cette nuit" variante="danger" onPress={() => agir((db) => supprimerNuit(db, jour))} />}
      </Carte>
      {nuits.length > 0 && (
        <Carte>
          <Courbe
            titre="Durée de sommeil"
            points={nuits.map((n) => ({
              id: dateDe(n.jour).getTime(),
              jour: n.jour,
              date: dateDe(n.jour).getTime(),
              valeur: dureeNuit(n.coucher, n.lever) / 60,
            }))}
            ecrire={(h) => ecrireHeures(h * 60)}
          />
        </Carte>
      )}
    </>
  );
}

type Saisie = Pick<Nuit, 'coucher' | 'lever' | 'qualite'>;

function Formulaire({ initiale, enregistrer }: { initiale: Saisie; enregistrer: (n: Saisie) => void }) {
  const [texteCoucher, setCoucher] = useState(initiale.coucher);
  const [texteLever, setLever] = useState(initiale.lever);
  const [qualite, setQualite] = useState(initiale.qualite);
  const coucher = lireHeure(texteCoucher);
  const lever = lireHeure(texteLever);
  const duree = coucher && lever ? dureeNuit(coucher, lever) : 0;
  return (
    <>
      <Ligne>
        <Champ libelle="Coucher" value={texteCoucher} placeholder="23:00" selectTextOnFocus onChangeText={setCoucher} />
        <Champ libelle="Lever" value={texteLever} placeholder="07:00" selectTextOnFocus onChangeText={setLever} />
      </Ligne>
      <Texte>{duree > 0 ? `Durée : ${ecrireHeures(duree)}` : 'Écris l’heure comme 23:30 ou 7h.'}</Texte>
      <Choix options={optionsQualite} choisis={qualite === null ? [] : [qualite]} onChoix={(q) => setQualite(q === qualite ? null : q)} />
      <Bouton
        titre="Enregistrer ma nuit"
        desactive={duree === 0}
        onPress={() => enregistrer({ coucher: coucher!, lever: lever!, qualite })}
      />
    </>
  );
}
