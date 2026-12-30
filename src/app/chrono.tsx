import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Ecran, Texte } from '@/components/Ecran';
import { Bouton, Champ, Choix, Ligne } from '@/components/ui';
import { Anneau } from '@/dessins/Anneau';
import { etatChrono, type Champs } from '@/domaine/chrono';
import { ecrireDuree } from '@/domaine/nombres';
import { useMaintenant } from '@/hooks/useMaintenant';
import { useChronos } from '@/repos/ChronoProvider';
import { Minuteur } from '@/repos/Minuteur';
import { couleurs, polices } from '@/theme';

const modes = [
  { valeur: 'minuteur', libelle: 'Minuteur' },
  { valeur: 'libre', libelle: 'Chronomètre' },
  { valeur: 'tabata', libelle: 'Tabata' },
  { valeur: 'emom', libelle: 'EMOM' },
  { valeur: 'amrap', libelle: 'AMRAP' },
] as const;
type Mode = (typeof modes)[number]['valeur'];

const explications: Record<Mode, string> = {
  minuteur: 'Choisis une durée. À zéro, ton téléphone vibre et t’envoie une notification, même écran éteint.',
  libre: 'Pour le gainage, le cardio ou ce que tu veux.',
  tabata: 'Alterne effort et repos pendant plusieurs tours.',
  emom: 'Une série à faire au début de chaque minute.',
  amrap: 'Le plus de tours possible dans le temps donné.',
};
const phases = { travail: 'Effort', repos: 'Repos', fini: 'Terminé' } as const;

export default function EcranChronos() {
  useKeepAwake();
  const { chrono, regler, basculer, remettreAZero } = useChronos();
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(params.mode ?? (etatChrono(chrono, Date.now()).lance ? chrono.mode : 'minuteur'));
  const maintenant = useMaintenant(chrono.reprise !== null);
  const { etat, valide, fini, part, lance, affiche_ms } = etatChrono(chrono, maintenant);

  const champ = (cle: keyof Champs, libelle: string) => (
    <Champ
      libelle={libelle}
      keyboardType="decimal-pad"
      value={chrono.champs[cle]}
      onChangeText={(t) => regler({ champs: { ...chrono.champs, [cle]: t } })}
    />
  );
  const choixMode = (
    <>
      <Choix
        options={[...modes]}
        choisis={[mode]}
        onChoix={(m) => {
          setMode(m);
          // Voir le minuteur ne coupe pas le chrono en marche.
          if (m !== 'minuteur' && m !== chrono.mode) regler({ mode: m });
        }}
      />
      <Texte>{explications[mode]}</Texte>
    </>
  );
  if (mode === 'minuteur') {
    return (
      <Ecran>
        {choixMode}
        <Minuteur />
      </Ecran>
    );
  }

  return (
    <Ecran>
      {choixMode}
      {!lance && mode === 'tabata' && (
        <Ligne>
          {champ('travail', 'Effort (s)')}
          {champ('repos', 'Repos (s)')}
          {champ('tours', 'Tours')}
        </Ligne>
      )}
      {!lance && (mode === 'emom' || mode === 'amrap') && <Ligne>{champ('minutes', 'Minutes')}</Ligne>}
      <View style={{ alignItems: 'center', paddingVertical: 20 }}>
        <Anneau part={part} taille={290} epaisseur={16} couleur={etat?.phase === 'repos' ? couleurs.chaud : couleurs.accent} duree={300}>
          <Text accessibilityRole="timer" style={styles.temps}>
            {ecrireDuree(affiche_ms)}
          </Text>
          {etat && <Text style={styles.phase}>{phases[etat.phase]}</Text>}
          {etat && etat.tours > 1 && (
            <Text style={styles.tour}>
              Tour {etat.tour} sur {etat.tours}
            </Text>
          )}
        </Anneau>
      </View>
      <Ligne>
        {!fini && <Bouton titre={chrono.reprise !== null ? 'Pause' : lance ? 'Reprendre' : 'Démarrer'} desactive={!valide} onPress={basculer} />}
        {lance && <Bouton titre="Remettre à zéro" variante="secondaire" onPress={remettreAZero} />}
      </Ligne>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  temps: { color: couleurs.texte, fontSize: 66, lineHeight: 74, fontFamily: polices.gras, textAlign: 'center', fontVariant: ['tabular-nums'] },
  phase: { color: couleurs.texte, fontSize: 22, fontFamily: polices.titre, textAlign: 'center' },
  tour: { color: couleurs.texteSecondaire, fontSize: 16, fontFamily: polices.texte, textAlign: 'center' },
});
