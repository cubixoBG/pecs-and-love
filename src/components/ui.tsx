import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Icone } from '@/dessins/Icone';
import type { NomIcone } from '@/dessins/traces';
import { couleurs, polices } from '@/theme';

type Variante = 'principal' | 'secondaire' | 'danger';
const PressableAnime = Animated.createAnimatedComponent(Pressable);
const RESSORT = { damping: 14, stiffness: 320 };

/** S'enfonce sous le doigt et revient avec un petit rebond. */
function useAppui() {
  const echelle = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: echelle.value }] }));
  return {
    style,
    onPressIn: () => {
      echelle.value = withSpring(0.95, RESSORT);
    },
    onPressOut: () => {
      echelle.value = withSpring(1, RESSORT);
    },
  };
}

export function Bouton({
  titre,
  onPress,
  variante = 'principal',
  desactive = false,
  libelle,
  icone,
  compact = false,
}: {
  titre?: string;
  onPress: () => void;
  variante?: Variante;
  desactive?: boolean;
  /** Texte lu par le lecteur d'écran. Obligatoire de fait quand il n'y a qu'une icône. */
  libelle?: string;
  icone?: NomIcone;
  /** Marges réduites, pour tenir à côté d'un titre. */
  compact?: boolean;
}) {
  const { style, ...appui } = useAppui();
  const couleur = { principal: couleurs.fond, secondaire: couleurs.texte, danger: couleurs.danger }[variante];
  return (
    <PressableAnime
      accessibilityRole="button"
      accessibilityLabel={libelle ?? titre}
      accessibilityState={{ disabled: desactive }}
      disabled={desactive}
      onPress={onPress}
      {...appui}
      style={[styles.bouton, variante === 'principal' ? styles.principal : styles.secondaire, compact && styles.compact, desactive && { opacity: 0.4 }, style]}>
      {icone && <Icone nom={icone} taille={22} couleur={couleur} />}
      {titre && <Text style={[styles.texteBouton, { color: couleur }]}>{titre}</Text>}
    </PressableAnime>
  );
}

/** Gros bouton carré : un dessin, un mot, un détail. */
export function Tuile({ icone, titre, detail, libelle, onPress }: { icone: NomIcone; titre: string; detail: string; libelle: string; onPress: () => void }) {
  const { style, ...appui } = useAppui();
  return (
    <PressableAnime
      accessibilityRole="button"
      accessibilityLabel={libelle}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      {...appui}
      style={[styles.tuile, style]}>
      <Icone nom={icone} taille={30} couleur={couleurs.accent} />
      <Text style={styles.texteTuile} numberOfLines={1} adjustsFontSizeToFit>
        {titre}
      </Text>
      <Text style={styles.detailTuile}>{detail}</Text>
    </PressableAnime>
  );
}

// Les cartes montées ensemble arrivent l'une après l'autre.
let derniere = 0;
let rang = 0;
function prochainDelai() {
  const maintenant = Date.now();
  rang = maintenant - derniere < 60 ? Math.min(rang + 1, 8) : 0;
  derniere = maintenant;
  return rang * 45;
}

export function Carte({ children }: { children: ReactNode }) {
  const [delai] = useState(prochainDelai);
  return (
    <Animated.View entering={FadeInDown.duration(320).delay(delai)} style={styles.carte}>
      {children}
    </Animated.View>
  );
}

export function Titre({ children }: { children: ReactNode }) {
  return <Text style={styles.titre}>{children}</Text>;
}

/** Icône et texte sur une ligne. */
export function AvecIcone({ nom, couleur = couleurs.accent, children }: { nom: NomIcone; couleur?: string; children: ReactNode }) {
  return (
    <View style={styles.avecIcone}>
      <Icone nom={nom} couleur={couleur} />
      <View style={{ flexShrink: 1 }}>{children}</View>
    </View>
  );
}

export function Ligne({ children }: { children: ReactNode }) {
  return <View style={styles.ligne}>{children}</View>;
}

