import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { makeStyles } from '@/lib/theme';
import { Logo } from './Logo';

/** Same width as imageWidth for the splash in app.json, so the climber doesn't move. */
export const INTRO_LOGO_SIZE = 240;

/**
 * Picks up where the native splash leaves off. The splash image is the climber alone;
 * here the holds pop in around him and the wordmark slides up, then everything fades
 * into the app. About two seconds, and skipped when Reduce Motion is on.
 */
export function Intro({ onReady, onDone }: { onReady: () => void; onDone: () => void }) {
  const styles = useStyles();
  const [state, setState] = useState<'checking' | 'playing' | 'done'>('checking');
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => setState(reduce ? 'done' : 'playing'))
      .catch(() => setState('playing'));
  }, []);

  useEffect(() => {
    if (state !== 'done') return;
    onReady();
    onDone();
  }, [state, onReady, onDone]);

  if (state === 'done') return null;

  // The finished logo stays long enough to read the wordmark before fading into the app.
  const finish = () =>
    Animated.timing(fade, { toValue: 0, duration: 300, delay: 900, useNativeDriver: true }).start(() => setState('done'));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, { opacity: fade }]}
      // Hide the native splash only once this has drawn, so there is no blank frame between them.
      onLayout={onReady}
    >
      <Logo size={INTRO_LOGO_SIZE} intro play={state === 'playing'} onDone={finish} />
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  overlay: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' },
}));
