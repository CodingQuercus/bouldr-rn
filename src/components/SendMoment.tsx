import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, Text, View } from 'react-native';
import { parseGrade } from '@/lib/grade';
import { useI18n } from '@/lib/i18n';
import { makeStyles, useTheme } from '@/lib/theme';
import { font, holdColorsFor } from '@/theme';
import { GradeHold } from './Hold';

const HOLD_SIZE = 170;
const CHIPS = 22;
/** How long the moment stays before it closes by itself. */
const STAY_MS = 2000;

type Props = {
  grade: string;
  /** Attempts in all, the one that sent it included. */
  attempts: number;
  /** Days from added to sent. */
  days: number;
  onDone: () => void;
};

/**
 * The moment right after Mark as sent: the hold pops up on the hero colour, chalk chips in
 * its colours fly out, and the story lands under it. Closes by itself, or on a tap.
 * With Reduce Motion on it only fades in and out.
 */
export function SendMoment({ grade, attempts, days, onDone }: Props) {
  const { c } = useTheme();
  const styles = useStyles();
  const { t } = useI18n();
  const [reduce, setReduce] = useState<boolean | null>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

  const flash = attempts === 1;
  const title = flash ? t.sendMoment.flash : t.sendMoment.sent;
  const story = flash ? t.sendMoment.firstTry : t.sendMoment.story(attempts, days);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduce)
      .catch(() => setReduce(false));
  }, []);

  const close = useRef(() => {});
  close.current = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(fade, { toValue: 0, duration: 280, useNativeDriver: true }).start(() => onDone());
  };

  useEffect(() => {
    if (reduce === null) return;
    AccessibilityInfo.announceForAccessibility(`${title} ${story}`);
    const timer = setTimeout(() => close.current(), STAY_MS);
    if (reduce) {
      pop.setValue(1);
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    } else {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
        Animated.timing(burst, { toValue: 1, duration: 1300, delay: 60, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    }
    return () => clearTimeout(timer);
    // Runs once, as soon as we know whether to move.
  }, [reduce]);

  if (reduce === null) return null;

  const colors = holdColorsFor(parseGrade(grade).number);
  const palette = [colors.light, colors.dark, colors.outline, c.lime, c.white];
  const holdScale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const lift = pop.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });

  return (
    <Animated.View style={[styles.overlay, { opacity: fade }]}>
      <Pressable style={styles.fill} onPress={() => close.current()} accessibilityLabel={`${title} ${story}`}>
        <View style={styles.center}>
          {!reduce &&
            Array.from({ length: CHIPS }, (_, i) => {
              // Spread evenly round the hold, with a fixed wobble so it looks thrown, not drawn.
              const wobble = ((i * 37) % 11) / 11;
              const angle = (i / CHIPS) * Math.PI * 2 + wobble * 0.5;
              const reach = HOLD_SIZE * 0.65 + wobble * 90;
              const dx = Math.cos(angle) * reach;
              const dy = Math.sin(angle) * reach;
              const size = 9 + ((i * 5) % 4) * 4;
              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.chip,
                    {
                      width: size,
                      height: size,
                      backgroundColor: palette[i % palette.length],
                      opacity: burst.interpolate({ inputRange: [0, 0.05, 0.75, 1], outputRange: [0, 1, 1, 0] }),
                      transform: [
                        { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) },
                        // Chalk falls: the chips rise with the throw, then drop a little.
                        { translateY: burst.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, dy * 0.85, dy + 24] }) },
                        { rotate: burst.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * 160}deg`] }) },
                        { scale: burst.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }) },
                      ],
                    },
                  ]}
                />
              );
            })}
          <Animated.View style={{ transform: [{ scale: holdScale }] }}>
            <GradeHold grade={grade} size={HOLD_SIZE} tilt={-8} />
          </Animated.View>
        </View>
        <Animated.View style={[styles.words, { transform: [{ translateY: lift }] }]}>
          <Text style={styles.title} maxFontSizeMultiplier={1.2}>
            {title}
          </Text>
          <Text style={styles.story} maxFontSizeMultiplier={1.6}>
            {story}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  overlay: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: c.hero },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  center: { width: HOLD_SIZE, height: HOLD_SIZE, alignItems: 'center', justifyContent: 'center' },
  chip: { position: 'absolute', borderRadius: 3 },
  words: { alignItems: 'center', marginTop: 28 },
  title: { fontFamily: font.display, fontSize: 64, lineHeight: 72, color: c.lime, textAlign: 'center' },
  story: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: c.heroText, textAlign: 'center', marginTop: 4 },
}));
