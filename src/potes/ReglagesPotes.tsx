import { router } from 'expo-router';
import { Alert } from 'react-native';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Titre } from '@/components/ui';
import { lireProfil, quitter } from '@/db/potes';
import { useDonnees } from '@/hooks/useDonnees';

/** Section « Coin potes » des paramètres. */
export function ReglagesPotes() {
  const { donnees: profil, agir } = useDonnees(lireProfil);
  if (profil === undefined) return null;

  const retirer = () =>
    Alert.alert('Te retirer du classement ?', 'Ton nom, ton perso et tes scores seront effacés du serveur. Tes séances restent sur ton téléphone.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Me retirer',
        style: 'destructive',
        onPress: () =>
          agir(async (db) => {
            if (await quitter(db)) Alert.alert('C’est fait', 'Tes données sont effacées du serveur.');
            else Alert.alert('Pas de connexion', 'Rien n’a été effacé, tu es toujours dans le classement. Réessaie avec du réseau.');
          }),
      },
    ]);

  return (
    <Carte>
      <Titre>Coin potes</Titre>
      {profil ? (
        <>
          <Texte>Dans le classement, tu es {profil.nom}.</Texte>
          <Bouton titre="Changer mon nom ou mon perso" variante="secondaire" onPress={() => router.push('/profil-pote')} />
          <Bouton titre="Me retirer du classement" variante="danger" onPress={retirer} />
        </>
      ) : (
        <>
          <Texte>Tu n’es pas dans le classement. Rien n’est envoyé.</Texte>
          <Bouton titre="Rejoindre les potes" variante="secondaire" onPress={() => router.push('/profil-pote')} />
        </>
      )}
    </Carte>
  );
}
