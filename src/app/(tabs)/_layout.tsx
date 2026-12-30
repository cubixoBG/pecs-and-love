import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { BandeauMiseAJour } from '@/components/BandeauMiseAJour';
import { Icone } from '@/dessins/Icone';
import type { NomIcone } from '@/dessins/traces';
import { couleurs, polices } from '@/theme';

const onglets: { name: string; title: string; icone: NomIcone }[] = [
  { name: 'index', title: "Aujourd'hui", icone: 'accueil' },
  { name: 'planning', title: 'Planning', icone: 'calendrier' },
  { name: 'nutrition', title: 'Nutrition', icone: 'pomme' },
  { name: 'suivi', title: 'Suivi', icone: 'courbe' },
  { name: 'parametres', title: 'Paramètres', icone: 'reglages' },
];

export default function OngletsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: couleurs.fond }}>
      <BandeauMiseAJour />
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: 'shift',
          sceneStyle: { backgroundColor: couleurs.fond },
          tabBarActiveTintColor: couleurs.accent,
          tabBarInactiveTintColor: couleurs.texteSecondaire,
          tabBarLabelStyle: { fontFamily: polices.gras, fontSize: 11, lineHeight: 15 },
          tabBarStyle: { backgroundColor: couleurs.carte, borderTopColor: couleurs.bord, height: 62 + bottom, paddingTop: 5 },
        }}>
        {onglets.map(({ name, title, icone }) => (
          <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ focused }) => <IconeOnglet nom={icone} actif={focused} /> }} />
        ))}
      </Tabs>
    </SafeAreaView>
  );
}

function IconeOnglet({ nom, actif }: { nom: NomIcone; actif: boolean }) {
  const t = useSharedValue(actif ? 1 : 0);
  useEffect(() => {
    t.value = withSpring(actif ? 1 : 0, { damping: 9, stiffness: 220 });
  }, [actif, t]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.16 * t.value }, { translateY: -1.5 * t.value }] }));
  return (
    <Animated.View style={style}>
      <Icone nom={nom} couleur={actif ? couleurs.accent : couleurs.texteSecondaire} />
    </Animated.View>
  );
}
