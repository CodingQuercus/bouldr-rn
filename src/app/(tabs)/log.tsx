import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { FilterChip } from '@/components/FilterChip';
import { GradeHold } from '@/components/Hold';
import { Icon, type IconName } from '@/components/Icon';
import { Progress } from '@/components/Progress';
import { Pyramid } from '@/components/Pyramid';
import { RouteCard } from '@/components/RouteCard';
import { EmptyState, ScreenTitle } from '@/components/Screen';
import { formatDay, formatMonth, monthName, today } from '@/lib/dates';
import type { Route } from '@/lib/db';
import { hardest } from '@/lib/grade';
import { useGradeScale } from '@/lib/gradeScale';
import { tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { pyramid, useRoutes } from '@/lib/store';
import { makeStyles, useTheme } from '@/lib/theme';
import { font } from '@/theme';

type Kind = 'all' | 'year' | 'month';

/**
 * A period is a prefix of sentAt: '' for all time, 'YYYY' for a year, 'YYYY-MM' for a month.
 * That way "sent in this period" is just startsWith.
 */
function currentKey(kind: Kind): string {
  return kind === 'all' ? '' : today().slice(0, kind === 'year' ? 4 : 7);
}

function shiftKey(kind: Kind, key: string, delta: number): string {
  if (kind === 'year') return String(Number(key) + delta);
  if (kind === 'month') {
    const [y, m] = key.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return key;
}

/** Everything you've sent, filtered to a month, a year or all time, with a grade pyramid on top. */
export default function LogScreen() {
  const styles = useStyles();
  const { sends, projects, ready, attemptTotal } = useRoutes();
  const { t, lang } = useI18n();
  const [kind, setKind] = useState<Kind>('all');
  const [key, setKey] = useState('');

  const pick = (next: Kind) => {
    setKind(next);
    setKey(currentKey(next));
  };

  const isCurrent = key === '' || today().startsWith(key);
  const oldest = sends[sends.length - 1]?.sentAt ?? today();
  // The earliest period worth stepping back to is the one with the first send.
  const canPrev = kind !== 'all' && key > oldest.slice(0, key.length);

  const inPeriod = useMemo(() => sends.filter((r) => r.sentAt!.startsWith(key)), [sends, key]);
  const best = useMemo(() => hardest(inPeriod.map((r) => r.grade)), [inPeriod]);
  // Open projects are only drawn when the period is still going.
  const { scale, show } = useGradeScale();
  const rows = useMemo(() => pyramid(isCurrent ? [...inPeriod, ...projects] : inPeriod, scale), [inPeriod, projects, isCurrent, scale]);

  const label = kind === 'month' ? formatMonth(`${key}-01`, lang) : kind === 'year' ? key : t.log.since(formatDay(oldest, lang));
  const inline = (k: string) => (kind === 'month' ? monthName(`${k}-01`, lang) : k);

  // Only a month or a year compares itself with the one before; each send shows its own Flash badge.
  const sub = canPrev ? t.log.compare(inPeriod.length - sends.filter((r) => r.sentAt!.startsWith(shiftKey(kind, key, -1))).length, inline(shiftKey(kind, key, -1)), kind === 'month') : '';

  const sections = useMemo(() => {
    const groups: { title: string; data: Route[] }[] = [];
    for (const r of inPeriod) {
      const title = formatMonth(r.sentAt!, lang);
      const last = groups[groups.length - 1];
      if (last?.title === title) last.data.push(r);
      else groups.push({ title, data: [r] });
    }
    return groups;
  }, [inPeriod, lang]);

  // The big number jumps a little when the period changes.
  const bump = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    bump.setValue(0.7);
    Animated.spring(bump, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [key, bump]);

  if (!ready) return <SafeAreaView style={styles.screen} edges={['top']} />;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(r) => String(r.id)}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          <View>
            <ScreenTitle title={t.log.title} />
            {sends.length > 0 && (
              <>
                <View style={styles.filters}>
                  <FilterChip label={t.log.allTime} active={kind === 'all'} onPress={() => pick('all')} />
                  <FilterChip label={t.log.year} active={kind === 'year'} onPress={() => pick('year')} />
                  <FilterChip label={t.log.month} active={kind === 'month'} onPress={() => pick('month')} />
                </View>
                <View style={styles.hero}>
                  <View style={styles.period}>
                    {kind !== 'all' && (
                      <StepButton icon="back" label={t.log.previous} disabled={!canPrev} onPress={() => setKey(shiftKey(kind, key, -1))} />
                    )}
                    <Text style={styles.periodText} numberOfLines={2} maxFontSizeMultiplier={1.8}>
                      {label}
                    </Text>
                    {kind !== 'all' && (
                      <StepButton icon="chevron" label={t.log.next} disabled={isCurrent} onPress={() => setKey(shiftKey(kind, key, 1))} />
                    )}
                  </View>
                  {/* Two halves, each centred on its own, so they balance whatever their height. */}
                  <View style={styles.halves}>
                    <View style={styles.half}>
                      {/* "7 sends" on one row, and one element for VoiceOver. */}
                      <View style={styles.count} accessible accessibilityLabel={`${inPeriod.length} ${t.log.sends(inPeriod.length)}`}>
                        <Animated.Text maxFontSizeMultiplier={1.2} style={[styles.big, { transform: [{ scale: bump }] }]}>
                          {inPeriod.length}
                        </Animated.Text>
                        <Text maxFontSizeMultiplier={1.6} style={styles.bigLabel}>
                          {t.log.sends(inPeriod.length)}
                        </Text>
                      </View>
                      {!!sub && (
                        <Text style={styles.sub} maxFontSizeMultiplier={1.8}>
                          {sub}
                        </Text>
                      )}
                    </View>
                    {best && (
                      <>
                        <View style={styles.split} />
                        <View style={styles.half} accessible accessibilityLabel={t.log.hardestA11y(t.common.grade(show(best)))}>
                          <GradeHold grade={best} size={88} tilt={10} />
                          <Text maxFontSizeMultiplier={1.4} style={styles.heroHoldLabel}>
                            {t.log.hardest}
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                  {rows.length > 0 && (
                    <>
                      <View style={styles.divider} />
                      <Pyramid rows={rows} />
                      {isCurrent && projects.length > 0 && (
                        <Text style={styles.caption} maxFontSizeMultiplier={1.8}>
                          {t.log.caption}
                        </Text>
                      )}
                    </>
                  )}
                </View>
                {kind !== 'month' && <Progress sends={sends} kind={kind} year={kind === 'year' ? key : undefined} />}
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          sends.length === 0 ? (
            <EmptyState
              title={t.log.emptyTitle}
              body={t.log.emptyBody}
              action={<Button label={t.log.toProjects} variant="ink" onPress={() => router.navigate('/')} />}
            />
          ) : (
            <Text style={styles.nothing}>{t.log.nothingIn(inline(key), kind === 'month')}</Text>
          )
        }
        renderSectionHeader={({ section }) =>
          // A single month already names itself in the card above.
          kind === 'month' ? (
            <View style={{ height: 20 }} />
          ) : (
            <Text style={styles.month} accessibilityRole="header" maxFontSizeMultiplier={1.5}>
              {section.title}
            </Text>
          )
        }
        renderItem={({ item }) => {
          const tries = attemptTotal(item.id);
          const extra = tries === 1 ? t.attempts.flash : tries > 1 ? t.attempts.count(tries) : null;
          const meta = [t.log.sent(formatDay(item.sentAt!, lang)), extra].filter(Boolean).join(' · ');
          return <RouteCard route={item} meta={meta} onPress={() => router.push(`/route/${item.id}`)} />;
        }}
      />
    </SafeAreaView>
  );
}

function StepButton({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => {
        tick();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={({ pressed }) => [styles.step, disabled && { opacity: 0.25 }, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} size={14} tint={c.heroText} weight={2.8} />
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginTop: 6 },
  hero: { marginHorizontal: 16, marginTop: 18, backgroundColor: c.hero, borderRadius: 22, padding: 20 },
  period: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  halves: { flexDirection: 'row', minHeight: 116, marginHorizontal: -12 },
  half: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  split: { width: StyleSheet.hairlineWidth, backgroundColor: c.heroLine },
  periodText: { fontFamily: font.semibold, fontSize: 14, color: c.heroText, flexShrink: 1 },
  step: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.heroStep, alignItems: 'center', justifyContent: 'center' },
  count: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 8 },
  big: { fontFamily: font.display, fontSize: 72, lineHeight: 76, color: c.lime },
  bigLabel: { fontFamily: font.semibold, fontSize: 22, color: c.heroText },
  sub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: c.heroSoft, marginTop: 4, textAlign: 'center' },
  heroHoldLabel: { fontFamily: font.medium, fontSize: 12, color: c.heroSoft, marginTop: 4, textAlign: 'center' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.heroLine, marginVertical: 16 },
  caption: { fontFamily: font.regular, fontSize: 12, color: c.heroCaption, marginTop: 12 },
  month: { fontFamily: font.display, fontSize: 24, color: c.text, paddingHorizontal: 20, paddingTop: 26, paddingBottom: 10 },
  nothing: { fontFamily: font.regular, fontSize: 15, color: c.textSoft, textAlign: 'center', paddingHorizontal: 32, paddingTop: 28 },
}));
