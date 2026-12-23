import { Asset } from 'expo-asset';
import type { File } from 'expo-file-system';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { daysAgo, today } from './dates';
import type { AttemptRow, Route, RouteEdit, RouteInput } from './db';
import { fontToV, gradeRank, parseGrade, vGrades, vToFont, type GradeScale } from './grade';
import type { Lang } from './i18n';
import { restoreBackup, writeBackup, type Backup } from './backup';
import { deleteAllImages, deleteImage, storeImage } from './images';

export type Session = { day: string; count: number };

type Store = {
  ready: boolean;
  routes: Route[];
  /** Open projects. Archived ones are left out. */
  projects: Route[];
  sends: Route[];
  /** Projects the gym took down before they were sent, latest first. */
  archived: Route[];
  get(id: number): Route | undefined;
  add(input: RouteInput, sent?: boolean): Promise<number>;
  /** Saves an edit. A new sent date takes that day's attempts with it. */
  update(id: number, input: RouteEdit): Promise<void>;
  /** Marking a route as sent counts the send as an attempt if none was logged today. */
  setSent(id: number, sent: boolean): Promise<void>;
  /** Archives a project that can't be sent any more, or brings it back. */
  setArchived(id: number, archived: boolean): Promise<void>;
  /** Undoes a move back to projects: the route is sent or archived again, on the day it was before. */
  undoMoveBack(route: Pick<Route, 'id' | 'sentAt' | 'archivedAt'>): Promise<void>;
  /** Sessions with attempts for a route, oldest first. */
  sessions(id: number): Session[];
  attemptTotal(id: number): number;
  /** Adds or removes one attempt in today's session. */
  logAttempt(id: number, delta: 1 | -1): Promise<void>;
  /** Hides a route right away. It stays in the database until purge, so it can be restored. */
  remove(id: number): Promise<void>;
  /** Brings back a route that was removed but not yet purged. */
  restore(id: number): Promise<void>;
  /** Deletes a removed route for real, with its attempts and photo. */
  purge(id: number): Promise<void>;
  clearAll(): Promise<void>;
  /** Writes everything to a backup file, ready to share. */
  exportBackup(): Promise<File>;
  /** Replaces everything with a backup that readBackup has already checked. */
  importBackup(backup: Backup): Promise<void>;
  /** Adds the demo routes in the given language and returns how many. */
  addExamples(lang: Lang): Promise<number>;
};

const RoutesContext = createContext<Store | null>(null);

