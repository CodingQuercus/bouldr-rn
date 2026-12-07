# Grade progress

**Replaced** by a sends-per-month chart (`src/components/SendsPerMonth.tsx`):
bars read as an amount at a glance, so bars as tall as a grade looked like a
send count. Grade over time is still there by stepping back through months,
where the card's hold is that month's hardest send. The plan below is kept
as it was.

**Status: done.** The card is `src/components/Progress.tsx`, shown in
`src/app/(tabs)/log.tsx`. Tried in the iOS simulator: All time and Year in
light and dark, Font and V-scale, and left out for Month. Android not tried
yet.

How it turned out:

- Month labels are three letters (Jan, Feb), not initials: with a whole year
  on screen, J J and M M were hard to tell apart.
- The lowest bar is 26 of 80 points tall, so the easiest month still reads as
  a hold and not a stub.
- The current month's label is bold, so it's clear where "now" is in a year.

## Why

The app says "watch your grade grow", but nothing shows growth over time. The
Log has a pyramid of what you've sent, not whether you're getting stronger.

## How

- A card in the Log under the summary: **Hardest per month**. One bar per
  month, as tall as the hardest route sent that month and drawn like a hold
  in that grade's colours, the same way as the attempt bars. The grade sits
  on top of the bar, in Font or V as set, and the month underneath.
- **Which months:** with All time, the last 12 months up to now, starting at
  the first send if that's later. With Year, the months of that year (up to now
  for this year). With Month the card is hidden: one bar says nothing.
- Months without a send get an empty slot, so gaps show.
- Bar heights go from the easiest to the hardest grade in the card, so small
  steps (6A to 6A+) are visible.
- A line under the bars when there's been progress: "From 6A to 6C".
- Hidden until sends land in at least two different months.
- VoiceOver reads it as one element: "Hardest per month: October 6A, …".

## Done when

- The card shows the right hardest grade per month for All time and Year,
  in both scales, light and dark.
- It's left out for Month and when there's too little to show.
