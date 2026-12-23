# How BouldR talks

Every word on screen lives in `src/lib/i18n.tsx`, in English and Swedish. New
text follows these rules in both languages.

## One word per thing

| Thing | English | Swedish |
|-------|---------|---------|
| A boulder on the wall | route | rutt |
| A route you haven't sent | project | projekt |
| Climbing it to the top | send, sent | toppa, toppad |
| One go at it | attempt | försök |
| A day of attempts | session | pass |
| Sent on the first attempt | flash | flash |
| Taken down by the gym, never sent | archived (the place), taken down (what happened) | arkiverad, nedskruvad |
| A picture of a route | photo | bild |

Not "problem", "climb" or "tick" in English, and not "foto" as a noun in
Swedish ("fota" as a verb is fine).

## Capitals and full stops

- Sentence case everywhere: "Hardest project", "Mark as sent". Text that
  continues a number stays lowercase, on the same line: "3 projects", "1 send".
- Labels, buttons, chips, titles and headings have no full stop.
- Full sentences end with one: hints, empty states, alert messages, the
  sent line ("Sent on attempt 10 after 12 days.").
- No comma between two sentences. Use a full stop, or a word like "and" or "so".
- No dots to join facts. Write a phrase: "15 attempts since Nov 24".
- No exclamation marks, except the send moment ("Sent!", "Flash!").

## Tone

- Short and plain, talking to "you". Say what happens, not how the app works.
- A button that needs a reason can ask it: "Taken down? Archive it".
- Failures say what failed and whether anything changed: "Couldn't export"
  then "Something went wrong writing the backup. Nothing was changed."
  Swedish always "Kunde inte …".
- Both languages say the same thing. If one reads better, change both.
