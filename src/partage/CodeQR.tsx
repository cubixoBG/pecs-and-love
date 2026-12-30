import qrcode from 'qrcode-generator';
import { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const MARGE = 4; // bord blanc demandé par la norme

/** Toujours noir sur blanc : un QR inversé n'est pas lu par tous les téléphones. */
export function CodeQR({ contenu }: { contenu: string }) {
  const { width } = useWindowDimensions();
  const { trace, cote } = useMemo(() => {
    const qr = qrcode(0, 'L');
    qr.addData(contenu);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + MARGE} ${y + MARGE}h1v1h-1z`;
    return { trace: d, cote: n + 2 * MARGE };
  }, [contenu]);
  const taille = Math.min(width - 32, 480);
  return (
    <View accessible accessibilityLabel="QR code de ton programme" style={{ alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, overflow: 'hidden' }}>
      <Svg width={taille} height={taille} viewBox={`0 0 ${cote} ${cote}`}>
        <Path d={trace} fill="#000000" />
      </Svg>
    </View>
  );
}
