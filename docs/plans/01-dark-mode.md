# Dark mode

## Why

The app is light only, and some colours are hard-coded in components, so the
theme can't change. A dark mode also proves the design system holds up.

## How

- **Palettes by role.** Split `color` in `src/theme.ts` into a light and a dark
  palette with names by what they do: background, card, text, soft text,
  muted text, divider, accent (lime), the summary cards' background and so on.
  Today `ink` is the text colour, the summary cards' background and the
  sticker outline all at once, so it needs separate names.
- **No fixed colours in components.** Screens get their colours through a
  `useTheme()` hook, and styles are made from the palette with a small
  `makeStyles(c => StyleSheet.create(...))` helper that is memoised per mode.
  There are 20 hard-coded colours outside the theme today, in 9 files
  (8 of them in `log.tsx`). All of them move into the palette.
- **Choice in Settings.** Phone / Light / Dark, working like the language
  picker: follows the phone by default, saved in kv-store when overridden.
- **Native bits.** `userInterfaceStyle: "automatic"` in `app.json`, a dark
  background for the native splash, the status bar following the mode, and
  the tab bar.
- **What stays.** Hold colours are the same in both modes. The white grade
  labels with an ink outline already work on dark.

## Open questions

- Sticker buttons are lime with an ink outline and an ink shadow. On a dark
  background the shadow disappears. Try a deeper lime or a light outline for
  the shadow in dark mode.
- The summary cards are ink on chalk in light mode. In dark mode they need to
  stand out from the background: a raised grey card or a lime edge.

## Done when

- No hex colours outside `src/theme.ts`, which a grep can check.
- Every screen looks right in both modes, including empty states, alerts,
  the form, the archived list and the intro.
- The choice in Settings works and survives a restart.
- README screenshots include one dark one.