/** Keeps every route in memory and writes through to SQLite. A climbing log stays small. */
export function RoutesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    const [rows, tries] = await Promise.all([
      db.getAllAsync<Route>('SELECT * FROM routes WHERE deletedAt IS NULL ORDER BY id DESC'),
      db.getAllAsync<AttemptRow>('SELECT * FROM attempts WHERE count > 0 ORDER BY day'),
    ]);
    setRoutes(rows);
    setAttempts(tries);
    setReady(true);
  }, [db]);

  useEffect(() => {
    // Anything still waiting on an undo when the app was closed is gone for good.
    purgeDeleted(db).then(reload);
  }, [db, reload]);

  const value = useMemo<Store>(() => {
    const projects = routes
      .filter((r) => !r.sentAt && !r.archivedAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
    const sends = routes
      .filter((r) => !!r.sentAt)
      .sort((a, b) => b.sentAt!.localeCompare(a.sentAt!) || b.id - a.id);
    const archived = routes
      .filter((r) => !r.sentAt && !!r.archivedAt)
      .sort((a, b) => b.archivedAt!.localeCompare(a.archivedAt!) || b.id - a.id);

    const byRoute = new Map<number, Session[]>();
    for (const a of attempts) {
      const list = byRoute.get(a.routeId) ?? [];
      list.push({ day: a.day, count: a.count });
      byRoute.set(a.routeId, list);
    }
    const sessions = (id: number) => byRoute.get(id) ?? [];

    const bump = (id: number, day: string) =>
      db.runAsync(
        'INSERT INTO attempts (routeId, day, count) VALUES (?, ?, 1) ON CONFLICT(routeId, day) DO UPDATE SET count = count + 1',
        id, day,
      );

    return {
      ready,
      routes,
      projects,
      sends,
      archived,
      get: (id) => routes.find((r) => r.id === id),
      async add(input, sent = false) {
        const day = today();
        const res = await db.runAsync(
          'INSERT INTO routes (grade, name, notes, image, createdAt, sentAt) VALUES (?, ?, ?, ?, ?, ?)',
          input.grade, input.name.trim(), input.notes.trim(), input.image, day, sent ? day : null,
        );
        await reload();
        return res.lastInsertRowId;
      },
      async update(id, input) {
        const old = routes.find((r) => r.id === id);
        const from = old?.sentAt;
        const to = input.sentAt;
        try {
          await db.withTransactionAsync(async () => {
            await db.runAsync(
              'UPDATE routes SET grade = ?, name = ?, notes = ?, image = ? WHERE id = ?',
              input.grade, input.name.trim(), input.notes.trim(), input.image, id,
            );
            if (from && to && from !== to) {
              await db.runAsync('UPDATE routes SET sentAt = ? WHERE id = ?', to, id);
              await db.runAsync(
                `INSERT INTO attempts (routeId, day, count) SELECT routeId, ?, count FROM attempts WHERE routeId = ? AND day = ?
                 ON CONFLICT(routeId, day) DO UPDATE SET count = count + excluded.count`,
                to, id, from,
              );
              await db.runAsync('DELETE FROM attempts WHERE routeId = ? AND day = ?', id, from);
            }
          });
        } catch (e) {
          // Nothing was saved, so a new photo's copy shouldn't stay behind.
          if (input.image !== old?.image) deleteImage(input.image);
          throw e;
        }
        if (old?.image && old.image !== input.image) deleteImage(old.image);
        await reload();
      },
      async setSent(id, sent) {
        const day = today();
        if (sent && !sessions(id).some((s) => s.day === day)) await bump(id, day);
        await db.runAsync('UPDATE routes SET sentAt = ?, archivedAt = NULL WHERE id = ?', sent ? day : null, id);
        await reload();
      },
      async setArchived(id, archived) {
        await db.runAsync('UPDATE routes SET archivedAt = ? WHERE id = ? AND sentAt IS NULL', archived ? today() : null, id);
        await reload();
      },
      async undoMoveBack({ id, sentAt, archivedAt }) {
        await db.runAsync('UPDATE routes SET sentAt = ?, archivedAt = ? WHERE id = ?', sentAt, archivedAt, id);
        await reload();
      },
      sessions,
      attemptTotal: (id) => sessions(id).reduce((sum, s) => sum + s.count, 0),
      async logAttempt(id, delta) {
        const day = today();
        if (delta > 0) await bump(id, day);
        else {
          await db.runAsync('UPDATE attempts SET count = count - 1 WHERE routeId = ? AND day = ? AND count > 0', id, day);
          await db.runAsync('DELETE FROM attempts WHERE count <= 0');
        }
        await reload();
      },
      async remove(id) {
        await db.runAsync('UPDATE routes SET deletedAt = ? WHERE id = ?', new Date().toISOString(), id);
        await reload();
      },
      async restore(id) {
        await db.runAsync('UPDATE routes SET deletedAt = NULL WHERE id = ?', id);
        await reload();
      },
      async purge(id) {
        await purgeDeleted(db, id);
      },
      async clearAll() {
        await db.runAsync('DELETE FROM routes');
        await db.runAsync('DELETE FROM attempts');
        deleteAllImages();
        await reload();
      },
      exportBackup: () => writeBackup(db),
      async importBackup(backup) {
        await restoreBackup(db, backup);
        await reload();
      },
      async addExamples(lang) {
        for (const ex of examples) {
          const [name, notes] = ex[lang];
          const image = ex.photo == null ? null : await examplePhoto(ex.photo);
          const res = await db.runAsync(
            'INSERT INTO routes (grade, name, notes, image, createdAt, sentAt, archivedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ex.grade, name, notes, image, daysAgo(ex.added),
            ex.sent == null ? null : daysAgo(ex.sent),
            ex.archived == null ? null : daysAgo(ex.archived),
          );
          for (const [ago, count] of ex.tries) {
            await db.runAsync('INSERT INTO attempts (routeId, day, count) VALUES (?, ?, ?)', res.lastInsertRowId, daysAgo(ago), count);
          }
        }
        await reload();
        return examples.length;
      },
    };
  }, [attempts, db, ready, reload, routes]);

  return <RoutesContext.Provider value={value}>{children}</RoutesContext.Provider>;
}

/** Copies a bundled example photo into the image folder. Without it the example just has no photo. */
async function examplePhoto(module: number): Promise<string | null> {
  try {
    const [asset] = await Asset.loadAsync(module);
    return asset.localUri ? await storeImage(asset.localUri) : null;
  } catch {
    return null;
  }
}

/** Deletes removed routes for real: one, or all of them. Only rows already marked deleted. */
async function purgeDeleted(db: SQLiteDatabase, id?: number) {
  const where = id == null ? 'deletedAt IS NOT NULL' : 'deletedAt IS NOT NULL AND id = ?';
  const args = id == null ? [] : [id];
  const gone = await db.getAllAsync<Pick<Route, 'id' | 'image'>>(`SELECT id, image FROM routes WHERE ${where}`, args);
  for (const r of gone) {
    await db.runAsync('DELETE FROM attempts WHERE routeId = ?', r.id);
    await db.runAsync('DELETE FROM routes WHERE id = ?', r.id);
    deleteImage(r.image);
  }
}

export function useRoutes(): Store {
  const store = useContext(RoutesContext);
  if (!store) throw new Error('useRoutes must be used inside RoutesProvider');
  return store;
}

/** Route title: its name, or the first line of the notes. */
export function routeTitle(r: Pick<Route, 'name' | 'notes'>): string {
  if (r.name.trim()) return r.name.trim();
  return r.notes.trim().split('\n')[0]?.trim() ?? '';
}

/** Notes without the line already shown as the title. */
export function routeNoteBody(r: Pick<Route, 'name' | 'notes'>): string {
  const notes = r.notes.trim();
  if (r.name.trim()) return notes;
  return notes.split('\n').slice(1).join('\n').trim();
}

