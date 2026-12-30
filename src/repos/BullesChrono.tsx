import { router, usePathname } from 'expo-router';
import { useMemo, useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouton } from '@/components/ui';
import { Anneau } from '@/dessins/Anneau';
import { Icone } from '@/dessins/Icone';
import { etatChrono } from '@/domaine/chrono';
import { etatMinuteur } from '@/domaine/minuteur';
import { ecrireDuree } from '@/domaine/nombres';
import { useMaintenant } from '@/hooks/useMaintenant';
import { useChronos } from '@/repos/ChronoProvider';
import { useRepos } from '@/repos/ReposProvider';
import { couleurs, polices } from '@/theme';

const MARGE = 12;
const noms = { libre: 'Chronomètre', tabata: 'Tabata', emom: 'EMOM', amrap: 'AMRAP' } as const;
const phases = { travail: 'effort', repos: 'repos', fini: 'terminé' } as const;

/** Chronos en marche, par-dessus tous les écrans. Se déplacent au doigt. */
export function BullesChrono() {
  const { minuteur, chrono, lancerMinuteur, arreterMinuteur, basculer, remettreAZero } = useChronos();
  const { fin, arreter } = useRepos();
  const chemin = usePathname();
  const { bottom, top } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const maintenant = useMaintenant(minuteur.fin !== null || chrono.reprise !== null || fin !== null);

  // Au-dessus de la barre d'onglets, ou des boutons fixés en bas de ces deux écrans.
  const enSeance = chemin.startsWith('/seance/');
  const bas = bottom + (enSeance || chemin === '/repas' ? 146 : 74);

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const depart = useRef({ x: 0, y: 0 });
  const taille = useRef({ l: 0, h: 0 });
  const gestes = useMemo(
    () =>
      PanResponder.create({
        // Attrapée par le bord, hors des boutons.
        onStartShouldSetPanResponder: () => true,
        // Sur un bouton, un simple appui reste un appui.
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 8,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          depart.current = { x: x.value, y: y.value };
        },
        onPanResponderMove: (_, g) => {
          const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
          x.value = entre(depart.current.x + g.dx, -(width - taille.current.l - 2 * MARGE), 0);
          y.value = entre(depart.current.y + g.dy, -(height - taille.current.h - bas - top - MARGE), 0);
        },
      }),
    [x, y, width, height, bas, top]
  );
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));

  const surChronos = chemin === '/chrono';
  const m = etatMinuteur(minuteur, maintenant);
  const c = etatChrono(chrono, maintenant);
  const bulles = [
    // En séance, la barre du bas montre déjà le repos.
    fin !== null && fin > maintenant && !enSeance && (
      <Bulle key="repos" nom="Repos" temps_ms={fin - maintenant + 999} chaud={fin - maintenant < 10_000} fermer={arreter} />
    ),
    !surChronos && m.phase !== 'pret' && (
      <Bulle
        key="minuteur"
        nom={m.phase === 'fini' ? 'C’est fini !' : m.phase === 'pause' ? 'Minuteur, en pause' : 'Minuteur'}
        temps_ms={m.phase === 'encours' ? m.restant_ms + 999 : m.restant_ms}
        part={m.restant_ms / (minuteur.total_s * 1000)}
        chaud={m.phase === 'fini' || (m.phase === 'encours' && m.restant_ms < 10_000)}
        ouvrir={() => router.push('/chrono?mode=minuteur')}
        pause={m.phase === 'encours' ? () => arreterMinuteur(Math.max(1, minuteur.fin! - Date.now())) : undefined}
        reprendre={m.phase === 'pause' ? () => lancerMinuteur(minuteur.total_s, m.restant_ms) : undefined}
        fermer={m.phase === 'encours' ? undefined : () => arreterMinuteur(null)}
      />
    ),
    !surChronos && c.lance && (
      <Bulle
        key="chrono"
        nom={[noms[chrono.mode], c.fini || chrono.reprise !== null ? c.etat && phases[c.etat.phase] : 'en pause'].filter(Boolean).join(', ')}
        temps_ms={c.affiche_ms}
        part={c.part}
        chaud={c.etat?.phase === 'repos' || c.fini}
        ouvrir={() => router.push(`/chrono?mode=${chrono.mode}`)}
        pause={chrono.reprise !== null && !c.fini ? basculer : undefined}
        reprendre={chrono.reprise === null && !c.fini ? basculer : undefined}
        fermer={chrono.reprise !== null && !c.fini ? undefined : remettreAZero}
      />
    ),
  ].filter(Boolean);
  if (bulles.length === 0) return null;

  return (
    <Animated.View
      {...gestes.panHandlers}
      onLayout={(e) => {
        taille.current = { l: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
      }}
      style={[styles.pile, { bottom: bas }, style]}>
      {bulles}
    </Animated.View>
  );
}

function Bulle({
  nom,
  temps_ms,
  part,
  chaud,
  ouvrir,
  pause,
  reprendre,
  fermer,
}: {
  nom: string;
  temps_ms: number;
  part?: number;
  chaud: boolean;
  ouvrir?: () => void;
  pause?: () => void;
  reprendre?: () => void;
  fermer?: () => void;
}) {
  const couleur = chaud ? couleurs.chaud : couleurs.accent;
  return (
    <Animated.View entering={FadeInDown.duration(240)} exiting={FadeOutDown.duration(160)} style={styles.bulle}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Ouvrir : ${nom}`} disabled={!ouvrir} onPress={ouvrir} style={styles.infos}>
        {part === undefined ? (
          <Icone nom="chrono" taille={26} couleur={couleur} />
        ) : (
          <Anneau part={part} taille={42} epaisseur={5} couleur={couleur} duree={300}>
            <Icone nom="chrono" taille={18} couleur={couleur} />
          </Anneau>
        )}
        <View>
          <Text accessibilityRole="timer" maxFontSizeMultiplier={1.3} style={[styles.temps, { color: couleur }]}>
            {ecrireDuree(temps_ms)}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.nom}>
            {nom}
          </Text>
        </View>
      </Pressable>
      {pause && <Bouton icone="pause" libelle={`Pause : ${nom}`} variante="secondaire" compact onPress={pause} />}
      {reprendre && <Bouton icone="lecture" libelle={`Reprendre : ${nom}`} variante="secondaire" compact onPress={reprendre} />}
      {fermer && <Bouton icone="croix" libelle={`Fermer : ${nom}`} variante="secondaire" compact onPress={fermer} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pile: { position: 'absolute', right: MARGE, gap: 8, alignItems: 'flex-end', userSelect: 'none' },
  bulle: {
    flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, paddingLeft: 12, borderRadius: 24,
    backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.accentAttenue, elevation: 8,
  },
  infos: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingRight: 6 },
  temps: { fontSize: 22, lineHeight: 26, fontFamily: polices.gras, fontVariant: ['tabular-nums'] },
  nom: { color: couleurs.texteSecondaire, fontSize: 13, lineHeight: 17, fontFamily: polices.texte },
});
