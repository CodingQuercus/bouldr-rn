# Accessibility: VoiceOver and large text

**Status: done on iOS.** Checked in the iOS simulator at the largest
accessibility text size (AX5) and at the default size, on every screen. The
VoiceOver labels were checked in the code, not with VoiceOver running: the
simulator can't run it. Android and TalkBack not tried yet.

## Why

The basics were already in place (tabs, buttons, the grade on every hold), but
some screens read in pieces and larger text sizes broke words in half.

## What changed

**VoiceOver**

- The pyramid reads one line per grade: "Grade 6: 3 sent, 1 project". Before,
  only the bare number was read.
- The summaries read as one element: "7 sends", "3 projects in progress", and
  "Hardest send: Grade 6B+" or "Hardest project: Grade 7A" for the big hold.
  On Projects the hold is a button that opens that route.
- Headings are marked as headings: Settings sections, Log months, the route
  title, the form title and the chart titles, so the rotor can jump between them.
- Settings rows read "Projects, 4"; each segmented control is named after its
  section ("Appearance", then "System, selected").
- Pressing + or − on attempts says the new count ("Today: 3 attempts"), since
  focus stays on the button.
- The attempts chart reads "Per session: Dec 3 2 attempts, …"; the progress
  chart reads its months after the heading.
- Buttons say when they're disabled. The name and notes fields have labels, not
  only placeholders. Saving without a grade reads out "Pick a grade first".

**Large text**

Text scales with the system size everywhere, but text in a fixed space stops
growing at a cap (`maxFontSizeMultiplier`) so words stay whole:

| Text | Cap |
|------|-----|
| 44 pt screen titles, big summary numbers | 1.2–1.3× |
| Display headings (months, Settings sections), buttons, segments, Cancel | 1.5× |
| Card text, chips, hints, labels, secondary lines | 1.8× |
| Labels inside charts and the pyramid | 1.1–1.3× (VoiceOver reads the chart from its label) |
| Notes, About text, Settings rows, inputs | no cap |

Fixed heights became minimum heights, rows of chips wrap, and route cards let
the title and note take three lines when the text is large.

New UI should follow the same table.
