import { Text, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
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
  const { t } = useI18n();
  ink ??= c.heroText;
  // V labels run to three characters (V10), and Jaro's V reads as a U, so they use the hold font.
  const vLabels = rows.some((r) => r.label.startsWith('V'));
  const labelWidth = vLabels ? 40 : 22;
  return (
    <View style={styles.wrap}>
      {rows.map((row) => {
        const colors = holdColorsFor(row.colorNumber);
        const shape = shapeFor(row.colorNumber);
        return (
          // Each row is read out as one line: "Grade 6: 3 sent, 1 project".
          <View key={row.label} style={styles.row} accessible accessibilityLabel={t.log.pyramidRow(t.common.grade(row.label), row.sent, row.projects)}>
            {/* The label column has a fixed width to line the holds up, so it only grows a little with large text. */}
            <Text maxFontSizeMultiplier={1.2} style={[styles.label, vLabels && styles.vLabel, { color: ink, width: labelWidth }]}>
              {row.label}
            </Text>
            <View style={styles.holds}>
              {Array.from({ length: row.sent }, (_, i) => (
                <HoldShape key={`s${i}`} size={size} colors={colors} shape={shape} stroke={10} />
              ))}
              {Array.from({ length: row.projects }, (_, i) => (
                <HoldShape key={`p${i}`} size={size} colors={colors} shape={shape} ghost stroke={10} ghostColor={row.colorNumber === 8 ? c.heroGhost : undefined} />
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
  label: { fontFamily: font.display, fontSize: 18 },
  vLabel: { fontFamily: font.grade, fontSize: 15, letterSpacing: -0.3 },
  holds: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, flex: 1 },
}));
