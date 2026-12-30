import { useEffect, useId, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import { couleurs } from '@/theme';

import { formes } from './traces';

const PathAnime = Animated.createAnimatedComponent(Path);
const HAUT = 3.5;
const BAS = 21.2;

/** Surface ondulée remplie jusqu'à `part` (0 à 1), dans la grille de 24. */
function vague(part: number, amplitude: number, phase: number) {
  'worklet';
  const y = BAS - part * (BAS - HAUT);
  let d = 'M0 24';
  for (let x = 0; x <= 24; x += 1.5) d += `L${x} ${(y + amplitude * Math.sin(x * 0.55 + phase)).toFixed(2)}`;
  return `${d}L24 24Z`;
}

/** Forme qui se remplit comme un verre. La surface bouge quand le niveau change, puis se calme. */
export function Liquide({
  forme,
  part,
  taille,
  couleur = couleurs.accent,
  anime = true,
  children,
}: {
  forme: keyof typeof formes;
  part: number;
  taille: number;
  couleur?: string;
  anime?: boolean;
  /** Centré par-dessus. */
  children?: ReactNode;
}) {
  const id = `liquide${useId().replace(/\W/g, '')}`;
  const cible = Math.min(1, Math.max(0, part));
  const niveau = useSharedValue(anime ? 0 : cible);
  const amplitude = useSharedValue(0);
  const phase = useSharedValue(0);

  useEffect(() => {
    if (!anime) {
      niveau.value = cible;
      return;
    }
    niveau.value = withTiming(cible, { duration: 1100, easing: Easing.out(Easing.cubic) });
    if (cible > 0 && cible < 1) {
      amplitude.value = withSequence(withTiming(1.1, { duration: 250 }), withTiming(0.25, { duration: 2200 }));
      phase.value = withTiming(phase.value + 16, { duration: 2450, easing: Easing.out(Easing.quad) });
    } else amplitude.value = withTiming(0);
  }, [anime, cible, niveau, amplitude, phase]);

  const proprietes = useAnimatedProps(() => ({ d: vague(niveau.value, amplitude.value, phase.value) }));

  return (
    <View style={{ width: taille, height: taille, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={taille} height={taille} viewBox="1.5 1.5 21 21" style={{ position: 'absolute' }}>
        <Defs>
          <ClipPath id={id}>
            <Path d={formes[forme]} />
          </ClipPath>
        </Defs>
        <Path d={formes[forme]} fill={couleurs.champ} />
        <G clipPath={`url(#${id})`}>
          {anime ? <PathAnime animatedProps={proprietes} fill={couleur} /> : <Path d={vague(cible, 0, 0)} fill={couleur} />}
        </G>
        <Path d={formes[forme]} fill="none" stroke={couleur} strokeOpacity={0.55} strokeWidth={0.6} />
      </Svg>
      <View>{children}</View>
    </View>
  );
}
