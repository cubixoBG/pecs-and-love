import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { migrer } from '@/db/migrations';
import { potesActifs } from '@/potes/config';
import { SynchroPotes } from '@/potes/synchro';
import { ReponsesRappels } from '@/rappels/ReponsesRappels';
import { BullesChrono } from '@/repos/BullesChrono';
import { ChronoProvider } from '@/repos/ChronoProvider';
import { ReposProvider } from '@/repos/ReposProvider';
import { couleurs, polices } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [chargees, erreur] = useFonts({ BricolageGrotesque_800ExtraBold, Figtree_400Regular, Figtree_700Bold });
  // En cas d'erreur, l'app s'ouvre quand même, avec la police du téléphone.
  const pret = chargees || erreur !== null;
  useEffect(() => {
    if (pret) SplashScreen.hideAsync();
  }, [pret]);
  if (!pret) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SQLiteProvider databaseName="pecsandlove.db" onInit={migrer}>
        <ReposProvider>
          <ChronoProvider>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: couleurs.fond },
                headerTintColor: couleurs.texte,
                headerTitleStyle: { fontFamily: polices.titre, fontSize: 21 },
                animation: 'slide_from_right',
                headerShadowVisible: false,
                contentStyle: { backgroundColor: couleurs.fond },
              }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="programme" options={{ title: 'Mon programme' }} />
              <Stack.Screen name="seance-modele/[id]" options={{ title: 'Séance' }} />
              <Stack.Screen name="choisir-exercice" options={{ title: 'Ajouter un exercice' }} />
              <Stack.Screen name="nouvel-exercice" options={{ title: 'Nouvel exercice' }} />
              <Stack.Screen name="exercice/[id]" options={{ title: 'Exercice' }} />
              <Stack.Screen name="seance/[id]" options={{ title: 'Séance' }} />
              <Stack.Screen name="historique/[id]" options={{ title: 'Séance' }} />
              <Stack.Screen name="repas" options={{ title: 'Repas' }} />
              <Stack.Screen name="scan" options={{ title: 'Scanner' }} />
              <Stack.Screen name="produit/[code]" options={{ title: 'Produit' }} />
              <Stack.Screen name="objectifs" options={{ title: 'Mes objectifs' }} />
              <Stack.Screen name="photos" options={{ title: 'Mes photos' }} />
              <Stack.Screen name="bilan" options={{ title: 'Bilan de la semaine' }} />
              <Stack.Screen name="recap/[id]" options={{ title: 'Bien joué !' }} />
              <Stack.Screen name="partager" options={{ title: 'Partager mon programme' }} />
              <Stack.Screen name="recevoir" options={{ title: 'Recevoir un programme' }} />
              <Stack.Screen name="chrono" options={{ title: 'Chronos' }} />
              <Stack.Screen name="decaler/[id]" options={{ title: 'Décaler' }} />
              <Stack.Screen name="rappels" options={{ title: 'Rappels' }} />
              <Stack.Protected guard={potesActifs}>
                <Stack.Screen name="potes" options={{ title: 'Coin potes' }} />
                <Stack.Screen name="profil-pote" options={{ title: 'Coin potes' }} />
              </Stack.Protected>
            </Stack>
            <ReponsesRappels />
            <SynchroPotes />
            <BullesChrono />
          </ChronoProvider>
        </ReposProvider>
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}
