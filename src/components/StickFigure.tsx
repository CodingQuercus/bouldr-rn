import Svg, { Circle, Polyline } from 'react-native-svg';
import { color } from '@/theme';

/** Box the climber is drawn in, traced from the original 512px logo. */
export const FIGURE_BOX = { width: 130, height: 270 };
/** Where his raised right hand ends, in FIGURE_BOX units. Handy for putting a hold in it. */
export const FIGURE_HAND = { x: 121, y: 5 };

/**
 * The climber from the logo: tall and lanky, the torso running straight into the
 * standing leg, the other leg stepping high, one arm bent and one reaching up.
 * `size` is his width; he's about twice as tall.
 */
export function StickFigure({ size = 120, ink = color.ink }: { size?: number; ink?: string }) {
  const { width, height } = FIGURE_BOX;
  return (
    <Svg width={size} height={(size * height) / width} viewBox={`0 0 ${width} ${height}`}>
      <Circle cx={72.5} cy={45.5} r={23.5} fill={ink} />
      {/* torso and standing leg in one line */}
      <Polyline points="67,68 87,263" stroke={ink} strokeWidth={21} fill="none" />
      {/* high step */}
      <Polyline points="66,152 12,146 10,208" stroke={ink} strokeWidth={16.5} fill="none" strokeLinejoin="miter" />
      {/* bent arm */}
      <Polyline points="66,84 26,90 27,50" stroke={ink} strokeWidth={14} fill="none" strokeLinejoin="miter" />
      {/* reaching arm */}
      <Polyline points="70,76 117,73 121,5" stroke={ink} strokeWidth={14} fill="none" strokeLinejoin="miter" />
    </Svg>
  );
}
