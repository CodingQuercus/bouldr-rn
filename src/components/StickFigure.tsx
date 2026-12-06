import Svg, { Circle, Polyline } from 'react-native-svg';
import { color } from '@/theme';

/** The climber from the logo, reaching for the next hold. */
export function StickFigure({ size = 120, ink = color.ink }: { size?: number; ink?: string }) {
  const w = 12;
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 120 156">
      <Circle cx={56} cy={26} r={15} fill={ink} />
      {/* body */}
      <Polyline points="56,40 60,100" stroke={ink} strokeWidth={w} fill="none" />
      {/* left arm bent up */}
      <Polyline points="58,56 30,58 28,34" stroke={ink} strokeWidth={w * 0.75} fill="none" strokeLinejoin="miter" />
      {/* right arm straight up */}
      <Polyline points="58,56 84,46 92,8" stroke={ink} strokeWidth={w * 0.75} fill="none" strokeLinejoin="miter" />
      {/* left leg high step */}
      <Polyline points="60,98 26,102 24,138" stroke={ink} strokeWidth={w * 0.9} fill="none" strokeLinejoin="miter" />
      {/* right leg straight */}
      <Polyline points="60,98 70,152" stroke={ink} strokeWidth={w * 0.9} fill="none" />
    </Svg>
  );
}
