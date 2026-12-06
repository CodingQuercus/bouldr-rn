import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/Icon';
import { useGradeScale } from '@/lib/gradeScale';
import { useI18n } from '@/lib/i18n';
import { imageUri } from '@/lib/images';
import { routeTitle, useRoutes } from '@/lib/store';
import { photoViewer } from '@/theme';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
/** How far down, or how fast, a swipe has to go to close the photo. */
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 900;
/** Zooming and settling: a short ease-out that lands exactly, no overshoot. */
const SETTLE = { duration: 240, easing: Easing.out(Easing.cubic) };

/**
 * The route's photo on black, the whole picture fitted to the screen, so the holds can be
 * made out. Pinch or double-tap to zoom, drag when zoomed, swipe down to close.
 * Always dark, whatever the app's mode: it's a photo viewer.
 */
export default function PhotoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { get } = useRoutes();
  const { t } = useI18n();
  const { show } = useGradeScale();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const route = get(Number(id));
  const uri = imageUri(route?.image);
  // The photo's own shape, once loaded, for how far it can be dragged when zoomed.
  const [ratio, setRatio] = useState(4 / 3);

  // The photo as drawn at scale 1: fitted inside the screen.
  const fitW = Math.min(W, H * ratio);
  const fitH = fitW / ratio;

  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  // Set while two fingers are down: the drag picks up from wherever the pinch left the photo.
  const rebase = useSharedValue(false);
  // Drag down at scale 1 to close.
  const drop = useSharedValue(0);

  const close = () => router.back();

  /** Keeps the zoomed photo covering the screen, or centred where it's smaller. */
  const clampX = (v: number, s: number) => {
    'worklet';
    const max = Math.max(0, (fitW * s - W) / 2);
    return Math.min(max, Math.max(-max, v));
  };
  const clampY = (v: number, s: number) => {
    'worklet';
    const max = Math.max(0, (fitH * s - H) / 2);
    return Math.min(max, Math.max(-max, v));
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      startScale.value = scale.value;
      startX.value = x.value;
      startY.value = y.value;
      focalX.value = e.focalX - W / 2;
      focalY.value = e.focalY - H / 2;
    },
    onUpdate: (e) => {
      const s = Math.min(MAX_SCALE, Math.max(0.8, startScale.value * e.scale));
      // The spot that was under the fingers stays under them, and follows them as they move.
      const k = s / startScale.value;
      x.value = e.focalX - W / 2 - (focalX.value - startX.value) * k;
      y.value = e.focalY - H / 2 - (focalY.value - startY.value) * k;
      scale.value = s;
    },
    onDeactivate: () => {
      if (scale.value <= 1) {
        scale.value = withTiming(1, SETTLE);
        x.value = withTiming(0, SETTLE);
        y.value = withTiming(0, SETTLE);
      } else {
        x.value = withTiming(clampX(x.value, scale.value), SETTLE);
        y.value = withTiming(clampY(y.value, scale.value), SETTLE);
      }
    },
  });

  const pan = usePanGesture({
    onActivate: () => {
      startX.value = x.value;
      startY.value = y.value;
      rebase.value = false;
    },
    onUpdate: (e) => {
      // Two fingers is a pinch, which moves the photo itself.
      if (e.numberOfPointers > 1) {
        rebase.value = true;
        return;
      }
      if (rebase.value) {
        startX.value = x.value - e.translationX;
        startY.value = y.value - e.translationY;
        rebase.value = false;
      }
      if (scale.value > 1) {
        // From where the finger went down, so nothing is lost before the drag activates.
        x.value = startX.value + e.translationX;
        y.value = startY.value + e.translationY;
      } else {
        drop.value = Math.max(0, e.translationY);
      }
    },
    onDeactivate: (e) => {
      if (scale.value > 1) {
        x.value = withTiming(clampX(x.value, scale.value), SETTLE);
        y.value = withTiming(clampY(y.value, scale.value), SETTLE);
      } else if (drop.value > CLOSE_DISTANCE || e.velocityY > CLOSE_VELOCITY) {
        drop.value = withTiming(H, { duration: 180 });
        scheduleOnRN(close);
      } else {
        drop.value = withTiming(0, SETTLE);
      }
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    // Give up as soon as the finger moves, so a drag doesn't wait for the double-tap to time out.
    maxDistance: 12,
    onActivate: (e) => {
      if (scale.value > 1) {
        scale.value = withTiming(1, SETTLE);
        x.value = withTiming(0, SETTLE);
        y.value = withTiming(0, SETTLE);
      } else {
        // Zoom in on the tapped spot.
        const s = DOUBLE_TAP_SCALE;
        scale.value = withTiming(s, SETTLE);
        x.value = withTiming(clampX((W / 2 - e.x) * (s - 1), s), SETTLE);
        y.value = withTiming(clampY((H / 2 - e.y) * (s - 1), s), SETTLE);
      }
    },
  });

  // Pinch and drag come first; a double-tap only counts when neither started. The other way
  // round, lifting two pinching fingers read as two taps and zoomed straight back out.
  const gesture = useExclusiveGestures(useSimultaneousGestures(pinch, pan), doubleTap);

  const photoStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value + drop.value }, { scale: scale.value * (1 - Math.min(drop.value, 400) / 2000) }],
  }));
  // The black fades as the photo is pulled down, showing the route underneath.
  const backdropStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(drop.value / 400, 0.8) }));

  const label = route ? t.photo.label(routeTitle(route) || t.common.grade(show(route.grade) || '?')) : '';

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />
      {uri && (
        <GestureDetector gesture={gesture}>
          <View style={StyleSheet.absoluteFill}>
            <Animated.View style={[StyleSheet.absoluteFill, photoStyle]}>
              <Image
                source={uri}
                style={StyleSheet.absoluteFill}
                contentFit="contain"
                accessible
                accessibilityLabel={label}
                onLoad={(e) => {
                  const { width, height } = e.source;
                  if (width && height) setRatio(width / height);
                }}
              />
            </Animated.View>
          </View>
        </GestureDetector>
      )}
      <Pressable
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel={t.photo.close}
        hitSlop={8}
        style={({ pressed }) => [styles.close, { top: insets.top + 8 }, pressed && { opacity: 0.6 }]}
      >
        <Icon name="close" size={22} tint={photoViewer.icon} weight={2.6} />
      </Pressable>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { backgroundColor: photoViewer.backdrop },
  close: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: photoViewer.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
