import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { useRef } from 'react';
import { Linking, View } from 'react-native';

import { Texte } from '@/components/Ecran';
import { Bouton, Carte } from '@/components/ui';

/** Caméra qui appelle `onCode` une seule fois. Changer la `key` relance la lecture. */
export function Scanner({ types, raison, onCode }: { types: BarcodeType[]; raison: string; onCode: (code: string) => void }) {
  const [permission, demander] = useCameraPermissions();
  const lu = useRef(false);

  if (!permission) return null;
  if (!permission.granted) {
    return (
      <Carte>
        <Texte>{raison}</Texte>
        <Bouton titre="Autoriser la caméra" onPress={() => (permission.canAskAgain ? demander() : Linking.openSettings())} />
      </Carte>
    );
  }
  return (
    <View style={{ height: 360, borderRadius: 16, overflow: 'hidden' }}>
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{ barcodeTypes: types }}
        onBarcodeScanned={({ data }) => {
          if (lu.current) return;
          lu.current = true;
          onCode(data);
        }}
      />
    </View>
  );
}
