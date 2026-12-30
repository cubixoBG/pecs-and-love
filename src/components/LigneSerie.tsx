import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import Animated, { ZoomIn } from 'react-native-reanimated';

import { Bouton, Champ, Choix, Ligne } from '@/components/ui';
import { typesSerie, type ExerciceRealise, type TypeSerie, type ValeursSerie } from '@/db/types';
import { Celebration } from '@/dessins/Celebration';
import { Icone } from '@/dessins/Icone';
import { champsParType, type ChampSerie } from '@/domaine/exercices';
import { ecrireNombre, lireNombre } from '@/domaine/nombres';
import { couleurs, polices } from '@/theme';

const optionsSerie = (Object.entries(typesSerie) as [TypeSerie, string][]).map(([valeur, libelle]) => ({ valeur, libelle }));

export function LigneSerie({
  exercice,
  position,
  poidsPropose,
  records,
  valider,
  annuler,
}: {
  exercice: ExerciceRealise;
  position: number;
  /** Charge suggérée et acceptée, à la place de celle de la dernière fois. */
  poidsPropose: number | null;
  records: string[];
  valider: (v: ValeursSerie) => void;
  annuler: (id: number) => void;
}) {
  const champs = champsParType[exercice.type];
  const faite = exercice.faites.find((s) => s.position === position);
  // Valeurs proposées : la même série la dernière fois, sinon la série précédente, sinon l'objectif.
  const modele = exercice.precedentes[position] ?? exercice.faites.findLast((s) => s.position < position) ?? exercice.precedentes.at(-1);

  const [saisies, setSaisies] = useState<Partial<Record<ChampSerie, string>>>({});
  const [typeChoisi, setTypeChoisi] = useState<TypeSerie>();
  const [rpe, setRpe] = useState(faite?.rpe ?? null);
  const [note, setNote] = useState(faite?.note ?? '');
  const [details, setDetails] = useState(false);

  const type = typeChoisi ?? faite?.type ?? exercice.precedentes[position]?.type ?? 'normale';
  const texte = (c: (typeof champs)[number]) => {
    if (saisies[c.cle] !== undefined) return saisies[c.cle]!;
    if (!faite && c.cle === 'poids' && poidsPropose !== null && type !== 'echauffement') return ecrireNombre(poidsPropose);
    const v = faite ? faite[c.cle] : modele ? modele[c.cle] : c.requis ? exercice.objectif : null;
    return ecrireNombre(v === null ? null : v / c.facteur);
  };
  const incomplet = champs.some((c) => {
    const v = lireNombre(texte(c));
    return c.requis ? !v : texte(c).trim() !== '' && v === null;
  });

  const enregistrer = () => {
    const v: ValeursSerie = { type, rpe, note: note.trim() || null, poids: null, reps: null, duree_s: null, distance_m: null };
    for (const c of champs) {
      const lu = lireNombre(texte(c));
      if (lu !== null) v[c.cle] = c.cle === 'reps' || c.cle === 'duree_s' ? Math.round(lu * c.facteur) : lu * c.facteur;
    }
    valider(v);
  };
  const rouvrir = () => {
    setSaisies(Object.fromEntries(champs.map((c) => [c.cle, texte(c)])));
    setTypeChoisi(type);
    annuler(faite!.id);
  };

  return (
    <Animated.View
      style={[
        styles.serie,
        { borderColor: faite ? couleurs.accent : couleurs.champ, transitionProperty: 'borderColor', transitionDuration: 300 },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {faite && (
          <Animated.View entering={ZoomIn.springify().damping(11)}>
            <Icone nom="coche" taille={20} couleur={couleurs.accent} />
          </Animated.View>
        )}
        <Text style={styles.numero}>
          Série {position + 1}
          {type !== 'normale' ? `, ${typesSerie[type].toLowerCase()}` : ''}
          {rpe !== null ? `, RPE ${rpe}` : ''}
        </Text>
      </View>
      <View style={styles.saisie}>
        {champs.map((c) => (
          <Champ
            key={c.cle}
            libelle={c.libelle}
            keyboardType="decimal-pad"
            editable={!faite}
            value={texte(c)}
            onChangeText={(t) => setSaisies((s) => ({ ...s, [c.cle]: t }))}
          />
        ))}
        {faite ? (
          <Bouton titre="Modifier" variante="secondaire" onPress={rouvrir} />
        ) : (
          <>
            <Bouton icone="points" libelle="Type, ressenti, note" variante="secondaire" onPress={() => setDetails(!details)} />
            <Bouton titre="Valider" desactive={incomplet} onPress={enregistrer} />
          </>
        )}
      </View>
      {records.map((r, i) => (
        <Animated.View key={r} entering={ZoomIn.springify().damping(11)} style={styles.record}>
          {i === 0 && <Celebration nombre={12} portee={110} />}
          <Icone nom="eclair" taille={28} couleur={couleurs.chaud} />
          <View style={{ flex: 1 }}>
            <Text style={styles.coup}>Coup de foudre !</Text>
            <Text style={styles.texteRecord}>{r}</Text>
          </View>
        </Animated.View>
      ))}
      {faite?.note && <Text style={styles.numero}>{faite.note}</Text>}
      {!faite && details && (
        <>
          <Choix options={optionsSerie} choisis={[type]} onChoix={setTypeChoisi} />
          <Text style={styles.numero}>Ressenti (RPE) : 10 = impossible d’en faire une de plus</Text>
          <Choix
            options={[6, 7, 8, 9, 10].map((n) => ({ valeur: n, libelle: String(n) }))}
            choisis={rpe === null ? [] : [rpe]}
            onChoix={(n) => setRpe(n === rpe ? null : n)}
          />
          <Ligne>
            <Champ libelle="Note" value={note} onChangeText={setNote} placeholder="Ex. banc cran 3" />
          </Ligne>
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  serie: { gap: 8, paddingLeft: 12, borderLeftWidth: 4 },
  numero: { color: couleurs.texteSecondaire, fontSize: 15, fontFamily: polices.texte },
  record: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: '#33271B' },
  coup: { color: couleurs.chaud, fontSize: 18, fontFamily: polices.titre },
  texteRecord: { color: couleurs.texte, fontSize: 15, fontFamily: polices.gras },
  saisie: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
});
