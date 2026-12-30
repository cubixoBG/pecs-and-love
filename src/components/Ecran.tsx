import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, polices } from '@/theme';

/** Avec un titre : écran d'onglet. Sans titre : écran empilé, dont l'en-tête porte le titre. */
export function Ecran({ titre, action, children, pied }: { titre?: string; action?: ReactNode; children: ReactNode; pied?: ReactNode }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={titre ? 0 : top + 56} style={styles.fond}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.contenu, !titre && !pied && { paddingBottom: bottom + 24 }]}>
        {titre && (
          <View style={styles.entete}>
            {/* Plafonné à côté d'une action : au-delà, le mot seul dépasserait un petit écran. */}
            <Text accessibilityRole="header" maxFontSizeMultiplier={action ? 1.4 : undefined} style={styles.titre}>
              {titre}
            </Text>
            {action && <View style={styles.action}>{action}</View>}
          </View>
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
  // L'action passe à la ligne quand le titre ne lui laisse plus de place.
  entete: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  titre: { flexShrink: 1, color: couleurs.texte, fontSize: 36, lineHeight: 44, fontFamily: polices.titre },
  action: { marginLeft: 'auto' },
  texte: { color: couleurs.texteSecondaire, fontSize: 16, lineHeight: 23, fontFamily: polices.texte },
});
