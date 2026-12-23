import { router, useScrollToTop } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { FilterChip } from '@/components/FilterChip';
import { GradeHold } from '@/components/Hold';
import { Icon } from '@/components/Icon';
import { RouteCard } from '@/components/RouteCard';
import { EmptyState, ScreenTitle } from '@/components/Screen';
import { formatDay } from '@/lib/dates';
import type { Route } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { byRank, useRoutes } from '@/lib/store';
import { makeStyles, useTheme } from '@/lib/theme';
import { useUndoBarHeight } from '@/lib/undo';
import { useGradeScale } from '@/lib/gradeScale';
import { font } from '@/theme';

type Sort = 'newest' | 'hardest';

const SORT_KEY = 'bouldr.projectSort';

/** Start screen: the routes you're working on. */
export default function ProjectsScreen() {
  const { c } = useTheme();
  const styles = useStyles();
  const { routes, projects, archived, ready, attemptTotal, addExamples } = useRoutes();
  const [sort, setSort] = useState<Sort>(() => (Storage.getItemSync(SORT_KEY) === 'hardest' ? 'hardest' : 'newest'));
  const { t, lang } = useI18n();
  const { show } = useGradeScale();
  const list = useRef<FlatList<Route>>(null);
  useScrollToTop(list);

  const pickSort = (next: Sort) => {
    Storage.setItemSync(SORT_KEY, next);
    setSort(next);
  };

  // The New route button rises above the undo bar while it's up.
  const barHeight = useUndoBarHeight();
  const lift = useSharedValue(0);
  useEffect(() => {
    lift.value = withTiming(barHeight ? barHeight + 8 : 0, { duration: 200, easing: Easing.out(Easing.cubic) });
  }, [barHeight, lift]);
  const fabStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.value }] }));

  const sorted = useMemo(() => (sort === 'hardest' ? [...projects].sort(byRank) : projects), [projects, sort]);
  const hardest = useMemo(() => [...projects].sort(byRank)[0], [projects]);

  if (!ready) return <SafeAreaView style={styles.screen} edges={['top']} />;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        ref={list}
        data={sorted}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={{ paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          <View>
            <ScreenTitle title={t.projects.title} />
            {projects.length > 0 && hardest && (
              <View style={styles.hero}>
                {/* Two halves, each centred on its own, so they balance whatever their height. */}
                <View style={styles.half}>
                  {/* "3 projects" on one row, read as one element. The list below already runs newest to oldest. */}
                  <View style={styles.count} accessible accessibilityLabel={`${projects.length} ${t.projects.count(projects.length)}`}>
                    <Text maxFontSizeMultiplier={1.2} style={styles.heroBig}>
                      {projects.length}
                    </Text>
                    <Text maxFontSizeMultiplier={1.6} style={styles.heroLabel}>
                      {t.projects.count(projects.length)}
                    </Text>
                  </View>
                </View>
                <View style={styles.split} />
                <Pressable
                  style={({ pressed }) => [styles.half, pressed && { opacity: 0.6 }]}
                  accessibilityRole="button"
                  accessibilityLabel={t.projects.hardestA11y(t.common.grade(show(hardest.grade)))}
                  onPress={() => router.push(`/route/${hardest.id}`)}
                >
                  <GradeHold grade={hardest.grade} size={88} tilt={-10} />
                  <Text maxFontSizeMultiplier={1.4} style={styles.heroHoldLabel}>
                    {t.projects.hardest}
                  </Text>
                </Pressable>
              </View>
            )}
            {projects.length > 1 && (
              <View style={styles.sortRow}>
                <Text style={styles.sortLabel} maxFontSizeMultiplier={1.8}>
                  {t.projects.sortBy}
                </Text>
                <FilterChip label={t.projects.newest} active={sort === 'newest'} onPress={() => pickSort('newest')} />
                <FilterChip label={t.projects.hardestSort} active={sort === 'hardest'} onPress={() => pickSort('hardest')} />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title={t.projects.emptyTitle}
            body={t.projects.emptyBody}
            action={
              <View style={{ gap: 10 }}>
                <Button label={t.projects.newRoute} icon="plus" onPress={() => router.push('/new')} />
                {/* Only on a brand-new app: made-up routes would mix into a real log. */}
                {routes.length === 0 && <Button label={t.projects.tryExamples} variant="plain" onPress={() => addExamples(lang)} />}
              </View>
            }
          />
        }
        ListFooterComponent={
          archived.length > 0 ? (
            <Pressable
              onPress={() => router.push('/archived')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.archived, pressed && { opacity: 0.6 }]}
            >
              <Icon name="archive" size={18} tint={c.textSoft} />
              <Text style={styles.archivedText} maxFontSizeMultiplier={1.8}>
                {t.projects.archived}
              </Text>
              <Text style={styles.archivedCount} maxFontSizeMultiplier={1.8}>
                {archived.length}
              </Text>
              <Icon name="chevron" size={16} tint={c.muted} />
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <RouteCard
            route={item}
            meta={t.projects.meta(formatDay(item.createdAt, lang), attemptTotal(item.id))}
            onPress={() => router.push(`/route/${item.id}`)}
          />
        )}
      />
      {projects.length > 0 && (
        <Animated.View style={[styles.fab, fabStyle]}>
          <Button label={t.projects.newRoute} icon="plus" onPress={() => router.push('/new')} />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  hero: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 18,
    backgroundColor: c.hero,
    borderRadius: 22,
    paddingVertical: 18,
    paddingHorizontal: 8,
    flexDirection: 'row',
    minHeight: 132,
  },
  half: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  split: { width: StyleSheet.hairlineWidth, backgroundColor: c.heroLine },
  count: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 8 },
  heroBig: { fontFamily: font.display, fontSize: 72, lineHeight: 76, color: c.lime },
  heroLabel: { fontFamily: font.semibold, fontSize: 22, color: c.heroText },
  heroHoldLabel: { fontFamily: font.medium, fontSize: 12, color: c.heroSoft, marginTop: 4, textAlign: 'center' },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  sortLabel: { fontFamily: font.medium, fontSize: 14, color: c.textSoft, marginLeft: 4, marginRight: 2 },
  archived: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 24,
    paddingHorizontal: 16,
    minHeight: 52,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: c.line,
  },
  archivedText: { flex: 1, fontFamily: font.medium, fontSize: 15, color: c.textSoft },
  archivedCount: { fontFamily: font.medium, fontSize: 15, color: c.muted },
  fab: { position: 'absolute', right: 16, bottom: 16 },
}));
