import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { couleurs } from '@/theme';

import { Icone } from './Icone';
import type { NomIcone } from './traces';

const motifs: NomIcone[] = ['coeur', 'haltere', 'coeur', 'etincelle'];
const teintes = [couleurs.accent, couleurs.chaud, couleurs.texte];

type Grain = { angle: number; distance: number; taille: number; tour: number; nom: NomIcone; couleur: string };

/** Gerbe de cœurs et d'haltères, une seule fois, depuis le centre du parent. Ne bloque pas les appuis. */
export function Celebration({ nombre = 22, portee = 190 }: { nombre?: number; portee?: number }) {
  const [grains] = useState(() =>
    Array.from({ length: nombre }, (_, i): Grain => ({
      angle: (i / nombre) * 2 * Math.PI + Math.random() * 0.4,
      distance: portee * (0.45 + Math.random() * 0.55),
      taille: 14 + Math.random() * 16,
      tour: (Math.random() - 0.5) * 360,
      nom: motifs[i % motifs.length],
      couleur: teintes[i % teintes.length],
    }))
  );
  const t = useSharedValue(0);
  const reduit = useReducedMotion();
  useEffect(() => {
    if (!reduit) t.value = withDelay(250, withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) }));
  }, [reduit, t]);
  if (reduit) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.centre]}>
      {grains.map((g, i) => (
        <Particule key={i} grain={g} t={t} />
      ))}
    </View>
  );
}

function Particule({ grain: g, t }: { grain: Grain; t: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : 1 - t.value ** 3,
    transform: [
      { translateX: Math.cos(g.angle) * g.distance * t.value },
      // Monte puis retombe un peu, comme des confettis.
      { translateY: Math.sin(g.angle) * g.distance * t.value + 90 * t.value * t.value },
      { rotate: `${g.tour * t.value}deg` },
      { scale: 0.4 + 0.6 * Math.min(1, t.value * 3) },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <Icone nom={g.nom} taille={g.taille} couleur={g.couleur} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({ centre: { alignItems: 'center', justifyContent: 'center', zIndex: 1 } });
