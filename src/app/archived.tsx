import { router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { RouteCard } from '@/components/RouteCard';
import { ScreenTitle } from '@/components/Screen';
import { formatDay } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import { useRoutes } from '@/lib/store';
import { makeStyles } from '@/lib/theme';
import { font } from '@/theme';

/** Projects the gym took down before they were sent. Kept out of the way, never deleted. */
export default function ArchivedScreen() {
  const styles = useStyles();
  const { archived, attemptTotal } = useRoutes();
  const { t, lang } = useI18n();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t.route.back}
          hitSlop={6}
          style={({ pressed }) => [styles.round, pressed && { opacity: 0.6 }]}
        >
          <Icon name="back" size={20} />
        </Pressable>
      </View>
      <FlatList
        data={archived}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={{ paddingBottom: 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListHeaderComponent={
          <View style={{ marginBottom: 16 }}>
            <ScreenTitle title={t.archived.title} />
            <Text style={styles.body} maxFontSizeMultiplier={1.8}>
              {archived.length > 0 ? t.archived.body : t.archived.empty}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const tries = attemptTotal(item.id);
          const meta = [t.archived.meta(formatDay(item.archivedAt!, lang)), tries > 0 && t.attempts.count(tries)].filter(Boolean).join(' · ');
          return <RouteCard route={item} meta={meta} onPress={() => router.push(`/route/${item.id}`)} />;
        }}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  topBar: { paddingHorizontal: 16, paddingVertical: 8 },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: c.textSoft, paddingHorizontal: 20, marginTop: 4 },
}));
