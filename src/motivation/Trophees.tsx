import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte, Choix, Titre } from '@/components/ui';
import { ecrireObjectifSeances, lireSerie, lireStats } from '@/db/motivation';
import type { Db } from '@/db/types';
import { Medaille } from '@/dessins/Medaille';
import { badges } from '@/domaine/motivation';
import { compter } from '@/domaine/nombres';
import { useDonnees } from '@/hooks/useDonnees';
import { couleurs, polices } from '@/theme';

import { CoeurSemaine } from './CoeurSemaine';

const lire = async (db: Db) => ({ serie: await lireSerie(db), stats: await lireStats(db) });
const optionsObjectif = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ valeur: n, libelle: String(n) }));

export function Trophees() {
  const { donnees, agir } = useDonnees(lire);
  if (!donnees) return null;
  const { serie, stats } = donnees;
  const obtenus = badges.filter((b) => stats[b.stat] >= b.seuil).length;

  return (
    <>
      <Carte>
        <CoeurSemaine serie={serie} />
        {serie.meilleure > 0 && <Texte>Ton meilleur : {compter(serie.meilleure, 'semaine')} d’affilée.</Texte>}
        <Texte>Séances visées par semaine :</Texte>
        <Choix options={optionsObjectif} choisis={[serie.objectif]} onChoix={(n) => agir((db) => ecrireObjectifSeances(db, n))} />
        <Bouton titre="Bilan de la semaine" icone="courbe" onPress={() => router.push('/bilan')} />
      </Carte>
      <Titre>
        Badges : {obtenus} sur {badges.length}
      </Titre>
      <View style={styles.grille}>
        {badges.map((b) => {
          const valeur = stats[b.stat];
          const obtenu = valeur >= b.seuil;
          return (
            <View
              key={b.cle}
              accessible
              accessibilityLabel={`${b.nom}, ${b.description}, ${obtenu ? 'obtenu' : `${valeur} sur ${b.seuil}`}`}
              style={styles.badge}>
              <Medaille nom={b.icone} part={valeur / b.seuil} taille={104} />
              <Text style={[styles.nom, obtenu && { color: couleurs.chaud }]}>{b.nom}</Text>
              <Text style={styles.detail}>{b.description}</Text>
              {!obtenu && (
                <Text style={styles.compte}>
                  {valeur} / {b.seuil}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  grille: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 24 },
  badge: { width: '50%', alignItems: 'center', paddingHorizontal: 8, gap: 2 },
  nom: { color: couleurs.texte, fontSize: 16, fontFamily: polices.gras, textAlign: 'center' },
  detail: { color: couleurs.texteSecondaire, fontSize: 14, lineHeight: 19, fontFamily: polices.texte, textAlign: 'center' },
  compte: { color: couleurs.accent, fontSize: 14, fontFamily: polices.gras },
});
