import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import Storage from 'expo-sqlite/kv-store';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { ScreenTitle } from '@/components/Screen';
import { BackupError, readBackup, summary } from '@/lib/backup';
import { daysSince, formatDay, today } from '@/lib/dates';
import { success, tick } from '@/lib/haptics';
import type { GradeScale } from '@/lib/grade';
import { useGradeScale } from '@/lib/gradeScale';
import { languageNames, useI18n, type LangPref } from '@/lib/i18n';
import { useRoutes } from '@/lib/store';
import { makeStyles, useTheme, type ThemePref } from '@/lib/theme';
import { font } from '@/theme';

const LAST_EXPORT_KEY = 'bouldr.lastExport';
/** After this many days without an export, Settings reminds you to make one. */
const BACKUP_DUE_DAYS = 30;
const VERSION = Constants.expoConfig?.version ?? '';

export default function SettingsScreen() {
  const styles = useStyles();
  const { routes, projects, sends, archived, clearAll, exportBackup, importBackup } = useRoutes();
  const [lastExport, setLastExport] = useState(() => Storage.getItemSync(LAST_EXPORT_KEY));
  const [busy, setBusy] = useState(false);
  const { t, lang, pref, systemLang, setPref } = useI18n();
  const theme = useTheme();
  const grades = useGradeScale();
  const photos = routes.filter((r) => r.image).length;
  // The log lives only on this phone, so say so when it has never been saved anywhere else.
  const backupAge = lastExport ? daysSince(lastExport) : null;
  const backupDue = routes.length > 0 && (backupAge === null || backupAge > BACKUP_DUE_DAYS);
  const dataHint = !backupDue ? t.settings.localOnly : backupAge === null ? t.settings.backupNever : t.settings.backupOld(backupAge);

  const confirmClear = () =>
    Alert.alert(t.settings.deleteAllTitle, t.settings.deleteAllBody, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.settings.deleteAllConfirm, style: 'destructive', onPress: () => clearAll() },
    ]);

  const doExport = async () => {
    setBusy(true);
    try {
      const file = await exportBackup();
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: t.settings.exportBackup });
      // The share sheet doesn't say whether the file was saved, so this is when it was last offered.
      Storage.setItemSync(LAST_EXPORT_KEY, today());
      setLastExport(today());
    } catch {
      Alert.alert(t.settings.exportFailed, t.settings.exportFailedBody);
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (picked.canceled) return;
    setBusy(true);
    try {
      const backup = await readBackup(picked.assets[0].uri);
      const info = summary(backup);
      Alert.alert(t.settings.importTitle, t.settings.importBody(info.routes, info.photos, formatDay(info.exportedOn, lang)), [
        { text: t.common.cancel, style: 'cancel', onPress: () => setBusy(false) },
        {
          text: t.settings.importConfirm,
          style: 'destructive',
          onPress: async () => {
            try {
              await importBackup(backup);
              success();
              Alert.alert(t.settings.imported, t.settings.importedBody(info.routes));
            } finally {
              setBusy(false);
            }
          },
        },
      ]);
    } catch (e) {
      setBusy(false);
      if (e instanceof BackupError && e.reason === 'tooNew') Alert.alert(t.settings.tooNew, t.settings.tooNewBody);
      else Alert.alert(t.settings.notBackup, t.settings.notBackupBody);
    }
  };

  const languages: { value: LangPref; label: string }[] = [
    { value: 'system', label: t.settings.system },
    { value: 'en', label: languageNames.en },
    { value: 'sv', label: languageNames.sv },
  ];
  const scales: { value: GradeScale; label: string }[] = [
    { value: 'font', label: t.settings.font },
    { value: 'v', label: t.settings.vScale },
  ];
  const modes: { value: ThemePref; label: string }[] = [
    { value: 'system', label: t.settings.system },
    { value: 'light', label: t.settings.light },
    { value: 'dark', label: t.settings.dark },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <ScreenTitle title={t.settings.title} />

        <Text style={[styles.section, styles.first]} accessibilityRole="header" maxFontSizeMultiplier={1.5}>{t.settings.language}</Text>
        <Segment label={t.settings.language} options={languages} value={pref} onChange={setPref} />
        {pref === 'system' && <Text style={styles.hint} maxFontSizeMultiplier={1.8}>{t.settings.systemHint(languageNames[systemLang])}</Text>}

        <Text style={styles.section} accessibilityRole="header" maxFontSizeMultiplier={1.5}>{t.settings.appearance}</Text>
        <Segment label={t.settings.appearance} options={modes} value={theme.pref} onChange={theme.setPref} />
        {theme.pref === 'system' && <Text style={styles.hint} maxFontSizeMultiplier={1.8}>{t.settings.appearanceHint}</Text>}

        <Text style={styles.section} accessibilityRole="header" maxFontSizeMultiplier={1.5}>{t.settings.grades}</Text>
        <Segment label={t.settings.grades} options={scales} value={grades.scale} onChange={grades.setScale} />
        <Text style={styles.hint} maxFontSizeMultiplier={1.8}>{t.settings.gradesHint}</Text>

        {/* What's on this phone and how to keep it: the counts say what a backup holds. */}
        <Text style={styles.section} accessibilityRole="header" maxFontSizeMultiplier={1.5}>{t.settings.yourData}</Text>
        <View style={styles.card}>
          <Row label={t.settings.projects} value={t.settings.count(projects.length)} />
          <Row label={t.settings.sends} value={t.settings.count(sends.length)} />
          {archived.length > 0 && <Row label={t.settings.archived} value={t.settings.count(archived.length)} />}
          <Row label={t.settings.photos} value={t.settings.count(photos)} />
          <Row label={t.settings.lastExport} value={lastExport ? formatDay(lastExport, lang) : t.settings.never} warn={backupDue} last />
        </View>
        <Text style={[styles.hint, backupDue && styles.hintWarn]} maxFontSizeMultiplier={1.8}>
          {dataHint}
        </Text>
        <View style={[styles.actions, { marginTop: 14 }]}>
          <Button label={t.settings.exportBackup} variant="ink" icon="export" onPress={doExport} disabled={busy || routes.length === 0} />
          <Button label={t.settings.importBackup} variant="plain" icon="import" onPress={doImport} disabled={busy} />
        </View>
        <Text style={styles.hint} maxFontSizeMultiplier={1.8}>{t.settings.backupHint}</Text>

        {/* Kept apart at the bottom, away from everything you tap often. */}
        {routes.length > 0 && (
          <View style={[styles.actions, styles.danger]}>
            <Button label={t.settings.deleteAll} variant="danger" icon="trash" onPress={confirmClear} />
          </View>
        )}

        <View style={styles.about}>
          <View style={styles.logo}>
            <Logo size={130} />
          </View>
          <Text style={styles.aboutText}>{t.settings.about}</Text>
          <Text style={styles.version}>{t.settings.version(VERSION)}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** A row of choices where one is picked, like iOS's segmented control. */
function Segment<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (active) return;
              tick();
              onChange(o.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[styles.segmentItem, active && styles.segmentActive]}
          >
            {/* Up to three choices share one row: they grow, but keep their words whole. */}
            <Text maxFontSizeMultiplier={1.5} style={[styles.segmentText, active && styles.segmentTextActive]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Row({ label, value, warn, last }: { label: string; value: string; warn?: boolean; last?: boolean }) {
  const styles = useStyles();
  return (
    // Read as one line: "Projects, 4".
    <View style={[styles.row, !last && styles.rowLine]} accessible accessibilityLabel={`${label}, ${value}`}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, warn && styles.rowWarn]}>{value}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  about: { alignItems: 'center', paddingHorizontal: 32, marginTop: 44 },
  logo: { marginBottom: 14 },
  aboutText: { fontFamily: font.regular, fontSize: 15, lineHeight: 22, color: c.textSoft, textAlign: 'center' },
  version: { fontFamily: font.medium, fontSize: 12, color: c.muted, marginTop: 8 },
  section: { fontFamily: font.display, fontSize: 22, color: c.text, paddingHorizontal: 20, marginTop: 26, marginBottom: 10 },
  first: { marginTop: 4 },
  segment: { flexDirection: 'row', backgroundColor: c.card, borderRadius: 16, marginHorizontal: 16, padding: 4, gap: 4 },
  segmentItem: { flex: 1, minHeight: 42, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: c.selected },
  segmentText: { fontFamily: font.medium, fontSize: 15, color: c.textSoft, textAlign: 'center' },
  segmentTextActive: { fontFamily: font.semibold, color: c.onSelectedAccent },
  card: { backgroundColor: c.card, borderRadius: 18, marginHorizontal: 16, paddingHorizontal: 16 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, paddingVertical: 15 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  rowLabel: { fontFamily: font.medium, fontSize: 16, color: c.text },
  rowValue: { fontFamily: font.regular, fontSize: 16, color: c.textSoft },
  rowWarn: { fontFamily: font.semibold, color: c.danger },
  hint: { fontFamily: font.regular, fontSize: 13, color: c.muted, paddingHorizontal: 20, marginTop: 8 },
  hintWarn: { color: c.text },
  danger: { marginTop: 36 },
  actions: { paddingHorizontal: 16, gap: 10 },
}));
