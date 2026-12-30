import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Choix, Titre } from '@/components/ui';
import { lireClassement, lireProfil } from '@/db/potes';
import type { Db } from '@/db/types';
import { Perso } from '@/dessins/Perso';
import { ecrireJour, jourLocal } from '@/domaine/dates';
import { compter, ecrireNombre } from '@/domaine/nombres';
import { classer, ecrireVu, EXOS_FORCE, type ExoForce, type Pote } from '@/domaine/potes';
import { alerteErreur, useDonnees } from '@/hooks/useDonnees';
import { Podium } from '@/potes/Podium';
import { actualiser, useSynchro } from '@/potes/synchro';
import { couleurs, polices } from '@/theme';

type Onglet = 'force' | 'seances' | 'serie';

const onglets: { valeur: Onglet; libelle: string; rappel: string }[] = [
  { valeur: 'force', libelle: 'Force', rappel: 'Charge la plus lourde soulevée, au moins une fois. Record de toujours, hors échauffement.' },
  { valeur: 'seances', libelle: 'Séances', rappel: 'Séances de la semaine. Remise à zéro chaque lundi.' },
  { valeur: 'serie', libelle: 'D’affilée', rappel: 'Semaines réussies d’affilée. Une semaine ratée et on repart de zéro.' },
];

const lire = async (db: Db) => ({ profil: await lireProfil(db), classement: await lireClassement(db) });

function ecrireMaj(maj: number) {
  const date = new Date(maj);
  const jour = jourLocal(date);
  const heure = `${date.getHours()}\u00a0h\u00a0${String(date.getMinutes()).padStart(2, '0')}`;
  return `${jour === jourLocal(new Date()) ? 'aujourd’hui' : ecrireJour(jour)} à ${heure}`;
}

export default function EcranPotes() {
  const { bottom } = useSafeAreaInsets();
  const { db, donnees, agir } = useDonnees(lire);
  const etat = useSynchro(agir);
  const [onglet, setOnglet] = useState<Onglet>('force');
  const [exo, setExo] = useState<ExoForce>('developpe_couche');
  const [tire, setTire] = useState(false);
  useEffect(() => {
    actualiser(db).catch(alerteErreur);
  }, [db]);

  if (!donnees) return null;
  const { profil, classement } = donnees;
  const rafraichir = () => {
    setTire(true);
    actualiser(db)
      .catch(alerteErreur)
      .finally(() => setTire(false));
  };
  const { rappel } = onglets.find((o) => o.valeur === onglet)!;
  const critere = onglet === 'force' ? exo : onglet;
  const sansRecord = (p: Pote) => onglet === 'force' && !p[critere];
  const ecrire = (p: Pote) => {
    if (onglet === 'force') return sansRecord(p) ? 'pas encore' : `${ecrireNombre(p[exo])}\u00a0kg`;
    return onglet === 'seances' ? compter(p.seances, 'séance') : compter(p.serie, 'semaine');
  };
  const classes = profil && classement ? classer(classement.potes, critere) : [];
  const podium = classes.filter((p) => (p[critere] ?? 0) > 0).slice(0, 3);
  const echec = etat !== undefined && etat !== 'ok';
  const panne = etat === 'hors-ligne' ? 'Tu es hors ligne.' : 'Le classement ne répond pas pour le moment.';

  return (
    <FlatList
      data={classes}
      keyExtractor={(p) => p.id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: bottom + 24 }}
      refreshControl={
        <RefreshControl
          refreshing={tire}
          onRefresh={rafraichir}
          colors={[couleurs.accent]}
          tintColor={couleurs.accent}
          progressBackgroundColor={couleurs.carte}
        />
      }
      ListHeaderComponent={
        !profil ? (
          <Carte>
            <Titre>Tu n’es pas dans le classement</Titre>
            <Texte>Choisis un nom et un perso pour voir les potes.</Texte>
            <Bouton titre="Rejoindre les potes" onPress={() => router.push('/profil-pote')} />
          </Carte>
        ) : !classement ? (
          <Carte>
            <Titre>{echec ? 'Pas encore de classement' : 'Je cherche les potes…'}</Titre>
            {echec && (
              <>
                <Texte>{panne} Il faut du réseau la première fois, ensuite le classement reste sur ton téléphone.</Texte>
                <Bouton titre="Réessayer" onPress={rafraichir} desactive={tire} />
              </>
            )}
          </Carte>
        ) : (
          <View style={{ gap: 14, paddingBottom: 6 }}>
            {echec && (
              <Texte>
                {panne} Classement reçu {ecrireMaj(classement.maj)}.
              </Texte>
            )}
            <Choix options={onglets} choisis={[onglet]} onChoix={setOnglet} />
            {onglet === 'force' && <Choix options={[...EXOS_FORCE]} choisis={[exo]} onChoix={setExo} />}
            <Text style={styles.detail}>{rappel}</Text>
            {podium.length > 0 ? (
              <Podium key={critere} potes={podium} ecrire={ecrire} />
            ) : (
              <Carte>
                <Titre>Le podium est vide</Titre>
                <Texte>La première place est à prendre.</Texte>
              </Carte>
            )}
          </View>
        )
      }
      renderItem={({ item: p }) => (
        <View accessible style={[styles.ligne, p.moi && styles.moi]}>
          <Text style={styles.rang}>{sansRecord(p) ? '–' : p.rang}</Text>
          <Perso perso={p.perso} taille={48} />
          <View style={{ flex: 1 }}>
            <Text style={styles.nom}>{p.nom}</Text>
            <Text style={[styles.detail, p.moi && { color: couleurs.accent }]}>{p.moi ? 'toi' : ecrireVu(p.vu_le, Date.now())}</Text>
          </View>
          <Text style={[styles.valeur, sansRecord(p) && { color: couleurs.texteSecondaire }]}>{ecrire(p)}</Text>
        </View>
      )}
      ListFooterComponent={
        classes.length === 1 ? <Texte>Il n’y a que toi pour l’instant. Chaque pote qui rejoint apparaîtra ici.</Texte> : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18,
    borderWidth: 1, borderColor: couleurs.bord, backgroundColor: couleurs.carte,
  },
  moi: { borderColor: couleurs.accent, backgroundColor: couleurs.champ },
  rang: { minWidth: 24, color: couleurs.texteSecondaire, fontSize: 18, fontFamily: polices.titre, textAlign: 'center' },
  nom: { color: couleurs.texte, fontSize: 16, lineHeight: 21, fontFamily: polices.gras },
  valeur: { color: couleurs.texte, fontSize: 15, fontFamily: polices.gras },
  detail: { color: couleurs.texteSecondaire, fontSize: 14, lineHeight: 20, fontFamily: polices.texte },
});
