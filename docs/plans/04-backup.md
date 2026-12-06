# Backup: export and import

**Status: done.** The file format, checks and restore are in `src/lib/backup.ts`;
the Backup section is in Settings. Tried in the iOS simulator: export, save to
Files, Delete all routes, import gave back exactly the same routes, attempts,
dates and photo (same bytes). A file that isn't a backup, and one marked as a
newer version, both give a message and change nothing. Android not tried yet.

How it turned out:

- The file is `bouldr-backup-YYYY-MM-DD.json`. The `.json` ending lets the
  share sheet and the file picker treat it as JSON.
- Photos are kept by their file name, and a name with slashes or `..` is
  refused, since names in the file become file names in the app's folder.
- The database part of an import runs in one transaction, so a failure part
  way leaves the old data in place.
- "Last export" is when the share sheet was last opened. iOS doesn't say
  whether the file was actually saved.
- A backup holds all photos as text in memory while it's written and read.
  Fine for tens of photos; with hundreds it would need the zip route below.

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

- **Photos.** Include them, or data only? **Included, as base64 in the same
  file.** A zip would be smaller but needs a zip library.
- **Merge.** Replace only, or also merge into the existing data? **Replace
  only** for now. Merging needs a way to spot duplicates.

## Done when

- Export, then Delete all routes, then Import gives back exactly the same data:
  routes, attempts, archived and sent dates, and photos if included.
- A file that isn't a backup, or is from a newer version, gives a clear
  message and changes nothing.
