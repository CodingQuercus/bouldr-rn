import type { SQLiteDatabase } from 'expo-sqlite';

export type Route = {
  id: number;
  grade: string;
  name: string;
  notes: string;
  /** File name inside the app's image folder, or null. Photos are optional. */
  image: string | null;
  /** YYYY-MM-DD the route was saved. */
  createdAt: string;
  /** YYYY-MM-DD it was topped, or null while it's still a project. */
  sentAt: string | null;
  /** YYYY-MM-DD the gym took it down before it was sent, or null. Only projects get archived. */
  archivedAt: string | null;
  /**
   * When it was deleted, while the undo bar is still up, or null. Deleted routes are hidden
   * everywhere and removed for real once the bar is gone, or on the next start.
   */
  deletedAt: string | null;
};

export type RouteInput = Pick<Route, 'grade' | 'name' | 'notes' | 'image'>;
/** What Edit saves. The sent date can be corrected, but not set or cleared: that's Mark as sent and Move back. */
export type RouteEdit = RouteInput & Pick<Route, 'sentAt'>;

/** Attempts on one route during one session. A session is a day at the gym. */
export type AttemptRow = { routeId: number; day: string; count: number };

const DATABASE_VERSION = 4;

export async function migrate(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  if (version === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      CREATE TABLE IF NOT EXISTS routes (
        id        INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        grade     TEXT NOT NULL,
        name      TEXT NOT NULL DEFAULT '',
        notes     TEXT NOT NULL DEFAULT '',
        image     TEXT,
        createdAt TEXT NOT NULL,
        sentAt    TEXT
      );
    `);
    version = 1;
  }

  if (version === 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS attempts (
        routeId INTEGER NOT NULL,
        day     TEXT NOT NULL,
        count   INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (routeId, day)
      );
    `);
    version = 2;
  }

  if (version === 2) {
    await db.execAsync('ALTER TABLE routes ADD COLUMN archivedAt TEXT');
    version = 3;
  }

  if (version === 3) {
    await db.execAsync('ALTER TABLE routes ADD COLUMN deletedAt TEXT');
    version = 4;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
