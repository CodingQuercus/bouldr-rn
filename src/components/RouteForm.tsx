import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState, type ReactNode } from 'react';
import {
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
import type { RouteInput } from '@/lib/db';
import { buildGrade, gradeLetters, gradeNumbers, parseGrade, type GradeLetter } from '@/lib/grade';
import { tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { imageUri, storeImage } from '@/lib/images';
import { color, font } from '@/theme';
import { GradeHold } from './Hold';
import { Icon, type IconName } from './Icon';

type Photo = { kind: 'stored'; name: string } | { kind: 'picked'; uri: string } | null;

export type FormValues = { grade: string; name: string; notes: string; image: string | null };

type Props = {
  title: string;
  initial?: FormValues;
  onCancel: () => void;
  /** Renders the footer; `submit` validates, stores a new photo and hands back the input. */
  footer: (submit: (then: (input: RouteInput) => Promise<void> | void) => void) => ReactNode;
};

/**
 * The form behind New route and Edit. Grade first since that's all a
 * route needs; name, notes and photo are optional extras.
 */
export function RouteForm({ title, initial, onCancel, footer }: Props) {
  const { t } = useI18n();
  const start = parseGrade(initial?.grade ?? '');
  const [number, setNumber] = useState<number | null>(start.number);
  const [letter, setLetter] = useState<GradeLetter | null>(start.letter);
  const [plus, setPlus] = useState(start.plus);
  const [name, setName] = useState(initial?.name ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [photo, setPhoto] = useState<Photo>(initial?.image ? { kind: 'stored', name: initial.image } : null);
  const [gradeError, setGradeError] = useState(false);
  const [saving, setSaving] = useState(false);

  const grade = buildGrade({ number, letter, plus });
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

  const submit = (then: (input: RouteInput) => Promise<void> | void) => {
    if (number == null) {
      setGradeError(true);
      return;
    }
    if (saving) return;
    setSaving(true);
    (async () => {
      try {
        let image: string | null = null;
        if (photo?.kind === 'stored') image = photo.name;
        if (photo?.kind === 'picked') image = await storeImage(photo.uri);
        await then({ grade, name, notes, image });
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
          <Text style={styles.cancel}>{t.common.cancel}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={styles.headerSide} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.preview}>
            <GradeHold grade={grade} size={112} tilt={-6} />
          </View>

          <Label text={t.form.grade} />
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
          {gradeError && <Text style={styles.error}>{t.form.gradeError}</Text>}

          <Label text={t.form.name} optional={t.form.optional} />
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t.form.namePlaceholder}
            placeholderTextColor={color.muted}
            style={styles.input}
            returnKeyType="next"
          />

          <Label text={t.form.notes} optional={t.form.optional} />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder={t.form.notesPlaceholder}
            placeholderTextColor={color.muted}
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
  return (
    <Text style={styles.label}>
      {text}
      {optional && <Text style={styles.optional}>  {optional}</Text>}
    </Text>
  );
}

function Key({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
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
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.photoButton, pressed && { opacity: 0.7 }]} accessibilityRole="button">
      <Icon name={icon} size={22} />
      <Text style={styles.photoButtonText}>{label}</Text>
    </Pressable>
  );
}

function SmallAction({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  const tint = danger ? color.danger : color.ink;
  return (
    <Pressable onPress={onPress} style={styles.smallAction} hitSlop={6} accessibilityRole="button">
      <Icon name={icon} size={18} tint={tint} />
      <Text style={[styles.smallActionText, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.chalk },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerSide: { width: 70 },
  cancel: { fontFamily: font.medium, fontSize: 16, color: color.inkSoft },
  headerTitle: { fontFamily: font.display, fontSize: 24, color: color.ink },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  preview: { alignItems: 'center', paddingVertical: 10 },
  label: { fontFamily: font.semibold, fontSize: 14, color: color.ink, marginTop: 22, marginBottom: 8 },
  optional: { fontFamily: font.regular, color: color.muted },
  numbers: { flexDirection: 'row', justifyContent: 'space-between' },
  numberKey: { padding: 2, borderRadius: 14 },
  numberActive: { transform: [{ scale: 1.12 }] },
  letters: { flexDirection: 'row', gap: 8, marginTop: 12 },
  key: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: color.card,
    borderWidth: 1.5,
    borderColor: color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyActive: { backgroundColor: color.ink, borderColor: color.ink },
  keyText: { fontFamily: font.grade, fontSize: 19, color: color.ink },
  keyTextActive: { color: color.lime },
  error: { fontFamily: font.medium, fontSize: 13, color: color.danger, marginTop: 8 },
  input: {
    backgroundColor: color.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: font.regular,
    fontSize: 16,
    color: color.ink,
  },
  notes: { minHeight: 96 },
  photoPick: { flexDirection: 'row', gap: 10 },
  photoButton: {
    flex: 1,
    height: 84,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#C9C9C5',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoButtonText: { fontFamily: font.medium, fontSize: 14, color: color.ink },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, backgroundColor: color.line },
  photoActions: { flexDirection: 'row', gap: 18, marginTop: 10 },
  smallAction: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallActionText: { fontFamily: font.medium, fontSize: 14 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.line,
    backgroundColor: color.chalk,
    gap: 4,
  },
});
