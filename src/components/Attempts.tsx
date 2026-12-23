import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatShort, today } from '@/lib/dates';
import { parseGrade } from '@/lib/grade';
import { tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import type { Session } from '@/lib/store';
import { makeStyles, useTheme } from '@/lib/theme';
import { font, holdColorsFor } from '@/theme';
import { Icon, type IconName } from './Icon';

const MAX_BARS = 8;
const BAR_HEIGHT = 64;

type Props = {
  grade: string;
  sessions: Session[];
  sent: boolean;
  /** Days from added to sent, for the line under the total. */
  sentAfter?: number;
  /** Still a project you're working on: shows the counter for today. */
  active: boolean;
  onAdd: () => void;
  onRemove: () => void;
};

/**
 * Attempts on a route: a counter for today's session while it's a project,
 * and one bar per session in the grade's colours.
 */
export function Attempts({ grade, sessions, sent, sentAfter = 0, active, onAdd, onRemove }: Props) {
  const { c } = useTheme();
  const styles = useStyles();
  const { t, lang } = useI18n();
  const colors = holdColorsFor(parseGrade(grade).number);
  const total = sessions.reduce((sum, s) => sum + s.count, 0);
  const day = today();
  const todayCount = sessions.find((s) => s.day === day)?.count ?? 0;

  // The total jumps a little when an attempt is added.
  const bump = useRef(new Animated.Value(1)).current;
  const previous = useRef(total);
  useEffect(() => {
    if (total > previous.current) {
      bump.setValue(1.3);
      Animated.spring(bump, { toValue: 1, friction: 4, tension: 180, useNativeDriver: true }).start();
    }
    previous.current = total;
  }, [total, bump]);

  // VoiceOver stays on the + or − button, so say the new count out loud.
  const lastToday = useRef(todayCount);
  useEffect(() => {
    if (todayCount !== lastToday.current) AccessibilityInfo.announceForAccessibility(`${t.attempts.today}: ${t.attempts.count(todayCount)}`);
    lastToday.current = todayCount;
  }, [todayCount, t]);

  if (!active && total === 0) return null;

  const shown = sessions.slice(-MAX_BARS);
  const peak = Math.max(...shown.map((s) => s.count), 1);
  const flash = sent && total === 1;

  return (
    <View style={styles.card}>
      {/* Summary first, then today's counter, in reach without scrolling, and the bars as evidence. */}
      <Text style={styles.label} maxFontSizeMultiplier={1.8}>
        {t.attempts.title}
      </Text>
      <View
        style={styles.totalRow}
        accessible
        accessibilityLabel={[t.attempts.count(total), total > 0 && t.attempts.sessions(sessions.length)].filter(Boolean).join(' ')}
      >
        <Animated.Text maxFontSizeMultiplier={1.3} style={[styles.total, { transform: [{ scale: bump }] }]}>
          {total}
        </Animated.Text>
        {total > 0 && (
          <Text style={styles.sessions} maxFontSizeMultiplier={1.8}>
            {t.attempts.sessions(sessions.length)}
          </Text>
        )}
      </View>

      {sent && (
        <View style={styles.sentRow}>
          {flash && (
            <View style={styles.flash}>
              <Text style={styles.flashText} maxFontSizeMultiplier={1.5}>
                {t.attempts.flash}
              </Text>
            </View>
          )}
          <Text style={styles.sentText} maxFontSizeMultiplier={1.8}>{flash ? t.attempts.flashHint : t.attempts.sentOn(total, sentAfter)}</Text>
        </View>
      )}

      {active && (
        <View style={styles.todayRow}>
          <View style={{ flex: 1 }}>
            {/* Shares the row with the counter, so it stops growing at 1.8× to keep words whole. */}
            <Text style={styles.todayTitle} maxFontSizeMultiplier={1.8}>
              {t.attempts.today}
            </Text>
            <Text style={styles.todayHint} maxFontSizeMultiplier={1.8}>
              {t.attempts.todayHint}
            </Text>
          </View>
          <StepButton
            icon="minus"
            label={t.attempts.remove}
            disabled={todayCount === 0}
            onPress={() => {
              tick();
              onRemove();
            }}
          />
          <Text maxFontSizeMultiplier={1.5} style={styles.todayCount} accessibilityLabel={`${t.attempts.today}: ${t.attempts.count(todayCount)}`}>
            {todayCount}
          </Text>
          <StepButton
            icon="plus"
            label={t.attempts.add}
            fill={c.lime}
            onPress={() => {
              tick();
              onAdd();
            }}
          />
        </View>
      )}

      {total === 0 ? (
        <Text style={styles.empty}>{t.attempts.empty}</Text>
      ) : (
        <View style={styles.chart} accessible accessibilityLabel={`${t.attempts.perSession}: ${shown.map((s) => `${formatShort(s.day, lang)} ${t.attempts.count(s.count)}`).join(', ')}`}>
          {shown.map((s) => {
            const isToday = s.day === day;
            return (
              <View key={s.day} style={styles.column}>
                {/* The columns are narrow; VoiceOver reads the whole chart from its label instead. */}
                <Text maxFontSizeMultiplier={1.3} style={styles.barValue}>
                  {s.count}
                </Text>
                {/* Drawn like a hold: contrasting outline, light body, darker facet on top. */}
                <View style={[styles.bar, { height: Math.max(14, (s.count / peak) * BAR_HEIGHT), backgroundColor: colors.outline }]}>
                  <View style={[styles.barBody, { backgroundColor: colors.light }]}>
                    <View style={[styles.facet, { backgroundColor: colors.dark }]} />
                  </View>
                </View>
                <Text maxFontSizeMultiplier={1.1} style={[styles.barDay, isToday && styles.barToday]} numberOfLines={1}>
                  {isToday ? t.attempts.today : formatShort(s.day, lang)}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

/** Round sticker button for the counter: ink outline and a hard shadow it sinks into. */
function StepButton({ icon, label, onPress, disabled, fill }: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  fill?: string;
}) {
  const { c } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={6}
      style={[styles.stepWrap, disabled && { opacity: 0.3 }]}
    >
      {({ pressed }) => (
        <View>
          <View style={[styles.stepShadow, fill ? { backgroundColor: c.stickerShadow } : null]} />
          <View style={[styles.step, fill ? { backgroundColor: fill, borderColor: c.ink } : null, pressed && { transform: [{ translateX: 3 }, { translateY: 3 }] }]}>
            <Icon name={icon} size={20} weight={3} tint={fill ? c.ink : c.text} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.card, borderRadius: 18, padding: 16, marginTop: 20 },
  label: { fontFamily: font.semibold, fontSize: 14, color: c.muted },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
  total: { fontFamily: font.display, fontSize: 48, lineHeight: 54, color: c.text },
  sessions: { fontFamily: font.medium, fontSize: 14, color: c.textSoft },
  todayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
  },
  todayTitle: { fontFamily: font.semibold, fontSize: 16, color: c.text },
  todayHint: { fontFamily: font.regular, fontSize: 13, color: c.muted, marginTop: 2 },
  // Inter, not Jaro: Jaro's zero reads as a solid block.
  todayCount: { fontFamily: font.grade, fontSize: 24, color: c.text, minWidth: 32, textAlign: 'center' },
  stepWrap: { paddingRight: 3, paddingBottom: 3 },
  stepShadow: { position: 'absolute', left: 3, top: 3, right: -3, bottom: -3, borderRadius: 23, backgroundColor: c.raisedShadow },
  step: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2.5,
    borderColor: c.raisedLine,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4 },
  flash: { backgroundColor: c.lime, borderWidth: 2, borderColor: c.ink, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  flashText: { fontFamily: font.display, fontSize: 16, color: c.ink },
  sentText: { fontFamily: font.medium, fontSize: 14, color: c.textSoft, flexShrink: 1 },
  empty: { fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: c.textSoft, marginTop: 10 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, marginTop: 16 },
  column: { width: 36, alignItems: 'center' },
  barValue: { fontFamily: font.grade, fontSize: 11, color: c.textSoft, marginBottom: 4 },
  bar: { width: 24, borderRadius: 8, padding: 3 },
  barBody: { flex: 1, borderRadius: 5, overflow: 'hidden' },
  facet: { height: '38%' },
  barDay: { fontFamily: font.medium, fontSize: 10, color: c.muted, marginTop: 6 },
  barToday: { fontFamily: font.semibold, color: c.text },
}));
