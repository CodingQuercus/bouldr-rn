import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';
import { useTheme } from '@/lib/theme';

export type IconName =
  | 'projects' | 'log' | 'settings' | 'plus' | 'back' | 'close'
  | 'edit' | 'trash' | 'camera' | 'image' | 'check' | 'undo' | 'minus' | 'archive' | 'chevron'
  | 'export' | 'import';

/** A small set of line icons drawn for the app, square-capped like the logo's strokes. */
export function Icon({ name, size = 24, tint, weight = 2.2 }: { name: IconName; size?: number; tint?: string; weight?: number }) {
  const { c } = useTheme();
  const p = { stroke: tint ?? c.text, strokeWidth: weight, fill: 'none', strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'projects' && <Path d="M6 3.5h12v17l-6-4.2-6 4.2z" {...p} />}
      {name === 'log' && (
        <>
          <Rect x={4} y={3.5} width={16} height={17} rx={2.5} {...p} />
          <Polyline points="8,12 11,15 16,9" {...p} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" {...p} />
          <Circle cx={16} cy={7} r={2.2} {...p} />
          <Circle cx={8} cy={17} r={2.2} {...p} />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} />}
      {name === 'minus' && <Path d="M5 12h14" {...p} />}
      {name === 'back' && <Polyline points="15,5 8,12 15,19" {...p} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...p} />}
      {name === 'edit' && <Path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" {...p} />}
      {name === 'trash' && <Path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5" {...p} />}
      {name === 'camera' && (
        <>
          <Path d="M3.5 8.5h4l1.5-2.5h6l1.5 2.5h4v11h-17z" {...p} />
          <Circle cx={12} cy={13.5} r={3.5} {...p} />
        </>
      )}
      {name === 'image' && (
        <>
          <Rect x={3.5} y={4.5} width={17} height={15} rx={2} {...p} />
          <Circle cx={9} cy={10} r={1.6} {...p} />
          <Polyline points="4,18 10,13 14,16 16.5,14 20,17" {...p} />
        </>
      )}
      {name === 'check' && <Polyline points="5,12.5 10,17 19,7" {...p} />}
      {name === 'archive' && (
        <>
          <Rect x={3.5} y={4.5} width={17} height={4.5} rx={1} {...p} />
          <Path d="M5 9v10.5h14V9M10 13h4" {...p} />
        </>
      )}
      {name === 'chevron' && <Polyline points="9,5 16,12 9,19" {...p} />}
      {name === 'export' && <Path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6.5h14V13" {...p} />}
      {name === 'import' && <Path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 13v6.5h14V13" {...p} />}
      {name === 'undo' && <Path d="M9 7L5 11l4 4M5 11h9a5 5 0 010 10h-2" {...p} />}
    </Svg>
  );
}
