import { Text, View } from 'react-native';
import type { PyramidRow } from '@/lib/store';
import { makeStyles, useTheme } from '@/lib/theme';
import { font, holdColorsFor } from '@/theme';
import { HoldShape, shapeFor } from './Hold';

/**
 * Grade pyramid built from holds: one hold per route,
 * solid for sends, dashed outline for open projects.
 */
export function Pyramid({ rows, ink, size = 22 }: { rows: PyramidRow[]; ink?: string; size?: number }) {
  const { c } = useTheme();
  const styles = useStyles();
  ink ??= c.heroText;
  return (
    <View style={styles.wrap}>
      {rows.map((row) => {
        const colors = holdColorsFor(row.number);
        const shape = shapeFor(row.number);
        return (
          <View key={row.number} style={styles.row}>
            <Text style={[styles.label, { color: ink }]}>{row.number}</Text>
            <View style={styles.holds}>
              {Array.from({ length: row.sent }, (_, i) => (
                <HoldShape key={`s${i}`} size={size} colors={colors} shape={shape} stroke={10} />
              ))}
              {Array.from({ length: row.projects }, (_, i) => (
                <HoldShape key={`p${i}`} size={size} colors={colors} shape={shape} ghost stroke={10} ghostColor={row.number === 8 ? c.heroGhost : undefined} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  label: { fontFamily: font.display, fontSize: 18, width: 22 },
  holds: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, flex: 1 },
}));
