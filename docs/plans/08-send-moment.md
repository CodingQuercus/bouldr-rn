# The send moment

**Status: done.** The moment is `src/components/SendMoment.tsx`, opened from
`src/app/route/[id].tsx`. Tried in the iOS simulator: a send after 12 days
and 10 attempts, a flash, light and dark, the largest text size and Reduce
Motion. Swedish was checked in the code only, and Android not tried yet.

How it turned out:

- 22 chalk chips, 9–21 points, flying for 1.3 seconds. Fewer and smaller
  ones were gone before you noticed them.
- The large-text check found two older problems on the route screen, fixed
  along with this: "Add photo" covered the hold, and the sent line squeezed
  into a thin column beside the Flash badge.

## Why

Sending a project is the best moment in the app, and right now it gets a buzz
and a small bounce. The app already knows the story behind it: how many
attempts, and how long it was a project. Saying so turns a checkbox into a
payoff.

## How

- **Mark as sent** opens a short moment over the route screen: the hold pops
  up big on the dark hero colour, chips of chalk in the hold's colours fly
  out from it, and "Sent!" lands under it in the display font, in lime.
- Under that, the story: "On attempt 36, after 30 days". Sent the day it
  was added: "On attempt 3, the same day". On the first try the title is
  "Flash!" and the line is "First try".
- It lasts about two seconds and closes by itself; a tap closes it sooner.
  (The hold on the route screen used to bounce as it faded. It looked odd
  after the moment, so it stays still now.)
- The story stays on the route afterwards, in the attempts card: "Sent on
  attempt 36, after 30 days."
- **Reduce Motion:** no chalk and no pop, the moment only fades in and out.
- **VoiceOver:** the moment is read out: "Sent! On attempt 36, after 30 days".
- Swedish: "Toppad!", "På försök 36, efter 30 dagar", "Första försöket".

## Not doing

- No sound: climbing gyms are loud, and phones are mostly on silent.
- No moment when a route is saved as already sent from the form: there's no
  story yet, only one attempt on one day.

## Done when

- The moment shows on Mark as sent, with the right numbers, in light and dark,
  both languages, and at large text sizes.
- Reduce Motion gets the calm version.
- The attempts card keeps the story.
