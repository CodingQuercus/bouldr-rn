import { Image } from 'expo-image';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import type { Route } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { imageUri } from '@/lib/images';
import { routeNoteBody, routeTitle } from '@/lib/store';
import { makeStyles } from '@/lib/theme';
import { font } from '@/theme';
import { GradeHold } from './Hold';

const MAX_SCALE = 1.8;

/** One route in a list: the grade hold leads, a photo only shows up if there is one. */
export function RouteCard({ route, meta, onPress }: { route: Route; meta: string; onPress: () => void }) {
  const styles = useStyles();
  const { t } = useI18n();
  const title = routeTitle(route);
  const body = routeNoteBody(route).split('\n')[0];
  const uri = imageUri(route.image);
  // With large text one line holds a word or two, so let the title and note wrap. The column
  // sits between the hold and the photo, so text stops growing at 1.8× to keep words whole.
  const lines = useWindowDimensions().fontScale > 1.4 ? 3 : 1;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]} accessibilityRole="button">
      <GradeHold grade={route.grade} size={58} />
      <View style={styles.text}>
        <Text style={[styles.title, !title && styles.untitled]} numberOfLines={lines} maxFontSizeMultiplier={MAX_SCALE}>
          {title || t.common.untitled}
        </Text>
        {!!body && (
          <Text style={styles.body} numberOfLines={lines} maxFontSizeMultiplier={MAX_SCALE}>
            {body}
          </Text>
        )}
        <Text style={styles.meta} maxFontSizeMultiplier={MAX_SCALE}>
          {meta}
        </Text>
      </View>
      {uri && <Image source={uri} style={styles.thumb} contentFit="cover" transition={150} />}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: c.card,
    borderRadius: 18,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 14,
    marginHorizontal: 16,
  },
  pressed: { transform: [{ scale: 0.985 }], backgroundColor: c.cardPressed },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: font.semibold, fontSize: 16, color: c.text },
  untitled: { color: c.muted },
  body: { fontFamily: font.regular, fontSize: 14, color: c.textSoft },
  meta: { fontFamily: font.medium, fontSize: 12, color: c.muted, marginTop: 2 },
  thumb: { width: 56, height: 56, borderRadius: 12, backgroundColor: c.line },
}));
