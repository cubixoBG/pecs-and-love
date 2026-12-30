import { useEffect, type ReactNode } from 'react';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

/** Double battement de cœur. `fois` à -1 : tant que c'est affiché. Changer `cle` le relance. */
export function Battement({ fois = 1, cle, children }: { fois?: number; cle?: unknown; children: ReactNode }) {
  const echelle = useSharedValue(1);
  const reduit = useReducedMotion();
  useEffect(() => {
    if (reduit || fois === 0) return;
    const battre = withSequence(
      withTiming(1.09, { duration: 130 }),
      withTiming(1, { duration: 130 }),
      withTiming(1.06, { duration: 130 }),
      withTiming(1, { duration: 260 }),
      withTiming(1, { duration: 350 })
    );
    echelle.value = withDelay(fois === -1 ? 0 : 500, withRepeat(battre, fois));
    return () => {
      cancelAnimation(echelle);
      echelle.value = 1;
    };
  }, [cle, echelle, fois, reduit]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: echelle.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