export function Champ({ libelle, ...props }: TextInputProps & { libelle: string }) {
  const [actif, setActif] = useState(false);
  return (
    <View style={styles.bloc}>
      <Text style={[styles.libelle, actif && { color: couleurs.accent }]}>{libelle}</Text>
      <TextInput
        accessibilityLabel={libelle}
        placeholderTextColor={couleurs.texteSecondaire}
        cursorColor={couleurs.accent}
        selectionColor={couleurs.accentAttenue}
        selectTextOnFocus={props.keyboardType === 'decimal-pad'}
        style={[styles.champ, actif && { borderColor: couleurs.accent }]}
        {...props}
        onFocus={(e) => {
          setActif(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setActif(false);
          props.onBlur?.(e);
        }}
      />
    </View>
  );
}

/** Puces à choix simple ou multiple. */
export function Choix<T extends string | number>({
  options,
  choisis,
  onChoix,
}: {
  options: { valeur: T; libelle: string; icone?: NomIcone }[];
  choisis: readonly T[];
  onChoix: (valeur: T) => void;
}) {
  return (
    <View style={styles.choix}>
      {options.map(({ valeur, libelle, icone }) => (
        <Puce key={valeur} libelle={libelle} icone={icone} actif={choisis.includes(valeur)} onPress={() => onChoix(valeur)} />
      ))}
    </View>
  );
}

function Puce({ libelle, icone, actif, onPress }: { libelle: string; icone?: NomIcone; actif: boolean; onPress: () => void }) {
  const { style, ...appui } = useAppui();
  const couleur = actif ? couleurs.fond : couleurs.texte;
  return (
    <PressableAnime
      accessibilityRole="button"
      accessibilityLabel={libelle}
      accessibilityState={{ selected: actif }}
      onPress={onPress}
      {...appui}
      style={[
        styles.puce,
        { backgroundColor: actif ? couleurs.accent : couleurs.champ, transitionProperty: 'backgroundColor', transitionDuration: 180 },
        style,
      ]}>
      {icone && <Icone nom={icone} taille={20} couleur={couleur} />}
      <Text style={{ fontSize: 15, fontFamily: actif ? polices.gras : polices.texte, color: couleur }}>{libelle}</Text>
    </PressableAnime>
  );
}

const styles = StyleSheet.create({
  bouton: {
    flexGrow: 1, minWidth: 48, minHeight: 50, paddingHorizontal: 16, borderRadius: 16,
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  compact: { flexGrow: 0, minHeight: 44, paddingHorizontal: 12, gap: 6 },
  principal: { backgroundColor: couleurs.accent },
  secondaire: { backgroundColor: couleurs.champ },
  texteBouton: { fontSize: 16, fontFamily: polices.gras, textAlign: 'center', flexShrink: 1 },
  tuile: { flex: 1, minHeight: 92, paddingVertical: 10, paddingHorizontal: 4, gap: 2, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: couleurs.champ },
  texteTuile: { color: couleurs.texte, fontSize: 14, fontFamily: polices.gras },
  detailTuile: { color: couleurs.texteSecondaire, fontSize: 12, fontFamily: polices.texte },
  carte: { backgroundColor: couleurs.carte, borderColor: couleurs.bord, borderWidth: 1, borderRadius: 22, padding: 16, gap: 12 },
  titre: { color: couleurs.texte, fontSize: 20, lineHeight: 25, fontFamily: polices.titre },
  avecIcone: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ligne: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' },
  bloc: { flexGrow: 1, flexShrink: 1, flexBasis: 64, gap: 4 },
  libelle: { color: couleurs.texteSecondaire, fontSize: 14, fontFamily: polices.texte },
  champ: {
    minHeight: 50, borderRadius: 16, borderWidth: 1.5, borderColor: couleurs.champ, paddingHorizontal: 12,
    backgroundColor: couleurs.champ, color: couleurs.texte, fontSize: 17, fontFamily: polices.gras,
  },
  choix: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  puce: { minHeight: 44, minWidth: 44, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, borderRadius: 22 },
});
