import type { Lang } from './i18n';

const months: Record<Lang, string[]> = {
  sv: ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** A date's day as YYYY-MM-DD in local time. */
export function fromDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A YYYY-MM-DD as a date, at noon so clock changes can't push it to another day. */
export function toDate(day: string): Date {
  const { y, m, d } = parts(day);
  return new Date(y, m - 1, d, 12);
}

/** Today as YYYY-MM-DD in local time. */
export function today(): string {
  return fromDate(new Date());
}

function parts(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m, d };
}

/** "21 maj" / "May 21", with the year added when it isn't this year. */
export function formatDay(day: string, lang: Lang): string {
  if (!day) return '';
  const { y, m, d } = parts(day);
  const year = y !== new Date().getFullYear();
  if (lang === 'en') return `${months.en[m - 1].slice(0, 3)} ${d}${year ? `, ${y}` : ''}`;
  return `${d} ${months.sv[m - 1]}${year ? ` ${y}` : ''}`;
}

/** "Dec 4" / "4 dec", for tight spots like chart labels. */
export function formatShort(day: string, lang: Lang): string {
  const { m, d } = parts(day);
  const month = months[lang][m - 1].slice(0, 3);
  return lang === 'en' ? `${month} ${d}` : `${d} ${month}`;
}

/** "November 2026" – used for grouping the log. */
export function formatMonth(day: string, lang: Lang): string {
  const { y, m } = parts(day);
  const name = months[lang][m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${y}`;
}

/** A month as it reads mid-sentence: "November" / "november", with the year if it isn't this year. */
export function monthName(day: string, lang: Lang): string {
  const { y, m } = parts(day);
  const name = months[lang][m - 1];
  return y === new Date().getFullYear() ? name : `${name} ${y}`;
}

/** Whole days from one YYYY-MM-DD to a later one. */
export function daysBetween(from: string, to: string): number {
  const a = parts(from);
  const b = parts(to);
  const ms = new Date(b.y, b.m - 1, b.d).getTime() - new Date(a.y, a.m - 1, a.d).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}

/** Days between a YYYY-MM-DD and today. */
export function daysSince(day: string): number {
  return daysBetween(day, today());
}

/** A YYYY-MM-DD a number of days back from today. */
export function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return fromDate(d);
}

/** "Dec" / "dec" for a YYYY-MM or YYYY-MM-DD, for chart labels. */
export function shortMonth(day: string, lang: Lang): string {
  return months[lang][parts(day).m - 1].slice(0, 3);
}

/** A YYYY-MM moved a number of months forward or back. */
export function shiftMonth(ym: string, delta: number): string {
  const { y, m } = parts(ym);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
