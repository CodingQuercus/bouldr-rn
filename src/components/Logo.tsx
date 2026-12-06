import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { color, font, holdColors } from '@/theme';
import { HoldShape, shapeFor } from './Hold';
import { StickFigure } from './StickFigure';

/**
 * Layout of the logo in a 100×100 box: the climber in the middle, four holds
 * around him and the wordmark underneath. The splash image (scripts/make-icons.py)
 * draws the climber in the same spot, so the intro can grow the rest around it.
 */
export const LOGO_FIGURE = { left: 30, top: 9, width: 40 };

const HOLDS = [
  { grade: 3, shape: 4, left: 4, top: 7, size: 27, tilt: -18 },
  { grade: 7, shape: 3, left: 70, top: 20, size: 23, tilt: 12 },
  { grade: 6, shape: 5, left: 7, top: 43, size: 22, tilt: -8 },
  { grade: 4, shape: 6, left: 69, top: 49, size: 23, tilt: 16 },
];

type Props = {
  size: number;
  /** Start with only the climber showing, for the intro. */
  intro?: boolean;
  /** With intro: pop the holds in and slide the wordmark up, then call onDone. */
  play?: boolean;
  onDone?: () => void;
};

export function Logo({ size, intro = false, play = false, onDone }: Props) {
  const u = size / 100;
  const holds = useRef(HOLDS.map(() => new Animated.Value(intro ? 0 : 1))).current;
  const word = useRef(new Animated.Value(intro ? 0 : 1)).current;

  useEffect(() => {
    if (!intro || !play) return;
    Animated.sequence([
      Animated.stagger(
        80,
        holds.map((v) => Animated.spring(v, { toValue: 1, friction: 5, tension: 220, useNativeDriver: true })),
      ),
      Animated.timing(word, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(({ finished }) => finished && onDone?.());
    // Runs once, when play turns on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);

  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel="BouldR">
      {HOLDS.map((h, i) => (
        <Animated.View
          key={h.grade}
          style={{
            position: 'absolute',
            left: h.left * u,
            top: h.top * u,
            transform: [{ scale: holds[i] }, { rotate: `${h.tilt}deg` }],
          }}
        >
          <HoldShape size={h.size * u} colors={holdColors[h.grade]} shape={shapeFor(h.shape)} bolt />
        </Animated.View>
      ))}
      <View style={{ position: 'absolute', left: LOGO_FIGURE.left * u, top: LOGO_FIGURE.top * u }}>
        <StickFigure size={LOGO_FIGURE.width * u} />
      </View>
      <Animated.Text
        allowFontScaling={false}
        style={[
          styles.word,
          {
            top: 69 * u,
            fontSize: 19 * u,
            lineHeight: 22 * u,
            opacity: word,
            transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [6 * u, 0] }) }],
          },
        ]}
      >
        BouldR
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  word: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: font.display, color: color.ink },
});
