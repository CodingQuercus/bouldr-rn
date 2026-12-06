import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { palettes, type Palette, type Scheme } from '@/theme';

export type ThemePref = 'system' | Scheme;

const PREF_KEY = 'bouldr.theme';

function readPref(): ThemePref {
  try {
    const v = Storage.getItemSync(PREF_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

type Theme = { c: Palette; scheme: Scheme; pref: ThemePref; setPref(pref: ThemePref): void };

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Read synchronously so the first frame is already in the right mode.
  const [pref, setPrefState] = useState<ThemePref>(readPref);
  const system = useColorScheme();
  const scheme: Scheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;

  // Tell the native side too, so alerts, pickers and the keyboard follow the choice.
  useEffect(() => {
    Appearance.setColorScheme(pref === 'system' ? 'auto' : pref);
  }, [pref]);

  const value = useMemo<Theme>(
    () => ({
      c: palettes[scheme],
      scheme,
      pref,
      setPref(next) {
        setPrefState(next);
        try {
          if (next === 'system') Storage.removeItemSync(PREF_KEY);
          else Storage.setItemSync(PREF_KEY, next);
        } catch {
          // Not saved: the choice still applies until the app restarts.
        }
      },
    }),
    [scheme, pref],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

/**
 * A styles hook whose colours come from the palette. Each mode's StyleSheet is built
 * once, the first time it's needed, so switching back and forth costs nothing.
 *
 *     const useStyles = makeStyles((c) => ({ title: { color: c.text } }));
 *     const styles = useStyles();
 */
type Styles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function makeStyles<T extends Styles>(build: (c: Palette) => T) {
  const cache: Partial<Record<Scheme, T>> = {};
  return function useStyles(): T {
    const { scheme } = useTheme();
    return (cache[scheme] ??= StyleSheet.create(build(palettes[scheme])));
  };
}
