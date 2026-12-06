import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Attempts } from '@/components/Attempts';
import { Button } from '@/components/Button';
import { GradeHold } from '@/components/Hold';
import { Icon, type IconName } from '@/components/Icon';
import { SendMoment } from '@/components/SendMoment';
import { daysBetween, daysSince, formatDay } from '@/lib/dates';
import { success, tick } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { imageUri } from '@/lib/images';
import { routeNoteBody, routeTitle, useRoutes } from '@/lib/store';
import { makeStyles, useTheme } from '@/lib/theme';
import { useUndo } from '@/lib/undo';
import { useGradeScale } from '@/lib/gradeScale';
import { font } from '@/theme';

/**
 * One route. The thing you do here is mark it as sent; edit and delete sit in the top bar.
 * A project the gym took down can be archived, which tidies it out of the projects list.
 */
export default function RouteDetailScreen() {
  const { c } = useTheme();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get, setSent, setArchived, remove, restore, purge, sessions, attemptTotal, logAttempt } = useRoutes();
  const undo = useUndo();
  const { show } = useGradeScale();
  // After a delete the route is gone from the store while this screen is still sliding away:
  // keep drawing the last one we had instead of a blank screen.
  const found = get(Number(id));
  const last = useRef(found);
  if (found) last.current = found;
  const route = found ?? last.current;
  const bounce = useRef(new Animated.Value(1)).current;
  const [moment, setMoment] = useState(false);
  const { t, lang } = useI18n();

  if (!route) return <SafeAreaView style={styles.screen} />;

  const title = routeTitle(route);
  const body = routeNoteBody(route);
  const uri = imageUri(route.image);
  const archived = !route.sentAt && !!route.archivedAt;
  // An archived project stops counting days on the day it was taken down.
  const days = archived ? daysBetween(route.createdAt, route.archivedAt!) : daysSince(route.createdAt);

  const sentAfter = route.sentAt ? daysBetween(route.createdAt, route.sentAt) : 0;

  // Sending gets its moment; as that fades, the hold here bounces as if it landed.
  const top = async () => {
    await setSent(route.id, true);
    success();
    setMoment(true);
  };
  const landed = () => {
    setMoment(false);
    bounce.setValue(0.6);
    Animated.spring(bounce, { toValue: 1, friction: 3, tension: 140, useNativeDriver: true }).start();
  };

  // No "are you sure?": the route goes, and the bar at the bottom brings it back.
  const deleteRoute = () => {
    const id = route.id;
    router.back();
    remove(id);
    undo.show(t.undo.deleted, () => restore(id), () => purge(id));
  };

  // Archiving tidies the route out of the projects list, so go back to the list it left.
  const archiveRoute = () => {
    const id = route.id;
    tick();
    router.back();
    setArchived(id, true);
    undo.show(t.undo.archived, () => setArchived(id, false));
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <RoundButton icon="back" label={t.route.back} onPress={() => router.back()} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <RoundButton icon="edit" label={t.route.edit} onPress={() => router.push(`/edit/${route.id}`)} />
          <RoundButton icon="trash" label={t.common.delete} onPress={deleteRoute} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {uri ? (
          <View style={styles.photoWrap}>
            <Pressable
              onPress={() => router.push(`/photo/${route.id}`)}
              accessibilityRole="imagebutton"
              accessibilityLabel={t.photo.label(title || t.common.grade(show(route.grade) || '?'))}
              accessibilityHint={t.photo.open}
              style={({ pressed }) => pressed && { opacity: 0.85 }}
            >
              <Image source={uri} style={styles.photo} contentFit="cover" transition={200} />
            </Pressable>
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
              {/* It sits on the hold's panel, which has a fixed height: grows like a button, no more. */}
              <Text style={styles.addPhotoText} maxFontSizeMultiplier={1.5}>
                {t.route.addPhoto}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.info, uri && { paddingTop: 44 }]}>
          <Text style={[styles.title, !title && { color: c.muted }]} accessibilityRole="header" maxFontSizeMultiplier={1.6}>
            {title || t.common.untitled}
          </Text>
          <View style={styles.chips}>
            {route.sentAt ? (
              <Chip text={t.route.sent(formatDay(route.sentAt, lang))} icon="check" strong />
            ) : archived ? (
              <>
                <Chip text={t.route.archived(formatDay(route.archivedAt!, lang))} icon="archive" />
                <Chip text={t.route.projectFor(days)} />
              </>
            ) : (
              <Chip text={days === 0 ? t.route.projectToday : t.route.projectFor(days)} />
            )}
            <Chip text={t.route.added(formatDay(route.createdAt, lang))} />
          </View>
          <Attempts
            grade={route.grade}
            sessions={sessions(route.id)}
            sent={!!route.sentAt}
            sentAfter={sentAfter}
            active={!route.sentAt && !archived}
            onAdd={() => logAttempt(route.id, 1)}
            onRemove={() => logAttempt(route.id, -1)}
          />
          {!!body && (
            <View style={styles.notes}>
              <Text style={styles.notesLabel} maxFontSizeMultiplier={1.8}>
                {t.route.notes}
              </Text>
              <Text style={styles.notesText}>{body}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        {route.sentAt ? (
          <Button label={t.route.moveBack} icon="undo" variant="plain" onPress={() => setSent(route.id, false)} />
        ) : archived ? (
          <Button label={t.route.moveBack} icon="undo" variant="plain" onPress={() => setArchived(route.id, false)} />
        ) : (
          <>
            <Button label={t.route.markSent} icon="check" onPress={top} />
            <Pressable
              onPress={archiveRoute}
              accessibilityRole="button"
              hitSlop={4}
              style={({ pressed }) => [styles.archive, pressed && { opacity: 0.5 }]}
            >
              <Icon name="archive" size={16} tint={c.textSoft} />
              {/* The bottom bar doesn't scroll, so its text only grows as much as the button's. */}
              <Text style={styles.archiveText} maxFontSizeMultiplier={1.5}>
                {t.route.archive}
              </Text>
            </Pressable>
          </>
        )}
      </View>
      {moment && <SendMoment grade={route.grade} attempts={attemptTotal(route.id)} days={sentAfter} onDone={landed} />}
    </SafeAreaView>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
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

function Chip({ text, icon, strong }: { text: string; icon?: IconName; strong?: boolean }) {
  const { c } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.chip, strong && styles.chipStrong]}>
      {icon && <Icon name={icon} size={14} tint={strong ? c.onSelectedAccent : c.textSoft} weight={strong ? 3 : 2.4} />}
      <Text maxFontSizeMultiplier={1.8} style={[styles.chipText, strong && styles.chipTextStrong]}>
        {text}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  round: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoWrap: { marginHorizontal: 16, marginTop: 4 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 24, backgroundColor: c.line },
  photoHold: { position: 'absolute', left: 14, bottom: -40 },
  panel: {
    backgroundColor: c.hero,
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
    backgroundColor: c.glass,
    paddingHorizontal: 12,
    minHeight: 34,
    paddingVertical: 6,
    borderRadius: 17,
  },
  addPhotoText: { fontFamily: font.medium, fontSize: 13, color: c.text },
  info: { paddingHorizontal: 20, paddingTop: 20 },
  title: { fontFamily: font.bold, fontSize: 26, lineHeight: 32, color: c.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 30,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: c.card,
  },
  chipStrong: { backgroundColor: c.selected },
  chipText: { fontFamily: font.medium, fontSize: 13, color: c.textSoft },
  chipTextStrong: { color: c.onSelected },
  notes: { backgroundColor: c.card, borderRadius: 18, padding: 16, marginTop: 20 },
  notesLabel: { fontFamily: font.semibold, fontSize: 14, color: c.muted, marginBottom: 6 },
  notesText: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: c.text },
  archive: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, marginTop: 4 },
  archiveText: { fontFamily: font.medium, fontSize: 14, color: c.textSoft },
  bottom: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line },
}));
