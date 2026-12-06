# Full-screen photo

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
