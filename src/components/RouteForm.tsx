import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { usePreventRemove } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { today } from '@/lib/dates';
import type { RouteEdit } from '@/lib/db';
import { buildGrade, fontToV, gradeLetters, gradeNumbers, parseGrade, vGrades, vToFont, type GradeLetter, type VGrade } from '@/lib/grade';
import { useGradeScale } from '@/lib/gradeScale';
import { tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { imageUri, storeImage } from '@/lib/images';
import { makeStyles, useTheme } from '@/lib/theme';
import { font } from '@/theme';
import { DateField } from './DateField';
import { GradeHold } from './Hold';
import { Icon, type IconName } from './Icon';

type Photo = { kind: 'stored'; name: string } | { kind: 'picked'; uri: string } | null;

export type FormValues = { grade: string; name: string; notes: string; image: string | null };

type Props = {
  title: string;
  initial?: RouteEdit;
  /** The earliest day the send can be moved to, if there are sessions before it. */
  sentMin?: string;
  onCancel: () => void;
  /** Renders the footer; `submit` validates, stores a new photo and hands back the input. */
  footer: (submit: (then: (input: RouteEdit) => Promise<void> | void) => void) => ReactNode;
};

/**
 * The form behind New route and Edit. Grade first since that's all a
 * route needs; name, notes and photo are optional extras.
 */
export function RouteForm({ title, initial, sentMin, onCancel, footer }: Props) {
  const { c } = useTheme();
  const styles = useStyles();
  const { t } = useI18n();
  const { scale } = useGradeScale();
  const start = parseGrade(initial?.grade ?? '');
  const [number, setNumber] = useState<number | null>(start.number);
  const [letter, setLetter] = useState<GradeLetter | null>(start.letter);
  const [plus, setPlus] = useState(start.plus);
  const [name, setName] = useState(initial?.name ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [photo, setPhoto] = useState<Photo>(initial?.image ? { kind: 'stored', name: initial.image } : null);
  const [sentAt, setSentAt] = useState(initial?.sentAt ?? null);
  const [gradeError, setGradeError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const grade = buildGrade({ number, letter, plus });

  // Leaving with changes (Cancel, or swiping the sheet down) asks first. Nothing changed: it just closes.
  const photoName = photo?.kind === 'stored' ? photo.name : photo?.kind === 'picked' ? photo.uri : null;
  const changed =
    grade !== (initial?.grade ?? '') ||
    name !== (initial?.name ?? '') ||
    notes !== (initial?.notes ?? '') ||
    sentAt !== (initial?.sentAt ?? null) ||
    photoName !== (initial?.image ?? null);
  // Saving and Discard both turn the guard off in the same handler that lets the screen go.
  const allowLeave = usePreventRemove(changed && !saving && !leaving, ({ repeat }) => {
    Alert.alert(initial ? t.form.discardChanges : t.form.discardNew, undefined, [
      { text: t.form.keepEditing, style: 'cancel' },
      {
        text: t.form.discard,
        style: 'destructive',
        onPress: () => {
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  // In V mode a V grade is picked and its Font grade stored. An untouched grade stays as it was.
  const pickV = (v: VGrade) => {
    const f = parseGrade(vToFont(v));
    tick();
    setNumber(f.number);
    setLetter(f.letter);
    setPlus(f.plus);
    setGradeError(false);
  };
  const activeV = number == null ? null : fontToV(grade);
  const photoUri = photo?.kind === 'stored' ? imageUri(photo.name) : photo?.uri ?? null;

  const pick = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(t.form.noCameraTitle, t.form.noCameraBody);
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [4, 3] };
      const result =
        source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled && result.assets[0]) setPhoto({ kind: 'picked', uri: result.assets[0].uri });
    } catch {
      Alert.alert(
        source === 'camera' ? t.form.cameraUnavailableTitle : t.form.libraryErrorTitle,
        source === 'camera' ? t.form.cameraUnavailableBody : t.form.libraryErrorBody,
      );
    }
  };

  const submit = (then: (input: RouteEdit) => Promise<void> | void) => {
    if (number == null) {
      setGradeError(true);
      AccessibilityInfo.announceForAccessibility(t.form.gradeError);
      return;
    }
    if (saving) return;
    setSaving(true);
    // Saving closes the form on purpose, so it skips the discard question.
    allowLeave();
    (async () => {
      try {
        let image: string | null = null;
        if (photo?.kind === 'stored') image = photo.name;
        if (photo?.kind === 'picked') image = await storeImage(photo.uri);
        await then({ grade, name, notes, image, sentAt });
      } catch {
        Alert.alert(t.form.saveErrorTitle, t.form.saveErrorBody);
        setSaving(false);
      }
    })();
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={12} accessibilityRole="button" style={styles.headerSide}>
          <Text style={styles.cancel} maxFontSizeMultiplier={1.5}>
            {t.common.cancel}
          </Text>
        </Pressable>
        <Text style={styles.headerTitle} accessibilityRole="header" maxFontSizeMultiplier={1.5}>
          {title}
        </Text>
        <View style={styles.headerSide} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.preview}>
            <GradeHold grade={grade} size={112} tilt={-6} />
          </View>

          <Label text={t.form.grade} />
          {scale === 'v' ? (
            <View style={styles.vGrid}>
              {vGrades.map((v) => {
                const active = v === activeV;
                return (
                  <Pressable
                    key={v}
                    onPress={() => pickV(v)}
                    accessibilityRole="button"
                    accessibilityLabel={t.common.grade(v)}
                    accessibilityState={{ selected: active }}
                    style={[styles.numberKey, activeV != null && !active && { opacity: 0.35 }, active && styles.numberActive]}
                  >
                    <GradeHold grade={vToFont(v)} size={48} />
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <>
              <View style={styles.numbers}>
                {gradeNumbers.map((n) => {
                  const active = n === number;
                  return (
                    <Pressable
                      key={n}
                      onPress={() => {
                        tick();
                        setNumber(n);
                        setGradeError(false);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t.common.grade(String(n))}
                      accessibilityState={{ selected: active }}
                      style={[styles.numberKey, number != null && !active && { opacity: 0.35 }, active && styles.numberActive]}
                    >
                      <GradeHold grade={String(n)} size={48} />
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.letters}>
                {gradeLetters.map((l) => (
                  <Key key={l} label={l} active={letter === l} onPress={() => (tick(), setLetter(letter === l ? null : l))} />
                ))}
                <View style={{ width: 8 }} />
                <Key label="+" active={plus} onPress={() => (tick(), setPlus(!plus))} />
              </View>
            </>
          )}
          {gradeError && <Text style={styles.error}>{t.form.gradeError}</Text>}

          {sentAt && <DateField label={t.form.sent} value={sentAt} min={sentMin} max={today()} onChange={setSentAt} />}

          <Label text={t.form.name} optional={t.form.optional} />
          <TextInput
            value={name}
            onChangeText={setName}
            accessibilityLabel={t.form.name}
            placeholder={t.form.namePlaceholder}
            placeholderTextColor={c.muted}
            style={styles.input}
            returnKeyType="next"
          />

          <Label text={t.form.notes} optional={t.form.optional} />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            accessibilityLabel={t.form.notes}
            placeholder={t.form.notesPlaceholder}
            placeholderTextColor={c.muted}
            style={[styles.input, styles.notes]}
            multiline
            textAlignVertical="top"
          />

          <Label text={t.form.photo} optional={t.form.optional} />
          {photoUri ? (
            <View>
              <Image source={photoUri} style={styles.photo} contentFit="cover" />
              <View style={styles.photoActions}>
                <SmallAction icon="image" label={t.form.changePhoto} onPress={() => pick('library')} />
                <SmallAction icon="camera" label={t.form.retake} onPress={() => pick('camera')} />
                <SmallAction icon="trash" label={t.form.remove} danger onPress={() => setPhoto(null)} />
              </View>
            </View>
          ) : (
            <View style={styles.photoPick}>
              <PhotoButton icon="camera" label={t.form.takePhoto} onPress={() => pick('camera')} />
              <PhotoButton icon="image" label={t.form.choosePhoto} onPress={() => pick('library')} />
            </View>
          )}
        </ScrollView>
        <View style={styles.footer}>{footer(submit)}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Label({ text, optional }: { text: string; optional?: string }) {
  const styles = useStyles();
  return (
    <Text style={styles.label} maxFontSizeMultiplier={1.8}>
      {text}
      {optional && <Text style={styles.optional}>  {optional}</Text>}
    </Text>
  );
}

function Key({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.key, active && styles.keyActive]}
    >
      <Text style={[styles.keyText, active && styles.keyTextActive]}>{label}</Text>
    </Pressable>
  );
}

function PhotoButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.photoButton, pressed && { opacity: 0.7 }]} accessibilityRole="button">
      <Icon name={icon} size={22} />
      <Text style={styles.photoButtonText}>{label}</Text>
    </Pressable>
  );
}

function SmallAction({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  const { c } = useTheme();
  const styles = useStyles();
  const tint = danger ? c.danger : c.text;
  return (
    <Pressable onPress={onPress} style={styles.smallAction} hitSlop={6} accessibilityRole="button">
      <Icon name={icon} size={18} tint={tint} />
      <Text style={[styles.smallActionText, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  // Equal sides keep the title centred whatever size Cancel is.
  headerSide: { flex: 1, alignItems: 'flex-start' },
  cancel: { fontFamily: font.medium, fontSize: 16, color: c.textSoft },
  headerTitle: { fontFamily: font.display, fontSize: 24, color: c.text },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  preview: { alignItems: 'center', paddingVertical: 10 },
  label: { fontFamily: font.semibold, fontSize: 14, color: c.text, marginTop: 22, marginBottom: 8 },
  optional: { fontFamily: font.regular, color: c.muted },
  numbers: { flexDirection: 'row', justifyContent: 'space-between' },
  vGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  numberKey: { padding: 2, borderRadius: 14 },
  numberActive: { transform: [{ scale: 1.12 }] },
  letters: { flexDirection: 'row', gap: 8, marginTop: 12 },
  key: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: c.card,
    borderWidth: 1.5,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyActive: { backgroundColor: c.selected, borderColor: c.selected },
  keyText: { fontFamily: font.grade, fontSize: 19, color: c.text },
  keyTextActive: { color: c.onSelectedAccent },
  error: { fontFamily: font.medium, fontSize: 13, color: c.danger, marginTop: 8 },
  input: {
    backgroundColor: c.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: font.regular,
    fontSize: 16,
    color: c.text,
  },
  notes: { minHeight: 96 },
  photoPick: { flexDirection: 'row', gap: 10 },
  photoButton: {
    flex: 1,
    minHeight: 84,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: c.dash,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoButtonText: { fontFamily: font.medium, fontSize: 14, color: c.text },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, backgroundColor: c.line },
  photoActions: { flexDirection: 'row', gap: 18, marginTop: 10 },
  smallAction: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallActionText: { fontFamily: font.medium, fontSize: 14 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
    backgroundColor: c.bg,
    gap: 4,
  },
}));
