import { Text, View } from 'react-native';
import { monthName, shiftMonth, shortMonth, today } from '@/lib/dates';
import type { Route } from '@/lib/db';
import { gradeRank, hardest, parseGrade } from '@/lib/grade';
import { useGradeScale } from '@/lib/gradeScale';
import { useI18n } from '@/lib/i18n';
import { makeStyles } from '@/lib/theme';
import { font, holdColorsFor } from '@/theme';

const BAR_HEIGHT = 80;
const MIN_BAR = 26;

type Props = {
  /** Every send, newest first. */
  sends: Route[];
  /** 'all' shows the last 12 months; 'year' the months of that year. */
  kind: 'all' | 'year';
  /** The year, for kind 'year'. */
  year?: string;
};

/** Months shown, oldest first, as YYYY-MM. */
function monthsFor(kind: Props['kind'], year: string | undefined, sends: Route[]): string[] {
  const now = today().slice(0, 7);
  let start: string;
  let end: string;
  if (kind === 'year' && year) {
    start = `${year}-01`;
    end = now.startsWith(year) ? now : `${year}-12`;
  } else {
    const first = sends[sends.length - 1]?.sentAt?.slice(0, 7) ?? now;
    const yearAgo = shiftMonth(now, -11);
    start = first > yearAgo ? first : yearAgo;
    end = now;
  }
  const out: string[] = [];
  for (let m = start; m <= end; m = shiftMonth(m, 1)) out.push(m);
  return out;
}

/**
 * The hardest send of each month as a bar drawn like a hold, so you can see whether
 * you're getting stronger. Hidden until sends land in two different months.
 */
export function Progress({ sends, kind, year }: Props) {
  const styles = useStyles();
  const { t, lang } = useI18n();
  const { show } = useGradeScale();

  const months = monthsFor(kind, year, sends);
  const best = months.map((m) => hardest(sends.filter((r) => r.sentAt!.startsWith(m)).map((r) => r.grade)));
  const present = best.filter((g): g is string => !!g);
  if (present.length < 2) return null;

  const ranks = present.map(gradeRank);
  const min = Math.min(...ranks);
  const max = Math.max(...ranks);
  const height = (g: string) => MIN_BAR + (max === min ? 1 : (gradeRank(g) - min) / (max - min)) * (BAR_HEIGHT - MIN_BAR);

  const first = present[0];
  const top = hardest(present)!;
  const current = today().slice(0, 7);
  // The title above is its own heading, so the chart's label is just the months.
  const label = months
    .map((m, i) => (best[i] ? `${monthName(`${m}-01`, lang)} ${show(best[i]!)}` : null))
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.8}>
        {t.log.progressTitle}
      </Text>
      {/* Twelve narrow columns: labels only grow a little, and VoiceOver reads the chart from its label. */}
      <View style={styles.chart} accessible accessibilityLabel={label}>
        {months.map((m, i) => {
          const g = best[i];
          const colors = g ? holdColorsFor(parseGrade(g).number) : null;
          return (
            <View key={m} style={styles.column}>
              {g && colors ? (
                <>
                  <Text maxFontSizeMultiplier={1.2} style={styles.grade} numberOfLines={1}>
                    {show(g)}
                  </Text>
                  {/* Drawn like a hold: contrasting outline, light body, darker facet on top. */}
                  <View style={[styles.bar, { height: height(g), backgroundColor: colors.outline }]}>
                    <View style={[styles.body, { backgroundColor: colors.light }]}>
                      <View style={[styles.facet, { backgroundColor: colors.dark }]} />
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.empty} />
              )}
              <Text maxFontSizeMultiplier={1.2} style={[styles.month, m === current && styles.monthNow]} numberOfLines={1}>
                {shortMonth(m, lang)}
              </Text>
            </View>
          );
        })}
      </View>
      {gradeRank(top) > gradeRank(first) && <Text style={styles.caption} maxFontSizeMultiplier={1.8}>
          {t.log.progress(show(first), show(top))}
        </Text>}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.card, borderRadius: 22, marginHorizontal: 16, marginTop: 14, padding: 16 },
  title: { fontFamily: font.semibold, fontSize: 14, color: c.muted },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14 },
  column: { flex: 1, alignItems: 'center' },
  grade: { fontFamily: font.grade, fontSize: 10, color: c.textSoft, marginBottom: 4 },
  bar: { width: 18, borderRadius: 7, padding: 3 },
  body: { flex: 1, borderRadius: 4, overflow: 'hidden' },
  facet: { height: '38%' },
  empty: { width: 10, height: 3, borderRadius: 2, backgroundColor: c.line },
  month: { fontFamily: font.medium, fontSize: 10, color: c.muted, marginTop: 6 },
  monthNow: { fontFamily: font.semibold, color: c.text },
  caption: { fontFamily: font.medium, fontSize: 14, color: c.textSoft, marginTop: 12 },
}));
