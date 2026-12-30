import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { couleurs, polices } from '@/theme';

/** Avancement vers un objectif. Sans objectif, seule la valeur s'affiche. */
export function Jauge({
  libelle,
  valeur,
  objectif,
  ecrire,
  partiel = false,
}: {
  libelle: string;
  valeur: number;
  objectif: number | null;
  ecrire: (v: number) => string;
  partiel?: boolean;
}) {
  const texte = `${partiel ? 'au moins ' : ''}${ecrire(valeur)}${objectif ? ` / ${ecrire(objectif)}` : ''}`;
  return (
    <View accessible accessibilityLabel={`${libelle} : ${texte}`} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ color: couleurs.texte, fontSize: 16, fontFamily: polices.texte }}>{libelle}</Text>
        <Text style={{ color: couleurs.texte, fontSize: 16, fontFamily: polices.gras, fontVariant: ['tabular-nums'] }}>{texte}</Text>
      </View>
      {objectif !== null && objectif > 0 && <Barre part={valeur / objectif} />}
    </View>
  );
}

export function Barre({ part }: { part: number }) {
  const cible = Math.min(1, Math.max(0, part)) * 100;
  const largeur = useSharedValue(0);
  useEffect(() => {
    largeur.value = withTiming(cible, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [cible, largeur]);
  const style = useAnimatedStyle(() => ({ width: `${largeur.value}%` }));
  return (
    <View style={{ height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: couleurs.champ }}>
      <Animated.View style={[{ height: 10, borderRadius: 5, backgroundColor: couleurs.accent }, style]} />
    </View>
  );
}
