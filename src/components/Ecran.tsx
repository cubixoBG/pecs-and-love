import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, polices } from '@/theme';

/** Avec un titre : écran d'onglet. Sans titre : écran empilé, dont l'en-tête porte le titre. */
export function Ecran({ titre, children, pied }: { titre?: string; children: ReactNode; pied?: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={titre ? 0 : top + 56} style={styles.fond}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contenu, !titre && !pied && { paddingBottom: bottom + 24 }]}>
        {titre && (
          <Text accessibilityRole="header" style={styles.titre}>
            {titre}
          </Text>
        )}
        {children}
      </ScrollView>
      {pied}
    </KeyboardAvoidingView>
  );
}

export function Texte({ children }: { children: ReactNode }) {
  return <Text style={styles.texte}>{children}</Text>;
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: couleurs.fond },
  contenu: { padding: 16, gap: 14 },
  titre: { color: couleurs.texte, fontSize: 36, lineHeight: 44, fontFamily: polices.titre },
  texte: { color: couleurs.texteSecondaire, fontSize: 16, lineHeight: 23, fontFamily: polices.texte },
});
