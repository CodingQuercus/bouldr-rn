import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G, Polygon } from 'react-native-svg';
import { color, font, holdColors, type HoldColors } from '@/theme';
import { FIGURE_BOX, StickFigure } from './StickFigure';

type Pt = [number, number];
type LogoHold = { colors: HoldColors; outline: Pt[]; facet: Pt[]; bolt: [number, number, number] };

/*
 * The original logo, traced in its own 512×512 space. scripts/make-icons.py has the
 * same numbers for the app icon and splash; change them together.
 */
const HOLDS: LogoHold[] = [
  {
    colors: holdColors[3],
    outline: [[100, 82.5], [133.5, 70], [163, 83], [181.5, 120.5], [166.5, 155], [119, 165], [144, 212], [80, 152]],
    facet: [[100, 82.5], [133.5, 70], [163, 83], [181.5, 120.5], [166.5, 155]],
    bolt: [130, 125, -20],
  },
  {
    colors: holdColors[7],
    outline: [[359, 154], [406, 145], [434, 197.5], [415, 231], [392, 228], [375, 202], [327, 208]],
    facet: [[359, 154], [406, 145], [431, 196]],
    bolt: [390, 179, 12],
  },
  {
    colors: holdColors[6],
    outline: [[92.5, 237.5], [127.5, 230], [149, 254], [156, 289], [138, 321], [105, 329], [74, 310], [66, 268]],
    facet: [[69, 264], [92.5, 237.5], [127.5, 230], [149, 254], [157.5, 290]],
    bolt: [114, 281, 0],
  },
  {
    colors: holdColors[4],
    outline: [[382.5, 267.5], [417.5, 261], [441, 286], [441, 323], [411, 349], [387.5, 341], [345, 349], [356, 295]],
    facet: [[382.5, 267.5], [417.5, 261], [441, 286], [439, 320], [367.5, 289]],
    bolt: [402.5, 314, 8],
  },
];

/** Top-left of the climber's box in the logo. The splash image puts him in the same spot. */
export const LOGO_FIGURE = { x: 199, y: 94 };
const STROKE = 6;

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(' ');

function bounds(p: Pt[]) {
  const xs = p.map((q) => q[0]);
  const ys = p.map((q) => q[1]);
  const x = Math.min(...xs) - STROKE;
  const y = Math.min(...ys) - STROKE;
  return { x, y, w: Math.max(...xs) + STROKE - x, h: Math.max(...ys) + STROKE - y };
}

type Props = {
  size: number;
  /** Start with only the climber showing, for the intro. */
  intro?: boolean;
  /** With intro: pop the holds in and slide the wordmark up, then call onDone. */
  play?: boolean;
  onDone?: () => void;
};

export function Logo({ size, intro = false, play = false, onDone }: Props) {
  const u = size / 512;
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
      {HOLDS.map((h, i) => {
        // Each hold is its own little drawing, so it can pop in around its own centre.
        const b = bounds(h.outline);
        const [bx, by, rot] = h.bolt;
        return (
          <Animated.View key={i} style={{ position: 'absolute', left: b.x * u, top: b.y * u, transform: [{ scale: holds[i] }] }}>
            <Svg width={b.w * u} height={b.h * u} viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}>
              <Polygon points={pts(h.outline)} fill={h.colors.light} />
              <Polygon points={pts(h.facet)} fill={h.colors.dark} />
              <Polygon points={pts(h.outline)} fill="none" stroke={h.colors.outline} strokeWidth={STROKE} strokeLinejoin="miter" />
              <G transform={`rotate(${rot} ${bx} ${by})`}>
                <Ellipse cx={bx} cy={by} rx={19} ry={12} fill="#B9B9B9" />
                <Ellipse cx={bx} cy={by - 0.5} rx={13.5} ry={7.5} fill="#F4F4F4" />
              </G>
            </Svg>
          </Animated.View>
        );
      })}
      <View style={{ position: 'absolute', left: LOGO_FIGURE.x * u, top: LOGO_FIGURE.y * u }}>
        <StickFigure size={FIGURE_BOX.width * u} />
      </View>
      <Animated.Text
        allowFontScaling={false}
        style={[
          styles.word,
          {
            top: 346 * u,
            fontSize: 97 * u,
            lineHeight: 112 * u,
            textShadowOffset: { width: 3 * u, height: 5 * u },
            textShadowRadius: 4 * u,
            opacity: word,
            transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [30 * u, 0] }) }],
          },
        ]}
      >
        BouldR
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  word: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: font.display,
    color: color.ink,
    textShadowColor: 'rgba(0,0,0,0.22)',
  },
});
