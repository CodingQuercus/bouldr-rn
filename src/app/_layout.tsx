import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState, type ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Intro } from '@/components/Intro';
import { migrate } from '@/lib/db';
import { GradeScaleProvider } from '@/lib/gradeScale';
import { LanguageProvider } from '@/lib/i18n';
import { RoutesProvider } from '@/lib/store';
import { ThemeProvider, useTheme } from '@/lib/theme';
import { UndoProvider } from '@/lib/undo';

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
    <ThemeProvider>
      <LanguageProvider>
        <GradeScaleProvider>
          <Root>
            <SQLiteProvider databaseName="bouldr.db" onInit={migrate}>
              <RoutesProvider>
                <UndoProvider>
                  <AppStack />
                </UndoProvider>
              </RoutesProvider>
            </SQLiteProvider>
            {!introDone && <Intro onReady={hideSplash} onDone={finishIntro} />}
          </Root>
        </GradeScaleProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

/** The app's background behind everything, so no white shows between screens. */
function Root({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>{children}</GestureHandlerRootView>;
}

function AppStack() {
  const { c, scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="route/[id]" />
        <Stack.Screen name="archived" />
        <Stack.Screen name="new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen
          name="photo/[id]"
          options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
        />
      </Stack>
    </>
  );
}
