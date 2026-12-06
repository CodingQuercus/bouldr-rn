/** Fontainebleau grades as the app stores them: "6B+", "5A", "7C". */
export const gradeNumbers = [3, 4, 5, 6, 7, 8] as const;
export const gradeLetters = ['A', 'B', 'C'] as const;
export type GradeLetter = (typeof gradeLetters)[number];

export type GradeParts = { number: number | null; letter: GradeLetter | null; plus: boolean };

export function parseGrade(grade: string): GradeParts {
  const m = /^\s*([3-8])?\s*([abcABC])?\s*(\+)?\s*$/.exec(grade ?? '');
  if (!m) return { number: null, letter: null, plus: false };
  return {
    number: m[1] ? Number(m[1]) : null,
    letter: m[2] ? (m[2].toUpperCase() as GradeLetter) : null,
    plus: !!m[3],
  };
}

export function buildGrade({ number, letter, plus }: GradeParts): string {
  if (number == null) return '';
  return `${number}${letter ?? ''}${plus ? '+' : ''}`;
}

/** Sortable difficulty: 6B+ > 6B > 6A+ > 6A > 5C+ ... */
export function gradeRank(grade: string): number {
  const { number, letter, plus } = parseGrade(grade);
  if (number == null) return -1;
  // Below 6, Font is also written 5 and 5+ without letters. A bare 5+ is the top of the 5s,
  // so it ranks with 5C+, above 5B. From 6 up a bare plus isn't used; it ranks like A+.
  if (!letter && plus && number < 6) return number * 100 + 25;
  const l = letter ? gradeLetters.indexOf(letter) : 0;
  return number * 100 + l * 10 + (plus ? 5 : 0);
}

export function hardest(grades: string[]): string | null {
  let best: string | null = null;
  for (const g of grades) if (best == null || gradeRank(g) > gradeRank(best)) best = g;
  return best;
}

/**
 * The V-scale, used in North America. Grades are always stored in Font and only shown in V,
 * since Font is finer: 6A and 6A+ are both V3. VB is the beginner grade below V0.
 */
export const vGrades = ['VB', 'V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10', 'V11', 'V12', 'V13', 'V14', 'V15', 'V16'] as const;
export type VGrade = (typeof vGrades)[number];
export type GradeScale = 'font' | 'v';

/**
 * The Font grade stored when a V grade is picked: the lowest Font grade that maps to it.
 * A Record over every V grade, so leaving one out is a type error.
 */
const vToFontTable: Record<VGrade, string> = {
  VB: '3', V0: '4', V1: '5', V2: '5+',
  V3: '6A', V4: '6B', V5: '6C',
  V6: '7A', V7: '7A+', V8: '7B', V9: '7C', V10: '7C+',
  V11: '8A', V12: '8A+', V13: '8B', V14: '8B+', V15: '8C', V16: '8C+',
};

export function vToFont(v: VGrade): string {
  return vToFontTable[v];
}

/**
 * The V grade for a stored Font grade, from the usual conversion chart: 4 → V0, 5 → V1,
 * 5+ → V2, 6A/6A+ → V3, 6B/6B+ → V4, 6C/6C+ → V5, 7A → V6, 7A+ → V7, 7B/7B+ → V8,
 * 7C → V9, 7C+ → V10, 8A → V11 and on. A grade with only a number counts as its A.
 */
export function fontToV(grade: string): VGrade | null {
  const { number, letter, plus } = parseGrade(grade);
  switch (number) {
    case 3:
      return 'VB';
    case 4:
      return 'V0';
    case 5:
      // Below 6 Font is often written 5 and 5+, sometimes 5A–5C. 5C and a bare 5+ are V2.
      return letter === 'C' || (plus && !letter) ? 'V2' : 'V1';
    case 6:
      return letter === 'C' ? 'V5' : letter === 'B' ? 'V4' : 'V3';
    case 7:
      if (letter === 'C') return plus ? 'V10' : 'V9';
      if (letter === 'B') return 'V8';
      return plus ? 'V7' : 'V6';
    case 8: {
      const base = letter === 'C' ? 15 : letter === 'B' ? 13 : 11;
      return `V${base + (plus ? 1 : 0)}` as VGrade;
    }
    default:
      return null;
  }
}

/** A stored grade as it's shown: as is in Font, converted in V. Empty stays empty. */
export function showGrade(grade: string, scale: GradeScale): string {
  if (scale === 'font' || !grade) return grade;
  return fontToV(grade) ?? grade;
}
