# V-scale grades

**Status: done.** Conversion in `src/lib/grade.ts`, the setting in
`src/lib/gradeScale.tsx`. Tried in the iOS simulator: cards, route screen,
form, Log, pyramid and hardest holds all switch, an untouched grade stays as
stored when a route is saved in V, and V5 picked in the form shows as 6C in
Font. Android not tried yet.

How it turned out:

- The table goes VB (Font 3) to V16 (8C+), so every Font grade the picker can
  make has a V grade. A small script checked all 48 of them: every V grade
  round-trips, and the order matches the Font order.
- Below 6, Font is written both as 5 / 5+ and as 5A–5C. 5C and a bare 5+ are
  V2. A bare 5+ now sorts with 5C+, above 5B, so sorting and the V grade agree.
- The pyramid's V rows use the hold font: Jaro draws V like a U.

## Why

The app uses Font grades (6B, 7A), which is what Europe uses. Climbers in the
US use the V-scale (V4, V6). Now that the app is in English, it should work
for them too.

## How

- **Setting:** Grades: Font / V-scale.
- **Storage stays in Font.** Font is finer than V: several Font grades map to
  one V grade (6A and 6A+ are both V3). Grades are stored in Font and converted
  for display. Editing a route without touching its grade leaves the stored
  Font grade as it was.
- **Conversion table** in `src/lib/grade.ts`: 4 → V0, 5 → V1, 5+ → V2,
  6A/6A+ → V3, 6B/6B+ → V4, 6C/6C+ → V5, 7A → V6, 7A+ → V7, 7B/7B+ → V8,
  7C → V9, 7C+ → V10, 8A → V11 and up. Check it against a common chart.
- **Grade picker** in V mode shows V0, V1… and stores a Font grade for each.
- **Holds** keep their colour and shape from the underlying Font grade, so a
  route looks the same in both modes.
- **Pyramid:** rows by V grade in V mode.

## Open questions

- Default to V for phones set to a US or Canadian region? **Yes**, until a
  choice is made in Settings.
- Show both in the route screen ("6B · V4")? **Not for now.** One scale
  everywhere is easier to read.

## Done when

- Switching the setting changes every grade in the app: cards, route screen,
  form, Log card, pyramid and the hardest-grade holds.
- Saving a route in V mode and switching back to Font shows a sensible Font
  grade.
- Typecheck covers the conversion, with no missing grades.
