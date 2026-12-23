import type { SQLiteDatabase } from 'expo-sqlite';
import { File, Paths } from 'expo-file-system';
import type { AttemptRow, Route } from './db';
import { today } from './dates';
import { deleteImage, deleteImagesExcept, readImageBase64, writeImageBase64 } from './images';

/**
 * A backup is one JSON file: every route, every attempt and every photo (as base64), so a
 * single file can be saved anywhere and brought back on a new phone.
 *
 * VERSION goes up whenever the shape changes. Old versions stay readable: upgrade() turns
 * any older backup into the current shape, one version at a time.
 */
const FORMAT = 'bouldr-backup';
const VERSION = 1;

type BackupRoute = Omit<Route, 'deletedAt'>;

export type Backup = {
  format: typeof FORMAT;
  version: typeof VERSION;
  /** ISO time the backup was made. */
  exportedAt: string;
  routes: BackupRoute[];
  attempts: AttemptRow[];
  /** Photo file name → its bytes as base64. */
  photos: Record<string, string>;
};

/** Why a file couldn't be read. Nothing is changed in either case. */
export class BackupError extends Error {
  constructor(readonly reason: 'notBackup' | 'tooNew') {
    super(reason);
  }
}

/** Writes a backup of everything to a file in the cache folder and returns it, ready to share. */
export async function writeBackup(db: SQLiteDatabase): Promise<File> {
  // Routes waiting on an undo are left out: they're on their way out.
  const routes = await db.getAllAsync<BackupRoute>(
    'SELECT id, grade, name, notes, image, createdAt, sentAt, archivedAt FROM routes WHERE deletedAt IS NULL ORDER BY id',
  );
  const attempts = await db.getAllAsync<AttemptRow>(
    'SELECT routeId, day, count FROM attempts WHERE count > 0 AND routeId IN (SELECT id FROM routes WHERE deletedAt IS NULL) ORDER BY routeId, day',
  );
  const photos: Record<string, string> = {};
  for (const r of routes) {
    if (!r.image) continue;
    const data = await readImageBase64(r.image);
    // A photo that's gone missing on disk is left out; the route still comes along.
    if (data) photos[r.image] = data;
    else r.image = null;
  }
  const backup: Backup = { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), routes, attempts, photos };

  const file = new File(Paths.cache, `bouldr-backup-${today()}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(backup));
  return file;
}

/** Reads and checks a backup file. Throws BackupError if it isn't one we can use. */
export async function readBackup(uri: string): Promise<Backup> {
  let raw: unknown;
  try {
    raw = JSON.parse(await new File(uri).text());
  } catch {
    throw new BackupError('notBackup');
  }
  if (!isObject(raw) || raw.format !== FORMAT || typeof raw.version !== 'number') throw new BackupError('notBackup');
  if (raw.version > VERSION) throw new BackupError('tooNew');
  return check(upgrade(raw));
}

/**
 * Replaces everything in the app with the backup, all or nothing. The backup's photos are written
 * next to the current ones, and the current ones only go once the database has switched over.
 */
export async function restoreBackup(db: SQLiteDatabase, backup: Backup) {
  /** Photo name in the backup → its new file name. */
  const written = new Map<string, string>();
  try {
    for (const [name, data] of Object.entries(backup.photos)) written.set(name, await writeImageBase64(name, data));
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync('DELETE FROM attempts');
      await tx.runAsync('DELETE FROM routes');
      for (const r of backup.routes) {
        await tx.runAsync(
          'INSERT INTO routes (id, grade, name, notes, image, createdAt, sentAt, archivedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          r.id, r.grade, r.name, r.notes, r.image && (written.get(r.image) ?? null), r.createdAt, r.sentAt, r.archivedAt,
        );
      }
      for (const a of backup.attempts) {
        await tx.runAsync('INSERT INTO attempts (routeId, day, count) VALUES (?, ?, ?)', a.routeId, a.day, a.count);
      }
    });
  } catch (e) {
    for (const name of written.values()) deleteImage(name);
    throw e;
  }
  deleteImagesExcept(new Set(written.values()));
}

/** What's in a backup, for the "replace your data?" question. */
export function summary(backup: Backup) {
  return {
    routes: backup.routes.length,
    photos: Object.keys(backup.photos).length,
    exportedOn: backup.exportedAt.slice(0, 10),
  };
}

/** Brings an older backup up to the current shape. Version 1 is the first, so nothing yet. */
function upgrade(raw: Record<string, unknown>): Record<string, unknown> {
  // When VERSION 2 comes: if (raw.version === 1) { raw = { ...raw, version: 2, newField: ... }; }
  return raw;
}

/**
 * Checks every field, since the file could be anything. The end of a photo's name is reused for
 * its new file, so only plain names are allowed: no slashes, no "..".
 */
function check(raw: Record<string, unknown>): Backup {
  const fail = (): never => {
    throw new BackupError('notBackup');
  };
  if (raw.version !== VERSION || typeof raw.exportedAt !== 'string') fail();
  if (!Array.isArray(raw.routes) || !Array.isArray(raw.attempts) || !isObject(raw.photos)) fail();

  const photos: Record<string, string> = {};
  for (const [name, data] of Object.entries(raw.photos as Record<string, unknown>)) {
    if (!isPhotoName(name) || typeof data !== 'string') fail();
    photos[name] = data as string;
  }

  const ids = new Set<number>();
  const routes = (raw.routes as unknown[]).map((r): BackupRoute => {
    if (!isObject(r) || !Number.isInteger(r.id) || ids.has(r.id as number)) fail();
    const row = r as Record<string, unknown>;
    if (typeof row.grade !== 'string' || !isDay(row.createdAt)) fail();
    if (!(row.sentAt == null || isDay(row.sentAt)) || !(row.archivedAt == null || isDay(row.archivedAt))) fail();
    ids.add(row.id as number);
    const image = typeof row.image === 'string' && photos[row.image] ? row.image : null;
    return {
      id: row.id as number,
      grade: row.grade as string,
      name: typeof row.name === 'string' ? row.name : '',
      notes: typeof row.notes === 'string' ? row.notes : '',
      image,
      createdAt: row.createdAt as string,
      sentAt: (row.sentAt as string | undefined) ?? null,
      archivedAt: (row.archivedAt as string | undefined) ?? null,
    };
  });

  const attempts = (raw.attempts as unknown[]).map((a): AttemptRow => {
    if (!isObject(a) || !ids.has(a.routeId as number) || !isDay(a.day) || !Number.isInteger(a.count) || (a.count as number) < 1) fail();
    const row = a as Record<string, unknown>;
    return { routeId: row.routeId as number, day: row.day as string, count: row.count as number };
  });

  // Only photos a route uses are written.
  const used = new Set(routes.map((r) => r.image).filter(Boolean));
  for (const name of Object.keys(photos)) if (!used.has(name)) delete photos[name];

  return { format: FORMAT, version: VERSION, exportedAt: raw.exportedAt as string, routes, attempts, photos };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isPhotoName = (v: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(v) && !v.includes('..');
