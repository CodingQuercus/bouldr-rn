import { getLocales } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { showGrade, type GradeScale } from './grade';

const KEY = 'bouldr.gradeScale';

/** V-scale on phones set to the US or Canada, Font everywhere else, until a choice is made in Settings. */
function regionDefault(): GradeScale {
  const region = getLocales()[0]?.regionCode;
  return region === 'US' || region === 'CA' ? 'v' : 'font';
}

type Ctx = {
  scale: GradeScale;
  setScale(scale: GradeScale): void;
  /** A stored (Font) grade as it should be shown. */
  show(grade: string): string;
};

const GradeScaleContext = createContext<Ctx | null>(null);

export function GradeScaleProvider({ children }: { children: ReactNode }) {
  const [scale, setState] = useState<GradeScale>(() => {
    const saved = Storage.getItemSync(KEY);
    return saved === 'v' || saved === 'font' ? saved : regionDefault();
  });
  const setScale = useCallback((next: GradeScale) => {
    Storage.setItemSync(KEY, next);
    setState(next);
  }, []);
  const value = useMemo(() => ({ scale, setScale, show: (g: string) => showGrade(g, scale) }), [scale, setScale]);
  return <GradeScaleContext.Provider value={value}>{children}</GradeScaleContext.Provider>;
}

export function useGradeScale(): Ctx {
  const ctx = useContext(GradeScaleContext);
  if (!ctx) throw new Error('useGradeScale must be used inside GradeScaleProvider');
  return ctx;
}
