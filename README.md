# BouldR

A bouldering log for iOS and Android, built with Expo and React Native.

Save the routes you're working on, mark them as sent, and watch your
grade pyramid fill up. A grade is all a route needs. Name, notes and a photo
are optional.

<p>
  <img src="docs/screenshots/1-projects.png" width="16%" alt="Projects">
  <img src="docs/screenshots/2-log.png" width="16%" alt="Log">
  <img src="docs/screenshots/3-route.png" width="16%" alt="Route">
  <img src="docs/screenshots/4-form.png" width="16%" alt="Edit route">
  <img src="docs/screenshots/5-settings.png" width="16%" alt="Settings">
  <img src="docs/screenshots/6-dark.png" width="16%" alt="Projects in dark mode">
</p>

## Design

The visual language comes from the BouldR logo: faceted climbing holds in two
tones with a contrasting outline, a black stick figure, the Jaro wordmark and
a chalk-grey background.

- **Grades are holds.** Each grade number (3–8) gets its own hold colour and
  silhouette, so you can tell routes apart by colour and shape, the way taped
  grades work at a gym.
- **Font or V-scale.** Grades are shown in Font (6B) or the V-scale (V4),
  set in Settings and V by default on phones set to the US or Canada.
  Routes are always saved in Font, so switching changes nothing stored, and
  a hold keeps its colour in both.
- **Grade pyramid from holds.** In the log, every send is a small hold in
  its grade's row. Projects stay in the Projects tab. The log can be
  filtered to a month or a year and stepped back through time, with the
  card's big hold showing the hardest send of that period. There's no
  "fewer than last month": a quiet month isn't something to be told off for.
- **Sends per month.** Under the pyramid, one bar per month with the number
  of sends, so you can see how steadily you climb. The bars count; the
  pyramid shows the grades.
- **Attempts per project.** A route counts your goes, one session per day.
  The route screen has a counter for today and a bar per session, drawn
  like the holds. Sending counts as an attempt, so a first-try send shows
  up as a **Flash**. Logged a send late? Edit the route to change the day, and
  that day's attempts move with it.
- **A moment when you send.** Mark as sent and the hold pops up with chalk
  flying off it, with the story under it: "Sent! On attempt 36 after 30
  days". The story stays on the route afterwards. Calmer with Reduce Motion.
- **Archive.** When the gym takes down a route you never sent, you can
  archive it. It leaves the projects list but keeps its attempts, and you
  can move it back. Sends are never archived: they stay in the log.
- **Undo instead of "are you sure?".** Deleting or archiving a route, or moving
  it back to projects, happens straight away, with an Undo bar at the bottom
  for a few seconds. Undoing a move back keeps the original date. A deleted
  route is only removed for real, photo included, once the bar is gone.
- **Backup.** Settings can export everything, photos included, to one JSON
  file and open the share sheet, so it can go to Files, a cloud drive or
  AirDrop. Importing a backup shows what's in it and asks before replacing
  what's in the app. When there's no backup, or the last one is over a month
  old, Settings says so: the log only lives on the phone.
- **VoiceOver and large text.** Summaries, the pyramid and the charts read
  as whole sentences, and the layout holds up at the largest text sizes.
- **Sticker buttons.** The main actions are lime with an ink outline and a
  hard offset shadow, like the wordmark.
- **Full-screen photo.** Tap a route's photo to see all of it on black, to
  make out the holds. Pinch or double-tap to zoom, drag around, and swipe
  down to close.
- **Dark mode.** Follows the phone, or can be set to light or dark in
  Settings. Colours are named by role in `src/theme.ts`, one palette per
  mode, and screens only use those names: there are no colour values
  anywhere else. In dark mode the sticker shadow turns deep green, the summary
  cards become raised grey cards, and the logo's climber and wordmark turn
  light.
- **Type.** Jaro for headings, Inter for everything else. Grade labels use
  Inter ExtraBold, because Jaro's "C" reads as a bracket at small sizes.
- **Icon and intro.** The logo is drawn from the original SVG. The app icon
  is the logo without the wordmark, with a dark variant for iOS and a
  monochrome layer for Android themed icons. On launch, the splash shows the
  climber alone, then the holds pop in around him and the wordmark slides up
  (skipped when Reduce Motion is on).

## Stack

- Expo SDK 58, React Native 0.88, TypeScript
- Expo Router (tabs plus modal stack)
- expo-sqlite for storage, with migrations via `PRAGMA user_version`
- expo-image-picker and expo-file-system for optional photos. Photos are
  copied into the app's documents folder, and only the file name is stored.
- react-native-gesture-handler and Reanimated for the full-screen photo:
  pinch, double-tap and drag run on the UI thread.
- expo-sharing and expo-document-picker for exporting and importing backups.
- react-native-svg for the holds, icons and climber. The logo comes from
  `assets/bouldr-logo.svg`: `python3 scripts/logo_art.py` splits it into
  parts for the app, and `python3 scripts/make-icons.py` renders the app icons
  and splash image from the same parts (macOS, uses `sips`).
- English and Swedish. The app follows the system language, and you can
  pick one under Settings. Strings live in one typed file
  (`src/lib/i18n.tsx`), so a missing translation fails the type check.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with the Expo Go app on your phone, or press `i` to open the
iOS simulator. To try the app without a climbing history, tap **Try it with
example routes** on the empty Projects screen. It only shows while the app
has no routes, so made-up routes never mix into a real log.

## History

v1 was a native Android app in Kotlin and Jetpack Compose, written for a
university course. v2 is a rewrite for both platforms with a design system
built from the logo.

## Credits

The photo on the example route "Big volume" is by
[Nathan Cima on Unsplash](https://unsplash.com/photos/a-rock-climbing-wall-with-a-yellow-climbing-device-eWsJxnQlE5I).
