import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { color, font } from '@/theme';
import { HoldShape } from './Hold';
import { StickFigure } from './StickFigure';
import { holdColors } from '@/theme';

/** Big Jaro title used at the top of each tab. */
export function ScreenTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <View style={styles.titleRow}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {trailing}
    </View>
  );
}

/** Empty state with the climber from the logo reaching for a hold. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.scene}>
        <View style={styles.sceneHold}>
          <HoldShape size={64} colors={holdColors[3]} bolt />
        </View>
        <View style={styles.sceneHold2}>
          <HoldShape size={44} colors={holdColors[6]} bolt />
        </View>
        <StickFigure size={104} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {action && <View style={{ marginTop: 22, alignSelf: 'stretch' }}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  title: { fontFamily: font.display, fontSize: 44, lineHeight: 50, color: color.ink },
  empty: { alignItems: 'center', paddingHorizontal: 36, paddingTop: 24 },
  scene: { width: 200, height: 170, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 18 },
  sceneHold: { position: 'absolute', right: 12, top: -14 },
  sceneHold2: { position: 'absolute', left: 18, top: 40, transform: [{ rotate: '-18deg' }] },
  emptyTitle: { fontFamily: font.display, fontSize: 28, color: color.ink, textAlign: 'center' },
  emptyBody: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.inkSoft, textAlign: 'center', marginTop: 8 },
});
