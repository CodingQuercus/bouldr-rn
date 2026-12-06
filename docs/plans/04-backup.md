# Backup: export and import

## Why

Everything lives on the phone only. A lost or replaced phone means the whole
log is gone. Export and import is what makes the app safe to use for months.

## How

- **Export** writes one file, `bouldr-backup-YYYY-MM-DD`, holding a format
  version, the export date, all routes and all attempts. Then the share sheet
  opens (`expo-sharing`), so it can go to Files, AirDrop, Drive or mail.
- **Import** opens a file picker (`expo-document-picker`), checks that the file
  is a BouldR backup with a version we can read, shows what's in it ("24
  routes, 3 photos, exported Dec 6") and asks before replacing the current
  data.
- **Settings** gets a "Backup" section with Export, Import and "Last export:
  Dec 6".
- The import code is written so a newer app can read older backup versions.

## Open questions

- **Photos.** Include them, or data only? With photos the file gets bigger.
  The simplest way is photos as base64 inside the same file; a zip would be
  smaller but needs a zip library.
- **Merge.** Replace only (simple and safe), or also merge into the existing
  data? Merging needs a way to spot duplicates.

## Done when

- Export, then Delete all routes, then Import gives back exactly the same data:
  routes, attempts, archived and sent dates, and photos if included.
- A file that isn't a backup, or is from a newer version, gives a clear
  message and changes nothing.
