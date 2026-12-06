import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Ellipse, Polygon } from 'react-native-svg';
import { parseGrade } from '@/lib/grade';
import { useGradeScale } from '@/lib/gradeScale';
import { useI18n } from '@/lib/i18n';
import { makeStyles } from '@/lib/theme';
import { font, holdBolt, holdColorsFor, type HoldColors } from '@/theme';

type Pt = [number, number];
type Shape = { outline: Pt[]; facet: Pt[] };

/**
 * Hand-drawn hold silhouettes in a 100×100 box, in the style of the logo:
 * a faceted outline plus a darker facet over the top part.
 * Every grade number gets its own shape, so grades are told apart by
 * colour and by silhouette.
 */
const shapes: Shape[] = [
  {
    outline: [[30, 8], [70, 8], [92, 30], [92, 68], [70, 92], [30, 92], [8, 68], [8, 30]],
    facet: [[30, 8], [70, 8], [92, 30], [92, 52], [48, 40], [8, 44], [8, 30]],
  },
  {
    outline: [[10, 20], [58, 6], [92, 34], [86, 74], [56, 94], [20, 84], [6, 54]],
    facet: [[10, 20], [58, 6], [92, 34], [89, 54], [50, 46], [8, 37]],
  },
  {
    outline: [[14, 30], [46, 8], [82, 16], [94, 48], [84, 80], [50, 94], [16, 82], [6, 52]],
    facet: [[14, 30], [46, 8], [82, 16], [94, 48], [56, 44], [6, 52]],
  },
  {
    outline: [[8, 40], [24, 18], [62, 10], [92, 26], [94, 58], [72, 86], [34, 90], [10, 70]],
    facet: [[8, 40], [24, 18], [62, 10], [92, 26], [93, 42], [50, 50], [9, 55]],
  },
  {
    outline: [[20, 14], [56, 6], [86, 22], [94, 56], [78, 88], [40, 94], [10, 76], [6, 42]],
    facet: [[20, 14], [56, 6], [86, 22], [90, 39], [52, 42], [8, 59], [6, 42]],
  },
  {
    outline: [[16, 10], [60, 10], [90, 32], [88, 70], [60, 90], [36, 96], [30, 80], [10, 66], [6, 34]],
    facet: [[16, 10], [60, 10], [90, 32], [89, 51], [46, 46], [8, 50], [6, 34]],
  },
];

const pts = (p: Pt[]) => p.map(([x, y]) => `${x},${y}`).join(' ');

export function shapeFor(number: number | null | undefined): Shape {
  if (number == null) return shapes[0];
  return shapes[(number - 3 + shapes.length) % shapes.length];
}

type HoldShapeProps = {
  size: number;
  colors: HoldColors;
  shape?: Shape;
  /** Bolt hole in the middle, as on a real hold. Off when a grade sits on top. */
  bolt?: boolean;
  /** Outline only, for routes that are still projects in the pyramid. */
  ghost?: boolean;
  stroke?: number;
  /** Dash colour for ghost holds; defaults to the hold's light tone. */
  ghostColor?: string;
};

export function HoldShape({ size, colors, shape = shapes[0], bolt, ghost, stroke = 7, ghostColor }: HoldShapeProps) {
  return (
    <Svg width={size} height={size} viewBox="-6 -6 112 112">
      <Polygon
        points={pts(shape.outline)}
        fill={ghost ? 'transparent' : colors.light}
        stroke={ghost ? ghostColor ?? colors.light : colors.outline}
        strokeWidth={ghost ? stroke * 0.8 : stroke}
        strokeLinejoin="miter"
        strokeDasharray={ghost ? '10 8' : undefined}
      />
      {!ghost && <Polygon points={pts(shape.facet)} fill={colors.dark} />}
      {!ghost && (
        // Redraw the outline over the facet so the facet doesn't eat into it.
        <Polygon points={pts(shape.outline)} fill="none" stroke={colors.outline} strokeWidth={stroke} strokeLinejoin="miter" />
      )}
      {bolt && !ghost && (
        <>
          <Ellipse cx={50} cy={54} rx={17} ry={11} fill={holdBolt.rim} />
          <Ellipse cx={50} cy={53} rx={12} ry={7} fill={holdBolt.shine} />
        </>
      )}
    </Svg>
  );
}

type GradeHoldProps = {
  grade: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  /** Tilt like a hold bolted to the wall at an angle. */
  tilt?: number;
};

/** The grade printed on a hold in the grade's colours. How a route is recognised everywhere. */
export function GradeHold({ grade, size = 56, style, tilt = 0 }: GradeHoldProps) {
  const styles = useStyles();
  const { t } = useI18n();
  const { show } = useGradeScale();
  // Colour and shape come from the stored Font grade, so a route looks the same in either scale.
  const { number } = parseGrade(grade);
  const colors = holdColorsFor(number);
  const label = show(grade) || '?';
  const fontSize = size * (label.length >= 3 ? 0.3 : label.length === 2 ? 0.36 : 0.44);
  return (
    <View style={[{ width: size, height: size }, style]} accessible accessibilityLabel={t.common.grade(label)}>
      <View style={[StyleSheet.absoluteFill, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null]}>
        <HoldShape size={size} colors={colors} shape={shapeFor(number)} stroke={size < 40 ? 9 : 7} />
      </View>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <OutlinedLabel text={label} fontSize={fontSize} marginTop={size * 0.04} />
      </View>
    </View>
  );
}

// Points on a circle around the glyphs. Big labels need more of them or the outline steps.
const ring = (n: number) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI), Math.sin((i / n) * 2 * Math.PI)]);
const RING_SMALL = ring(8);
const RING_LARGE = ring(16);

/**
 * White grade label with an ink outline, like a sticker. The outline is what makes white
 * readable on every hold colour, the yellow and lime ones included: the contrast is white
 * against ink, not white against the hold. React Native has no text stroke, so the outline
 * is ink copies of the label nudged out in a circle.
 */
function OutlinedLabel({ text, fontSize, marginTop }: { text: string; fontSize: number; marginTop: number }) {
  const styles = useStyles();
  const w = Math.max(1, fontSize * 0.07);
  const base = [styles.label, { fontSize, lineHeight: fontSize * 1.15 }];
  return (
    <View style={{ marginTop }}>
      {(w > 2 ? RING_LARGE : RING_SMALL).map(([x, y], i) => (
        <Text key={i} allowFontScaling={false} style={[base, styles.ink, { transform: [{ translateX: x * w }, { translateY: y * w }] }]}>
          {text}
        </Text>
      ))}
      <Text allowFontScaling={false} style={[base, styles.white]}>
        {text}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.grade, letterSpacing: -0.5 },
  ink: { position: 'absolute', left: 0, top: 0, right: 0, color: c.ink },
  white: { color: c.white },
}));
