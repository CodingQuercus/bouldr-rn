# Full-screen photo

**Status: done** in `src/app/photo/[id].tsx`, opened as a transparent modal so
the route shows through while the photo is pulled down. Uses gesture-handler
3's hook API (`usePinchGesture`, `usePanGesture`, `useTapGesture`). Tried in
the iOS simulator; Android not tried yet.

Two things learned building it:

- Pinch and drag go before double-tap. With double-tap first, two pinching
  fingers that spread evenly never move their midpoint, so lifting them read
  as a double-tap and zoomed straight back out.
- The drag uses the distance from where the finger went down, not the sum of
  small steps, and the double-tap gives up after 12 points of movement, so a
  drag doesn't lose its start waiting for it.

## Why

The main reason to have a photo is to see which holds are on the route. On
the route screen it's cropped to a 4:3 card, too small to make out the holds.

## How

- Tapping the photo on the route screen opens a full-screen modal route,
  `photo/[id]`, on a black background with the whole photo fitted to the screen.
- Pinch to zoom, double-tap to zoom in and out, and drag around when zoomed.
- Swipe down to close, plus a close button for accessibility.
- Needs `react-native-gesture-handler` and `react-native-reanimated`. A
  ScrollView with `maximumZoomScale` only zooms on iOS.

## Open questions

- None yet.

## Done when

- Zoom, pan and swipe-to-close work on iOS and Android.
- The status bar is light while the photo is open.
- VoiceOver reads the close button and the photo's route name.
