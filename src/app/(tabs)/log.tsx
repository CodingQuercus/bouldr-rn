import { router } from 'expo-router';
import { useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { GradeHold } from '@/components/Hold';
import { Pyramid } from '@/components/Pyramid';
import { RouteCard } from '@/components/RouteCard';
import { EmptyState, ScreenTitle } from '@/components/Screen';
import { formatDay, formatMonth, today } from '@/lib/dates';
import type { Route } from '@/lib/db';
import { hardest } from '@/lib/grade';
import { useI18n } from '@/lib/i18n';
import { pyramid, useRoutes } from '@/lib/store';
import { color, font } from '@/theme';

/** Everything you've topped, grouped by month, with a grade pyramid on top. */
export default function LogScreen() {
  const { sends, routes, ready, attemptTotal } = useRoutes();
  const { t, lang } = useI18n();

  const sections = useMemo(() => {
    const groups: { title: string; data: Route[] }[] = [];
    for (const r of sends) {
      const title = formatMonth(r.sentAt!, lang);
      const last = groups[groups.length - 1];
      if (last?.title === title) last.data.push(r);
      else groups.push({ title, data: [r] });
    }
    return groups;
  }, [sends, lang]);

  const best = useMemo(() => hardest(sends.map((r) => r.grade)), [sends]);
  const thisMonth = useMemo(() => sends.filter((r) => r.sentAt!.slice(0, 7) === today().slice(0, 7)).length, [sends]);
  const rows = useMemo(() => pyramid(routes), [routes]);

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
              <View style={styles.hero}>
                <View style={styles.stats}>
                  <Stat value={String(sends.length)} label={t.log.sends} />
                  <Stat value={String(thisMonth)} label={t.log.thisMonth} />
                  <View style={styles.best}>
                    {best && <GradeHold grade={best} size={58} tilt={8} />}
                    <Text style={styles.statLabel}>{t.log.hardest}</Text>
                  </View>
                </View>
                <View style={styles.divider} />
                <Pyramid rows={rows} />
                <Text style={styles.caption}>{t.log.caption}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title={t.log.emptyTitle}
            body={t.log.emptyBody}
            action={<Button label={t.log.toProjects} variant="ink" onPress={() => router.navigate('/')} />}
          />
        }
        renderSectionHeader={({ section }) => <Text style={styles.month}>{section.title}</Text>}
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

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.chalk },
  hero: { marginHorizontal: 16, marginTop: 4, backgroundColor: color.ink, borderRadius: 22, padding: 20 },
  stats: { flexDirection: 'row', alignItems: 'flex-end' },
  stat: { flex: 1 },
  statValue: { fontFamily: font.display, fontSize: 44, lineHeight: 48, color: color.lime },
  statLabel: { fontFamily: font.medium, fontSize: 12, color: '#B4B4B0' },
  best: { alignItems: 'center', width: 76 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#3A3A3A', marginVertical: 16 },
  caption: { fontFamily: font.regular, fontSize: 12, color: '#8D8D8A', marginTop: 12 },
  month: { fontFamily: font.display, fontSize: 24, color: color.ink, paddingHorizontal: 20, paddingTop: 26, paddingBottom: 10 },
});
