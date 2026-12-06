import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { Alert, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Attempts } from '@/components/Attempts';
import { Button } from '@/components/Button';
import { GradeHold } from '@/components/Hold';
import { Icon, type IconName } from '@/components/Icon';
import { daysSince, formatDay } from '@/lib/dates';
import { success } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { imageUri } from '@/lib/images';
import { routeNoteBody, routeTitle, useRoutes } from '@/lib/store';
import { color, font } from '@/theme';

/** One route. The thing you do here is mark it as topped; edit and delete sit in the top bar. */
export default function RouteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get, setSent, remove, sessions, logAttempt } = useRoutes();
  const route = get(Number(id));
  const bounce = useRef(new Animated.Value(1)).current;
  const { t, lang } = useI18n();

  if (!route) return <SafeAreaView style={styles.screen} />;

  const title = routeTitle(route);
  const body = routeNoteBody(route);
  const uri = imageUri(route.image);
  const days = daysSince(route.createdAt);

  const top = async () => {
    await setSent(route.id, true);
    success();
    bounce.setValue(0.6);
    Animated.spring(bounce, { toValue: 1, friction: 3, tension: 140, useNativeDriver: true }).start();
  };

  const confirmDelete = () =>
    Alert.alert(t.route.deleteTitle, t.route.deleteBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          router.back();
          remove(route.id);
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <RoundButton icon="back" label={t.route.back} onPress={() => router.back()} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <RoundButton icon="edit" label={t.route.edit} onPress={() => router.push(`/edit/${route.id}`)} />
          <RoundButton icon="trash" label={t.common.delete} onPress={confirmDelete} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {uri ? (
          <View style={styles.photoWrap}>
            <Image source={uri} style={styles.photo} contentFit="cover" transition={200} />
            <Animated.View style={[styles.photoHold, { transform: [{ scale: bounce }] }]}>
              <GradeHold grade={route.grade} size={100} tilt={-8} />
            </Animated.View>
          </View>
        ) : (
          <View style={styles.panel}>
            <Animated.View style={{ transform: [{ scale: bounce }] }}>
              <GradeHold grade={route.grade} size={150} tilt={-8} />
            </Animated.View>
            <Pressable style={styles.addPhoto} onPress={() => router.push(`/edit/${route.id}`)} accessibilityRole="button">
              <Icon name="camera" size={16} />
              <Text style={styles.addPhotoText}>{t.route.addPhoto}</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.info, uri && { paddingTop: 44 }]}>
          <Text style={[styles.title, !title && { color: color.muted }]}>{title || t.common.untitled}</Text>
          <View style={styles.chips}>
            {route.sentAt ? (
              <Chip text={t.route.sent(formatDay(route.sentAt, lang))} strong />
            ) : (
              <Chip text={days === 0 ? t.route.projectToday : t.route.projectFor(days)} />
            )}
            <Chip text={t.route.added(formatDay(route.createdAt, lang))} />
          </View>
          <Attempts
            grade={route.grade}
            sessions={sessions(route.id)}
            sent={!!route.sentAt}
            onAdd={() => logAttempt(route.id, 1)}
            onRemove={() => logAttempt(route.id, -1)}
          />
          {!!body && (
            <View style={styles.notes}>
              <Text style={styles.notesLabel}>{t.route.notes}</Text>
              <Text style={styles.notesText}>{body}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        {route.sentAt ? (
          <Button label={t.route.moveBack} icon="undo" variant="plain" onPress={() => setSent(route.id, false)} />
        ) : (
          <Button label={t.route.markSent} icon="check" onPress={top} />
        )}
      </View>
    </SafeAreaView>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.round, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

function Chip({ text, strong }: { text: string; strong?: boolean }) {
  return (
    <View style={[styles.chip, strong && styles.chipStrong]}>
      {strong && <Icon name="check" size={14} tint={color.lime} weight={3} />}
      <Text style={[styles.chipText, strong && styles.chipTextStrong]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.chalk },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoWrap: { marginHorizontal: 16, marginTop: 4 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 24, backgroundColor: color.line },
  photoHold: { position: 'absolute', left: 14, bottom: -40 },
  panel: {
    backgroundColor: color.ink,
    marginHorizontal: 16,
    marginTop: 4,
    borderRadius: 24,
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhoto: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
  },
  addPhotoText: { fontFamily: font.medium, fontSize: 13, color: color.ink },
  info: { paddingHorizontal: 20, paddingTop: 20 },
  title: { fontFamily: font.bold, fontSize: 26, lineHeight: 32, color: color.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: color.card,
  },
  chipStrong: { backgroundColor: color.ink },
  chipText: { fontFamily: font.medium, fontSize: 13, color: color.inkSoft },
  chipTextStrong: { color: '#FFFFFF' },
  notes: { backgroundColor: color.card, borderRadius: 18, padding: 16, marginTop: 20 },
  notesLabel: { fontFamily: font.semibold, fontSize: 14, color: color.muted, marginBottom: 6 },
  notesText: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: color.ink },
  bottom: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
});
