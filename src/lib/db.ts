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
};

export type RouteInput = Pick<Route, 'grade' | 'name' | 'notes' | 'image'>;

/** Attempts on one route during one session. A session is a day at the gym. */
export type AttemptRow = { routeId: number; day: string; count: number };

const DATABASE_VERSION = 2;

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

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
