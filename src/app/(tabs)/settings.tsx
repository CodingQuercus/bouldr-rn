import { Image } from 'expo-image';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { ScreenTitle } from '@/components/Screen';
import { tick } from '@/lib/haptics';
import { languageNames, useI18n, type LangPref } from '@/lib/i18n';
import { useRoutes } from '@/lib/store';
import { color, font } from '@/theme';

export default function SettingsScreen() {
  const { routes, projects, sends, archived, clearAll, addExamples } = useRoutes();
  const { t, lang, pref, systemLang, setPref } = useI18n();
  const photos = routes.filter((r) => r.image).length;

  const confirmClear = () =>
    Alert.alert(t.settings.deleteAllTitle, t.settings.deleteAllBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.settings.deleteAllConfirm, style: 'destructive', onPress: () => clearAll() },
    ]);

  const options: { value: LangPref; label: string }[] = [
    { value: 'system', label: t.settings.system },
    { value: 'en', label: languageNames.en },
    { value: 'sv', label: languageNames.sv },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <ScreenTitle title={t.settings.title} />

        <View style={styles.about}>
          <Image source={require('../../../assets/logo.png')} style={styles.logo} contentFit="contain" />
          <Text style={styles.aboutText}>{t.settings.about}</Text>
          <Text style={styles.version}>{t.settings.version('2.0')}</Text>
        </View>

        <Text style={styles.section}>{t.settings.language}</Text>
        <View style={styles.segment} accessibilityRole="radiogroup">
          {options.map((o) => {
            const active = pref === o.value;
            return (
              <Pressable
                key={o.value}
                onPress={() => {
                  if (active) return;
                  tick();
                  setPref(o.value);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                style={[styles.segmentItem, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {pref === 'system' && <Text style={styles.hint}>{t.settings.systemHint(languageNames[systemLang])}</Text>}

        <Text style={styles.section}>{t.settings.yourData}</Text>
        <View style={styles.card}>
          <Row label={t.settings.projects} value={t.settings.count(projects.length)} />
          <Row label={t.settings.sends} value={t.settings.count(sends.length)} />
          {archived.length > 0 && <Row label={t.settings.archived} value={t.settings.count(archived.length)} />}
          <Row label={t.settings.photos} value={t.settings.count(photos)} last />
        </View>
        <Text style={styles.hint}>{t.settings.localOnly}</Text>

        <Text style={styles.section}>{t.settings.demo}</Text>
        <View style={styles.actions}>
          <Button
            label={t.settings.addExamples}
            variant="ink"
            onPress={async () => {
              const n = await addExamples(lang);
              Alert.alert(t.settings.examplesAdded, t.settings.examplesAddedBody(n));
            }}
          />
          <Button label={t.settings.deleteAll} variant="danger" icon="trash" onPress={confirmClear} disabled={routes.length === 0} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.chalk },
  about: { alignItems: 'center', paddingHorizontal: 32, paddingBottom: 8 },
  logo: { width: 190, height: 190 },
  aboutText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: color.inkSoft, textAlign: 'center' },
  version: { fontFamily: font.medium, fontSize: 12, color: color.muted, marginTop: 8 },
  section: { fontFamily: font.display, fontSize: 22, color: color.ink, paddingHorizontal: 20, marginTop: 26, marginBottom: 10 },
  segment: { flexDirection: 'row', backgroundColor: color.card, borderRadius: 16, marginHorizontal: 16, padding: 4, gap: 4 },
  segmentItem: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: color.ink },
  segmentText: { fontFamily: font.medium, fontSize: 15, color: color.inkSoft },
  segmentTextActive: { fontFamily: font.semibold, color: color.lime },
  card: { backgroundColor: color.card, borderRadius: 18, marginHorizontal: 16, paddingHorizontal: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
  rowLabel: { fontFamily: font.medium, fontSize: 16, color: color.ink },
  rowValue: { fontFamily: font.regular, fontSize: 16, color: color.inkSoft },
  hint: { fontFamily: font.regular, fontSize: 13, color: color.muted, paddingHorizontal: 20, marginTop: 8 },
  actions: { paddingHorizontal: 16, gap: 10 },
});
