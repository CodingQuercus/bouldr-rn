# Feature plans

One file per feature: what it's for, how to build it, the open questions and
what "done" means. Update the status here as work moves.

| # | Feature | Size | Status |
|---|---------|------|--------|
| 1 | [Dark mode](01-dark-mode.md) | Large | Done |
| 2 | [Full-screen photo](02-fullscreen-photo.md) | Small | Done |
| 3 | [Undo instead of confirming](03-undo.md) | Small–medium | Done |
| 4 | [Backup: export and import](04-backup.md) | Medium | Done |
| 5 | [V-scale grades](05-v-scale.md) | Medium | Done |
| 6 | [Grade progress](06-grade-progress.md) | Small–medium | Done |
| 7 | [Accessibility: VoiceOver and large text](07-accessibility.md) | Medium | Done on iOS |
| 8 | [The send moment](08-send-moment.md) | Small | Done |
| 9 | [Wording pass](../voice.md) | Small | Done |

## Order

Dark mode goes first. It changes how every screen gets its colours, so new UI
in the other features is only built once. The rest can go in any order.

## Already done

- Attempts per project
- Archive projects the gym took down
- Log filtered by month or year
- App icon, logo drawn from the original SVG, and launch intro
- Dark mode
- Full-screen photo
- Undo instead of confirming
- Backup: export and import
- V-scale grades
- Grade progress
- VoiceOver labels and large text (iOS)
- The send moment
- One voice in English and Swedish, written down in [voice.md](../voice.md)

## Considered and dropped

- **Drawing the beta on the photo.** Placing holds and ordering moves is a lot
  of work at the wall, video does it better, and routes get reset within weeks.
  The notes field covers most of it.
- **Session view.** The app only logs projects, not every climb, so a session
  summary would show a slice of the session as if it were the whole thing.
- **Home screen widgets.** Need native code in Expo, and logging is already one
  or two taps.
