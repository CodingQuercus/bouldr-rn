import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/lib/theme';
import { LOGO_CLIMBER, LOGO_HOLDS, LOGO_SIZE, LOGO_WORD } from './logoArt';
import { LOGO_INK, logoPartXml } from './StickFigure';

type Props = {
  /** Width. The logo is a little wider than tall. */
  size: number;
  /** Start with only the climber showing, for the intro. */
  intro?: boolean;
  /** With intro: pop the holds in and slide the wordmark up, then call onDone. */
  play?: boolean;
  onDone?: () => void;
};

/**
 * The BouldR logo, drawn from assets/bouldr-logo.svg. Each hold is its own little
 * drawing so the intro can pop it in around its own centre. The splash image puts the
 * climber in the same place, so the intro can start from it without a jump.
 */
export function Logo({ size, intro = false, play = false, onDone }: Props) {
  const u = size / LOGO_SIZE.width;
  const holds = useRef(LOGO_HOLDS.map(() => new Animated.Value(intro ? 0 : 1))).current;
  const word = useRef(new Animated.Value(intro ? 0 : 1)).current;
  const { c } = useTheme();
  // The climber and wordmark are drawn in the logo's ink; in dark mode they turn light.
  const xml = useMemo(() => {
    const ink: [string, string] = [LOGO_INK, c.logoInk];
    return { climber: logoPartXml(LOGO_CLIMBER, ink), holds: LOGO_HOLDS.map((h) => logoPartXml(h)), word: logoPartXml(LOGO_WORD, ink) };
  }, [c.logoInk]);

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

  const place = (b: { x: number; y: number; w: number; h: number }) => ({
    position: 'absolute' as const,
    left: b.x * u,
    top: b.y * u,
    width: b.w * u,
    height: b.h * u,
  });

  return (
    <View
      style={{ width: size, height: LOGO_SIZE.height * u }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="BouldR"
    >
      {LOGO_HOLDS.map((h, i) => (
        <Animated.View key={i} style={[place(h.box), { transform: [{ scale: holds[i] }] }]}>
          <SvgXml xml={xml.holds[i]} width="100%" height="100%" />
        </Animated.View>
      ))}
      <View style={place(LOGO_CLIMBER.box)}>
        <SvgXml xml={xml.climber} width="100%" height="100%" />
      </View>
      <Animated.View
        style={[
          place(LOGO_WORD.box),
          {
            opacity: word,
            transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [24 * u, 0] }) }],
          },
        ]}
      >
        <SvgXml xml={xml.word} width="100%" height="100%" />
      </Animated.View>
    </View>
  );
}
