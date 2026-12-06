# Undo instead of confirming

## Why

Deleting a route asks "Delete route?" first. That friction is there to
prevent mistakes, but an undo does the same job without the extra tap, and it
also catches mistakes you only notice afterwards.

## How

- A small bar at the bottom of the screen: "Route deleted · Undo", shown for
  about 5 seconds. One shared component, with a `useUndo()` hook to show it
  from any screen.
- **Delete:** the route is marked as deleted (a `deletedAt` column, database
  version 4) and hidden everywhere right away. It's removed for real, photo
  included, once the bar is gone, and on the next app start for anything
  left behind.
- **Archive:** the same bar, "Archived · Undo", which just clears `archivedAt`.
- **Delete all routes** keeps its confirmation dialog. It's too big to rest on
  a 5-second undo.

## Open questions

- Should "Mark as sent" also show an undo? The route screen already offers
  "Move back to projects", so probably not.

## Done when

- Deleting from the route screen goes back and shows the bar. Undo brings the
  route back with its attempts and photo.
- A route deleted just before the app is closed is gone for real on the
  next start.
- The bar is announced by VoiceOver and its Undo button can be reached.
