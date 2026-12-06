import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { GradeHold } from '@/components/Hold';
import { Icon } from '@/components/Icon';
import { RouteCard } from '@/components/RouteCard';
import { EmptyState, ScreenTitle } from '@/components/Screen';
import { daysSince, formatDay } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import { byRank, routeTitle, useRoutes } from '@/lib/store';
import { color, font } from '@/theme';

type Sort = 'newest' | 'hardest';

/** Start screen: the problems you're working on. */
export default function ProjectsScreen() {
  const { projects, archived, ready, attemptTotal } = useRoutes();
  const [sort, setSort] = useState<Sort>('newest');
  const { t, lang } = useI18n();

  const sorted = useMemo(() => (sort === 'hardest' ? [...projects].sort(byRank) : projects), [projects, sort]);
  const hardest = useMemo(() => [...projects].sort(byRank)[0], [projects]);
  const oldest = useMemo(
    () => projects.reduce<(typeof projects)[number] | undefined>((o, r) => (!o || r.createdAt < o.createdAt ? r : o), undefined),
    [projects],
  );

  if (!ready) return <SafeAreaView style={styles.screen} edges={['top']} />;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={sorted}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={{ paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          <View>
            <ScreenTitle title={t.projects.title} />
            {projects.length > 0 && hardest && (
              <View style={styles.hero}>
                <View style={styles.heroText}>
                  <Text style={styles.heroBig}>{projects.length}</Text>
                  <Text style={styles.heroLabel}>{t.projects.inProgress(projects.length)}</Text>
                  {oldest && (
                    <Text style={styles.heroSub} numberOfLines={2}>
                      {t.projects.longest}
                      <Text style={styles.heroStrong}>{routeTitle(oldest) || oldest.grade}</Text>, {t.projects.days(daysSince(oldest.createdAt))}
                    </Text>
                  )}
                </View>
                <View style={styles.heroHold}>
                  <GradeHold grade={hardest.grade} size={104} tilt={-10} />
                  <Text style={styles.heroHoldLabel}>{t.projects.hardest}</Text>
                </View>
              </View>
            )}
            {projects.length > 1 && (
              <View style={styles.sortRow}>
                <Chip label={t.projects.newest} active={sort === 'newest'} onPress={() => setSort('newest')} />
                <Chip label={t.projects.hardestSort} active={sort === 'hardest'} onPress={() => setSort('hardest')} />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title={t.projects.emptyTitle}
            body={t.projects.emptyBody}
            action={<Button label={t.projects.newRoute} icon="plus" onPress={() => router.push('/new')} />}
          />
        }
        ListFooterComponent={
          archived.length > 0 ? (
            <Pressable
              onPress={() => router.push('/archived')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.archived, pressed && { opacity: 0.6 }]}
            >
              <Icon name="archive" size={18} tint={color.inkSoft} />
              <Text style={styles.archivedText}>{t.projects.archived}</Text>
              <Text style={styles.archivedCount}>{archived.length}</Text>
              <Icon name="chevron" size={16} tint={color.muted} />
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <RouteCard route={item} meta={[t.projects.since(formatDay(item.createdAt, lang)), attemptTotal(item.id) > 0 && t.attempts.count(attemptTotal(item.id))]
            .filter(Boolean)
            .join(' · ')} onPress={() => router.push(`/route/${item.id}`)} />
        )}
      />
      {projects.length > 0 && (
        <View style={styles.fab}>
          <Button label={t.projects.newRoute} icon="plus" onPress={() => router.push('/new')} />
        </View>
      )}
    </SafeAreaView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.chalk },
  hero: {
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 18,
    backgroundColor: color.ink,
    borderRadius: 22,
    padding: 20,
    flexDirection: 'row',
    minHeight: 132,
  },
  heroText: { flex: 1, paddingRight: 8 },
  heroBig: { fontFamily: font.display, fontSize: 56, lineHeight: 58, color: color.lime },
  heroLabel: { fontFamily: font.semibold, fontSize: 16, color: '#FFFFFF', marginTop: -2 },
  heroSub: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: '#B4B4B0', marginTop: 10 },
  heroStrong: { fontFamily: font.semibold, color: '#FFFFFF' },
  heroHold: { width: 110, alignItems: 'center', marginTop: -40, marginRight: -6 },
  heroHoldLabel: { fontFamily: font.medium, fontSize: 12, color: '#B4B4B0', marginTop: 4 },
  sortRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.card,
  },
  chipActive: { backgroundColor: color.ink, borderColor: color.ink },
  chipText: { fontFamily: font.medium, fontSize: 14, color: color.inkSoft },
  chipTextActive: { color: '#FFFFFF' },
  archived: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 24,
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: color.line,
  },
  archivedText: { flex: 1, fontFamily: font.medium, fontSize: 15, color: color.inkSoft },
  archivedCount: { fontFamily: font.medium, fontSize: 15, color: color.muted },
  fab: { position: 'absolute', right: 16, bottom: 16 },
});
