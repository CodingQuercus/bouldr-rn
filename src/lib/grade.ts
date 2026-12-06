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
  const l = letter ? gradeLetters.indexOf(letter) : 0;
  return number * 100 + l * 10 + (plus ? 5 : 0);
}

export function hardest(grades: string[]): string | null {
  let best: string | null = null;
  for (const g of grades) if (best == null || gradeRank(g) > gradeRank(best)) best = g;
  return best;
}
