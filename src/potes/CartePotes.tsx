import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Titre } from '@/components/ui';
import { aRepondu, lireClassement, lireProfil } from '@/db/potes';
import type { Db } from '@/db/types';
import type { NomAvatar } from '@/dessins/avatars';
import { Perso } from '@/dessins/Perso';
import { ecrireNombre } from '@/domaine/nombres';
import { classer, maPlaceForce } from '@/domaine/potes';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs } from '@/theme';

import { useSynchro } from './synchro';

async function lire(db: Db) {
  const classement = await lireClassement(db);
  const potes = classement?.potes ?? [];
  const place = maPlaceForce(potes);
  return { profil: await lireProfil(db), place, potes: classer(potes, place?.exo.valeur ?? 'developpe_couche') };
}

/** Carte de l'accueil. Ouvre aussi l'écran du profil tant qu'il n'est pas rempli. */
export function CartePotes() {
  const { db, donnees, agir } = useDonnees(lire);
  useSynchro(agir);
  useFocusEffect(
    useCallback(() => {
      let ici = true;
      (async () => {
        if (!(await aRepondu(db)) && ici) router.push('/profil-pote?obligatoire=1');
      })().catch(() => {});
      return () => {
        ici = false;
      };
    }, [db])
  );
  if (!donnees) return null;
  const { profil, place, potes } = donnees;

  if (!profil) {
    return (
      <Carte>
        <Entete persos={['colosse', 'amazone', 'requin']} />
        <Texte>Compare tes records avec ceux des potes.</Texte>
        <Bouton titre="Rejoindre les potes" variante="secondaire" onPress={() => router.push('/profil-pote')} />
      </Carte>
    );
  }
  return (
    <Carte>
      <Entete persos={potes.length > 0 ? potes.slice(0, 4).map((p) => p.perso) : [profil.perso]} />
      <Texte>
        {place
          ? `Tu as la ${place.rang === 1 ? '1re' : `${place.rang}e`} place ${place.exo.au} avec ${ecrireNombre(place.kg)}\u00a0kg.`
          : 'Note une série au développé couché, au squat ou au soulevé de terre pour entrer dans le classement.'}
      </Texte>
      <Bouton titre="Voir le classement" icone="trophee" variante="secondaire" onPress={() => router.push('/potes')} />
    </Carte>
  );
}

function Entete({ persos }: { persos: NomAvatar[] }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Titre>Coin potes</Titre>
      <View style={{ flexDirection: 'row' }}>
        {persos.map((perso, i) => (
          <View key={i} style={{ marginLeft: i > 0 ? -10 : 0, borderWidth: 2, borderColor: couleurs.carte, borderRadius: 14 }}>
            <Perso perso={perso} taille={40} />
          </View>
        ))}
      </View>
    </View>
  );
}
