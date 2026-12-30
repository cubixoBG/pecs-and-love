import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/** Dégradé en diagonale qui remplit son parent. */
export function Degrade({ de, vers }: { de: string; vers: string }) {
  const id = `degrade${useId().replace(/\W/g, '')}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="1" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={de} />
          <Stop offset="1" stopColor={vers} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
