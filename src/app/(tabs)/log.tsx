import { router, useScrollToTop } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { GradeHold } from '@/components/Hold';
import { Icon, type IconName } from '@/components/Icon';
import { SendsPerMonth } from '@/components/SendsPerMonth';
import { Pyramid } from '@/components/Pyramid';
import { RouteCard } from '@/components/RouteCard';
import { EmptyState, ScreenTitle } from '@/components/Screen';
import { Segment } from '@/components/Segment';
import { formatDay, formatMonth, monthName, shiftMonth, today } from '@/lib/dates';
import type { Route } from '@/lib/db';
import { useGradeScale } from '@/lib/gradeScale';
import { tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { byRank, pyramid, useRoutes } from '@/lib/store';
import { makeStyles, useTheme } from '@/lib/theme';
import { font } from '@/theme';

type Kind = 'all' | 'year' | 'month';

/** Everything you've sent, filtered to a month, a year or all time, with a grade pyramid on top. */
export default function LogScreen() {
  const styles = useStyles();
  const { sends, ready, attemptTotal } = useRoutes();
  const { t, lang } = useI18n();
  const list = useRef<SectionList<Route>>(null);
  useScrollToTop(useRef({ scrollToTop: () => list.current?.getScrollResponder()?.scrollTo({ y: 0, animated: true }) }));
  const [kind, setKind] = useState<Kind>('all');
  // The month being looked at. Year shows the year it's in, so switching between the two keeps your place.
  const [month, setMonth] = useState(() => today().slice(0, 7));

  // A period is a prefix of sentAt: '' for all time, 'YYYY' for a year, 'YYYY-MM' for a month.
  // That way "sent in this period" is just startsWith.
  const key = kind === 'all' ? '' : month.slice(0, kind === 'year' ? 4 : 7);

  const pick = (next: Kind) => {
    // From all time there's no place to keep: start at now.
    if (kind === 'all') setMonth(today().slice(0, 7));
    setKind(next);
  };

  const isCurrent = key === '' || today().startsWith(key);
  const oldest = sends[sends.length - 1]?.sentAt ?? today();
  // The earliest period worth stepping back to is the one with the first send.
  const canPrev = kind !== 'all' && key > oldest.slice(0, key.length);

  /** Steps one period back or forward, staying between the first send and now. */
  const step = (delta: 1 | -1) => {
    const next = shiftMonth(month, kind === 'year' ? delta * 12 : delta);
    const first = oldest.slice(0, 7);
    const now = today().slice(0, 7);
    setMonth(next < first ? first : next > now ? now : next);
  };

  const inPeriod = useMemo(() => sends.filter((r) => r.sentAt!.startsWith(key)), [sends, key]);
  // The latest one if several share the grade.
  const best = useMemo(() => [...inPeriod].sort(byRank)[0], [inPeriod]);
  const { scale, show } = useGradeScale();
  const rows = useMemo(() => pyramid(inPeriod, scale), [inPeriod, scale]);

  const label = kind === 'month' ? formatMonth(`${key}-01`, lang) : kind === 'year' ? key : t.log.since(formatDay(oldest, lang));
  const inline = (k: string) => (kind === 'month' ? monthName(`${k}-01`, lang) : k);
  const periods: { value: Kind; label: string }[] = [
    { value: 'all', label: t.log.allTime },
    { value: 'year', label: t.log.year },
    { value: 'month', label: t.log.month },
  ];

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
        ref={list}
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
                <Segment label={t.log.period} options={periods} value={kind} onChange={pick} />
                <View style={styles.hero}>
                  <View style={styles.period}>
                    {kind !== 'all' && (
                      <StepButton icon="back" label={t.log.previous} disabled={!canPrev} onPress={() => step(-1)} />
                    )}
                    <Text style={styles.periodText} numberOfLines={2} maxFontSizeMultiplier={1.8}>
                      {label}
                    </Text>
                    {kind !== 'all' && (
                      <StepButton icon="chevron" label={t.log.next} disabled={isCurrent} onPress={() => step(1)} />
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
                    </View>
                    {best && (
                      <>
                        <View style={styles.split} />
                        <Pressable
                          style={({ pressed }) => [styles.half, pressed && { opacity: 0.6 }]}
                          accessibilityRole="button"
                          accessibilityLabel={t.log.hardestA11y(t.common.grade(show(best.grade)))}
                          onPress={() => router.push(`/route/${best.id}`)}
                        >
                          <GradeHold grade={best.grade} size={88} tilt={10} />
                          <Text maxFontSizeMultiplier={1.4} style={styles.heroHoldLabel}>
                            {t.log.hardest}
                          </Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                  {rows.length > 0 && (
                    <>
                      <View style={styles.divider} />
                      <Pyramid rows={rows} />
                    </>
                  )}
                </View>
                {kind !== 'month' && <SendsPerMonth sends={sends} kind={kind} year={kind === 'year' ? key : undefined} />}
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
        renderItem={({ item }) => (
          <RouteCard
            route={item}
            meta={t.log.meta(formatDay(item.sentAt!, lang), attemptTotal(item.id))}
            onPress={() => router.push(`/route/${item.id}`)}
          />
        )}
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
  heroHoldLabel: { fontFamily: font.medium, fontSize: 12, color: c.heroSoft, marginTop: 4, textAlign: 'center' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.heroLine, marginVertical: 16 },
  month: { fontFamily: font.display, fontSize: 24, color: c.text, paddingHorizontal: 20, paddingTop: 26, paddingBottom: 10 },
  nothing: { fontFamily: font.regular, fontSize: 15, color: c.textSoft, textAlign: 'center', paddingHorizontal: 32, paddingTop: 28 },
}));
