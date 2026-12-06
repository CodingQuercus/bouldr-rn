import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Intro } from '@/components/Intro';
import { migrate } from '@/lib/db';
import { LanguageProvider } from '@/lib/i18n';
import { RoutesProvider } from '@/lib/store';
import { color } from '@/theme';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Jaro_400Regular: require('../../assets/fonts/Jaro_400Regular.ttf'),
    Inter_400Regular: require('../../assets/fonts/Inter_400Regular.ttf'),
    Inter_500Medium: require('../../assets/fonts/Inter_500Medium.ttf'),
    Inter_600SemiBold: require('../../assets/fonts/Inter_600SemiBold.ttf'),
    Inter_700Bold: require('../../assets/fonts/Inter_700Bold.ttf'),
    Inter_800ExtraBold: require('../../assets/fonts/Inter_800ExtraBold.ttf'),
  });

  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  // The intro calls this once it has drawn over the native splash, so there's no gap between them.
  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  if (!loaded && !error) return null;

  return (
    <View style={{ flex: 1 }}>
      <LanguageProvider>
        <SQLiteProvider databaseName="bouldr.db" onInit={migrate}>
          <RoutesProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.chalk } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="route/[id]" />
              <Stack.Screen name="archived" />
              <Stack.Screen name="new" options={{ presentation: 'modal' }} />
              <Stack.Screen name="edit/[id]" options={{ presentation: 'modal' }} />
            </Stack>
          </RoutesProvider>
        </SQLiteProvider>
        {!introDone && <Intro onReady={hideSplash} onDone={finishIntro} />}
      </LanguageProvider>
    </View>
  );
}
