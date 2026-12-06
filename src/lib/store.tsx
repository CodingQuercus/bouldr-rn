import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { daysAgo, today } from './dates';
import type { AttemptRow, Route, RouteInput } from './db';
import { gradeRank, parseGrade } from './grade';
import type { Lang } from './i18n';
import { deleteAllImages, deleteImage } from './images';

export type Session = { day: string; count: number };

type Store = {
  ready: boolean;
  routes: Route[];
  projects: Route[];
  sends: Route[];
  get(id: number): Route | undefined;
  add(input: RouteInput, sent?: boolean): Promise<number>;
  update(id: number, input: RouteInput): Promise<void>;
  /** Marking a route as sent counts the send as an attempt if none was logged today. */
  setSent(id: number, sent: boolean): Promise<void>;
  /** Sessions with attempts for a route, oldest first. */
  sessions(id: number): Session[];
  attemptTotal(id: number): number;
  /** Adds or removes one attempt in today's session. */
  logAttempt(id: number, delta: 1 | -1): Promise<void>;
  remove(id: number): Promise<void>;
  clearAll(): Promise<void>;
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
      db.getAllAsync<Route>('SELECT * FROM routes ORDER BY id DESC'),
      db.getAllAsync<AttemptRow>('SELECT * FROM attempts WHERE count > 0 ORDER BY day'),
    ]);
    setRoutes(rows);
    setAttempts(tries);
    setReady(true);
  }, [db]);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo<Store>(() => {
    const projects = routes
      .filter((r) => !r.sentAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
    const sends = routes
      .filter((r) => !!r.sentAt)
      .sort((a, b) => b.sentAt!.localeCompare(a.sentAt!) || b.id - a.id);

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
        await db.runAsync(
          'UPDATE routes SET grade = ?, name = ?, notes = ?, image = ? WHERE id = ?',
          input.grade, input.name.trim(), input.notes.trim(), input.image, id,
        );
        if (old?.image && old.image !== input.image) deleteImage(old.image);
        await reload();
      },
      async setSent(id, sent) {
        const day = today();
        if (sent && !sessions(id).some((s) => s.day === day)) await bump(id, day);
        await db.runAsync('UPDATE routes SET sentAt = ? WHERE id = ?', sent ? day : null, id);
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
        const old = routes.find((r) => r.id === id);
        await db.runAsync('DELETE FROM routes WHERE id = ?', id);
        await db.runAsync('DELETE FROM attempts WHERE routeId = ?', id);
        deleteImage(old?.image);
        await reload();
      },
      async clearAll() {
        await db.runAsync('DELETE FROM routes');
        await db.runAsync('DELETE FROM attempts');
        deleteAllImages();
        await reload();
      },
      async addExamples(lang) {
        for (const ex of examples) {
          const [name, notes] = ex[lang];
          const res = await db.runAsync(
            'INSERT INTO routes (grade, name, notes, image, createdAt, sentAt) VALUES (?, ?, ?, NULL, ?, ?)',
            ex.grade, name, notes, daysAgo(ex.added), ex.sent == null ? null : daysAgo(ex.sent),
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

export type PyramidRow = { number: number; sent: number; projects: number };

/** One row per grade number that has any route, hardest first. */
export function pyramid(routes: Route[]): PyramidRow[] {
  const rows = new Map<number, PyramidRow>();
  for (const r of routes) {
    const n = parseGrade(r.grade).number;
    if (n == null) continue;
    const row = rows.get(n) ?? { number: n, sent: 0, projects: 0 };
    if (r.sentAt) row.sent++;
    else row.projects++;
    rows.set(n, row);
  }
  return [...rows.values()].sort((a, b) => b.number - a.number);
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
  tries: [number, number][];
  en: [string, string];
  sv: [string, string];
}[] = [
  {
    grade: '6B', added: 12, sent: null, tries: [[12, 4], [8, 6], [3, 5]],
    en: ['Yellow arête', 'Right foot high on the volume, then a long move to the lip.\nRest before the last move.'],
    sv: ['Gula kanten', 'Höger fot högt på volymen, sen långt till krönet.\nVila innan sista draget.'],
  },
  {
    grade: '7A', added: 30, sent: null, tries: [[30, 5], [23, 7], [16, 6], [9, 8], [2, 9]],
    en: ['The Roof', 'Heel hook on the first hold. Done every move on its own.'],
    sv: ['Taket', 'Heelhook på första greppet. Klarat alla drag var för sig.'],
  },
  {
    grade: '6A+', added: 5, sent: null, tries: [],
    en: ['', 'Purple slopers in the corner\nCompress, don\'t pull.'],
    sv: ['', 'Lila slopers i hörnet\nKompressa, inte dra.'],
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
    en: ['The Dihedral', 'Stem all the way up.'],
    sv: ['Diedern', 'Stemma hela vägen upp.'],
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
];
