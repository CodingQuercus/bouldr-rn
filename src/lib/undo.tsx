import { useSegments } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { makeStyles, useTheme } from '@/lib/theme';
import { font } from '@/theme';

/** How long the bar stays up. Longer with VoiceOver or TalkBack, so there's time to reach Undo. */
const SHOW_MS = 5000;
const SHOW_MS_SCREEN_READER = 15000;

type Pending = {
  key: number;
  message: string;
  /** Puts things back. */
  onUndo: () => void;
  /** Runs once the bar is gone without Undo: make the change for real. */
  onDone?: () => void;
};

type Undo = {
  /** Shows "message · Undo" at the bottom. A new one finishes the one already showing. */
  show(message: string, onUndo: () => void, onDone?: () => void): void;
};

const UndoContext = createContext<Undo | null>(null);
/** Screens with something fixed at the bottom, by route segment. */
type BottomBar = '(tabs)' | 'route';
type BottomBars = Partial<Record<string, number>>;

/** The tab bar and the route screen's buttons report their height here, so the bar sits just above them. */
const BottomBarContext = createContext<(where: BottomBar, height: number) => void>(() => {});
/** Height of the bar while it's up, 0 otherwise, for things that float at the bottom to move out of its way. */
const BarHeightContext = createContext(0);

/** One undo bar for the whole app, instead of asking "are you sure?" first. */
export function UndoProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [bottomBars, setBottomBars] = useState<BottomBars>({});
  const [barHeight, setBarHeight] = useState(0);
  const current = useRef<Pending | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenReader = useRef(false);
  const nextKey = useRef(1);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then((on) => (screenReader.current = on));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', (on) => (screenReader.current = on));
    return () => sub.remove();
  }, []);

  const reportBottomBar = useCallback(
    (where: BottomBar, height: number) => setBottomBars((was) => (was[where] === height ? was : { ...was, [where]: height })),
    [],
  );

  /** Takes the bar down. finish: the change stands, so onDone runs. */
  const close = useCallback((finish: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const was = current.current;
    current.current = null;
    setPending(null);
    setBarHeight(0);
    if (finish) was?.onDone?.();
    return was;
  }, []);

  const undo = useMemo<Undo>(
    () => ({
      show(message, onUndo, onDone) {
        close(true);
        const next = { key: nextKey.current++, message, onUndo, onDone };
        current.current = next;
        setPending(next);
        timer.current = setTimeout(() => close(true), screenReader.current ? SHOW_MS_SCREEN_READER : SHOW_MS);
        AccessibilityInfo.announceForAccessibility(message);
      },
    }),
    [close],
  );

  // Make any pending change for real if the provider goes away.
  useEffect(() => () => void close(true), [close]);

  return (
    <UndoContext.Provider value={undo}>
      <BottomBarContext.Provider value={reportBottomBar}>
        <BarHeightContext.Provider value={barHeight}>{children}</BarHeightContext.Provider>
        {pending && (
          <UndoBar
            key={pending.key}
            message={pending.message}
            bottomBars={bottomBars}
            onHeight={setBarHeight}
            onUndo={() => {
              tick();
              close(false)?.onUndo();
            }}
          />
        )}
      </BottomBarContext.Provider>
    </UndoContext.Provider>
  );
}

export function useUndo(): Undo {
  const undo = useContext(UndoContext);
  if (!undo) throw new Error('useUndo must be used inside UndoProvider');
  return undo;
}

/** For a fixed bottom bar to say how tall it is, safe area included. */
export function useReportBottomBar() {
  return useContext(BottomBarContext);
}

export function useUndoBarHeight() {
  return useContext(BarHeightContext);
}

function UndoBar({ message, bottomBars, onHeight, onUndo }: {
  message: string;
  bottomBars: BottomBars;
  onHeight: (h: number) => void;
  onUndo: () => void;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  // Above the screen's bottom bar if it has one, above the home indicator everywhere else.
  const segment: string | undefined = useSegments()[0];
  const bottom = ((segment && bottomBars[segment]) || insets.bottom) + 12;

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(160)}
      style={[styles.wrap, { bottom }]}
      pointerEvents="box-none"
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
    >
      <View style={styles.bar} accessibilityLiveRegion="polite">
        <Text style={styles.message} numberOfLines={3} maxFontSizeMultiplier={1.8}>
          {message}
        </Text>
        <Pressable
          onPress={onUndo}
          accessibilityRole="button"
          accessibilityLabel={t.undo.action}
          hitSlop={8}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}
        >
          <Icon name="undo" size={16} tint={c.ink} weight={2.6} />
          <Text style={styles.buttonText} maxFontSizeMultiplier={1.5}>
            {t.undo.action}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { position: 'absolute', left: 16, right: 16 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: c.inverse,
    borderRadius: 16,
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 8,
    minHeight: 56,
  },
  message: { flex: 1, fontFamily: font.semibold, fontSize: 15, color: c.onInverse },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.lime,
    borderWidth: 2,
    borderColor: c.ink,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 40,
  },
  buttonText: { fontFamily: font.bold, fontSize: 15, color: c.ink },
}));