export type PyramidRow = {
  /** The row's label: a grade number in Font (6), a V grade in V (V4). */
  label: string;
  /** Font grade number for the holds' colours and shape. */
  colorNumber: number;
  /** Higher is harder; rows are sorted by it. */
  rank: number;
  sent: number;
};

/**
 * One row per grade with a send, hardest first: per grade number in Font, per V grade in V.
 * Only sends: projects belong to the Projects tab.
 */
export function pyramid(routes: Route[], scale: GradeScale = 'font'): PyramidRow[] {
  const rows = new Map<string, PyramidRow>();
  for (const r of routes) {
    if (!r.sentAt) continue;
    const n = parseGrade(r.grade).number;
    if (n == null) continue;
    const v = scale === 'v' ? fontToV(r.grade) : null;
    const label = v ?? String(n);
    const row = rows.get(label) ?? {
      label,
      colorNumber: v ? parseGrade(vToFont(v)).number ?? n : n,
      rank: v ? vGrades.indexOf(v) : n,
      sent: 0,
    };
    row.sent++;
    rows.set(label, row);
  }
  return [...rows.values()].sort((a, b) => b.rank - a.rank);
}

export const byRank = (a: Route, b: Route) => gradeRank(b.grade) - gradeRank(a.grade);

/**
 * Demo data so the app can be shown off without a climbing history.
 * [name, notes] per language; tries are [days ago, attempts] per session.
 */
const examples: {
  grade: string;
  added: number;
  sent: number | null;
  /** Days ago the gym took it down, for an archived project. */
  archived?: number;
  tries: [number, number][];
  /** A bundled photo, copied in like a picked one so it can be deleted with the route. */
  photo?: number;
  en: [string, string];
  sv: [string, string];
}[] = [
  {
    grade: '6B', added: 12, sent: null, tries: [[12, 4], [8, 6], [3, 5]],
    // Photo by Nathan Cima on Unsplash (credited in the README).
    photo: require('../../assets/examples/big-volume.jpg'),
    en: ['Big volume', 'Right foot high on the volume and then a long move to the lip.\nRest before the last move.'],
    sv: ['Stora volymen', 'Höger fot högt på volymen och sen långt till krönet.\nVila innan sista draget.'],
  },
  {
    grade: '7A', added: 30, sent: null, tries: [[30, 5], [23, 7], [16, 6], [9, 8], [2, 9]],
    en: ['The Roof', 'Heel hook on the first hold. Done every move on its own.'],
    sv: ['Taket', 'Heelhook på första greppet. Klarat alla drag var för sig.'],
  },
  {
    grade: '6A+', added: 5, sent: null, tries: [],
    en: ['', 'Purple slopers in the corner\nCompress instead of pulling.'],
    sv: ['', 'Lila slopers i hörnet\nKompressa i stället för att dra.'],
  },
  {
    grade: '5C', added: 3, sent: null, tries: [[3, 2], [0, 3]],
    en: ['Fingerboard', 'Small crimps all the way.'],
    sv: ['Fingerboardet', 'Små crimps hela vägen.'],
  },
  {
    grade: '6A', added: 40, sent: 21, tries: [[40, 6], [33, 4], [21, 3]],
    en: ['Dyno wall', 'Jump off the left foot.'],
    sv: ['Dyno-väggen', 'Hoppa från vänster fot.'],
  },
  { grade: '5B', added: 50, sent: 48, tries: [[48, 1]], en: ['Warm-up', ''], sv: ['Uppvärmningen', ''] },
  {
    grade: '5C+', added: 34, sent: 26, tries: [[34, 3], [26, 2]],
    en: ['The Corner', 'Stem all the way up.'],
    sv: ['Hörnet', 'Stemma hela vägen upp.'],
  },
  {
    grade: '6B+', added: 70, sent: 9, tries: [[30, 6], [23, 8], [16, 7], [9, 4]],
    en: ['Orange pinch', 'Fourth session. Thumb over, not under.'],
    sv: ['Orange pinchen', 'Fjärde sessionen. Tummen över, inte under.'],
  },
  { grade: '4C', added: 60, sent: 60, tries: [[60, 1]], en: ['Kids wall', ''], sv: ['Barnväggen', ''] },
  { grade: '5A', added: 45, sent: 44, tries: [[44, 1]], en: ['', 'Green jugs by the window'], sv: ['', 'Gröna jugs vid fönstret'] },
  {
    grade: '6A', added: 25, sent: 2, tries: [[25, 4], [11, 5], [2, 2]],
    en: ['The Traverse', 'Pumpy. Shake out halfway.'],
    sv: ['Traversen', 'Pumpig. Skaka ut på mitten.'],
  },
  {
    grade: '6C', added: 45, sent: null, archived: 20, tries: [[45, 3], [38, 5], [31, 4], [24, 6]],
    en: ['Blue overhang', 'Never found the right foot for the crux.'],
    sv: ['Blå överhänget', 'Hittade aldrig rätt fot till cruxet.'],
  },
];
