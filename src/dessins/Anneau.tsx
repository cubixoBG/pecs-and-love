import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

import { couleurs } from '@/theme';

const CercleAnime = Animated.createAnimatedComponent(Circle);

/** Anneau d'avancement, de 0 à 1. */
export function Anneau({
  part,
  taille,
  epaisseur = 8,
  couleur = couleurs.accent,
  duree = 900,
  children,
}: {
  part: number;
  taille: number;
  epaisseur?: number;
  couleur?: string;
  duree?: number;
  children?: ReactNode;
}) {
  const rayon = (taille - epaisseur) / 2;
  const tour = 2 * Math.PI * rayon;
  const cible = Math.min(1, Math.max(0, part));
  const avancement = useSharedValue(0);
  useEffect(() => {
    avancement.value = withTiming(cible, { duration: duree, easing: duree > 500 ? Easing.out(Easing.cubic) : Easing.linear });
  }, [avancement, cible, duree]);
  // Sans trait à zéro : le bout arrondi laisserait un point.
  const proprietes = useAnimatedProps(() => ({
    strokeDashoffset: tour * (1 - avancement.value),
    strokeOpacity: avancement.value > 0.002 ? 1 : 0,
  }));

  return (
    <View style={{ width: taille, height: taille, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={taille} height={taille} style={{ position: 'absolute' }}>
        <G transform={`rotate(-90 ${taille / 2} ${taille / 2})`}>
          <Circle cx={taille / 2} cy={taille / 2} r={rayon} fill="none" stroke={couleurs.champ} strokeWidth={epaisseur} />
          <CercleAnime
            animatedProps={proprietes}
            cx={taille / 2}
            cy={taille / 2}
            r={rayon}
            fill="none"
            stroke={couleur}
            strokeWidth={epaisseur}
            strokeLinecap="round"
            strokeDasharray={`${tour} ${tour}`}
          />
        </G>
      </Svg>
      <View style={{ alignItems: 'center' }}>{children}</View>
    </View>
  );
}
