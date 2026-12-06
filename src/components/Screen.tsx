import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { makeStyles } from '@/lib/theme';
import { font } from '@/theme';
import { HoldShape } from './Hold';
import { StickFigure } from './StickFigure';
import { holdColors } from '@/theme';

/** Big Jaro title used at the top of each tab. */
export function ScreenTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.titleRow}>
      {/* A 44 pt display title already reads at any size: it grows a little, not with body text. */}
      <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.3}>
        {title}
      </Text>
      {trailing}
    </View>
  );
}

/** Empty state with the climber from the logo reaching for a hold. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <View style={styles.scene}>
        <View style={styles.sceneHold}>
          <HoldShape size={64} colors={holdColors[3]} bolt />
        </View>
        <View style={styles.sceneHold2}>
          <HoldShape size={44} colors={holdColors[6]} bolt />
        </View>
        <StickFigure size={76} />
      </View>
      <Text style={styles.emptyTitle} maxFontSizeMultiplier={1.5}>
        {title}
      </Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {action && <View style={{ marginTop: 22, alignSelf: 'stretch' }}>{action}</View>}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  title: { flexShrink: 1, fontFamily: font.display, fontSize: 44, lineHeight: 50, color: c.text },
  empty: { alignItems: 'center', paddingHorizontal: 36, paddingTop: 24 },
  scene: { width: 200, height: 170, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 18 },
  sceneHold: { position: 'absolute', right: 28, top: -6 },
  sceneHold2: { position: 'absolute', left: 18, top: 40, transform: [{ rotate: '-18deg' }] },
  emptyTitle: { fontFamily: font.display, fontSize: 28, color: c.text, textAlign: 'center' },
  emptyBody: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: c.textSoft, textAlign: 'center', marginTop: 8 },
}));
