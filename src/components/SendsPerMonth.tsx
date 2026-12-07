import { Text, View } from 'react-native';
import { monthName, shiftMonth, shortMonth, today } from '@/lib/dates';
import type { Route } from '@/lib/db';
import { useI18n } from '@/lib/i18n';
import { makeStyles } from '@/lib/theme';
import { font } from '@/theme';

const BAR_HEIGHT = 80;
const MIN_BAR = 8;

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
 * How many routes you sent each month, one bar per month, so you can see how steadily you
 * climb. Bars count sends; grades live in the pyramid. Hidden until sends land in two months.
 */
export function SendsPerMonth({ sends, kind, year }: Props) {
  const styles = useStyles();
  const { t, lang } = useI18n();

  const months = monthsFor(kind, year, sends);
  const counts = months.map((m) => sends.filter((r) => r.sentAt!.startsWith(m)).length);
  if (counts.filter((n) => n > 0).length < 2) return null;

  const peak = Math.max(...counts);
  // Only name the best month when one month stands out.
  const best = counts.filter((n) => n === peak).length === 1 ? months[counts.indexOf(peak)] : null;
  const current = today().slice(0, 7);
  // The title above is its own heading, so the chart's label is just the months.
  const label = months
    .map((m, i) => (counts[i] > 0 ? `${monthName(`${m}-01`, lang)} ${counts[i]} ${t.log.sends(counts[i])}` : null))
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.8}>
        {t.log.perMonthTitle}
      </Text>
      {/* Twelve narrow columns: labels only grow a little, and VoiceOver reads the chart from its label. */}
      <View style={styles.chart} accessible accessibilityLabel={label}>
        {months.map((m, i) => {
          const n = counts[i];
          return (
            <View key={m} style={styles.column}>
              {n > 0 ? (
                <>
                  <Text maxFontSizeMultiplier={1.2} style={styles.count} numberOfLines={1}>
                    {n}
                  </Text>
                  <View style={[styles.bar, { height: Math.max(MIN_BAR, (n / peak) * BAR_HEIGHT) }]} />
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
      {best && (
        <Text style={styles.caption} maxFontSizeMultiplier={1.8}>
          {t.log.mostIn(monthName(`${best}-01`, lang), peak)}
        </Text>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.card, borderRadius: 22, marginHorizontal: 16, marginTop: 14, padding: 16 },
  title: { fontFamily: font.semibold, fontSize: 14, color: c.muted },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14 },
  column: { flex: 1, alignItems: 'center' },
  count: { fontFamily: font.grade, fontSize: 11, color: c.textSoft, marginBottom: 4 },
  // Lime with an ink outline, like the sticker buttons: a plain amount, not a grade colour.
  bar: { width: 18, borderRadius: 6, borderWidth: 2, borderColor: c.ink, backgroundColor: c.lime },
  empty: { width: 10, height: 3, borderRadius: 2, backgroundColor: c.line },
  month: { fontFamily: font.medium, fontSize: 10, color: c.muted, marginTop: 6 },
  monthNow: { fontFamily: font.semibold, color: c.text },
  caption: { fontFamily: font.medium, fontSize: 14, color: c.textSoft, marginTop: 12 },
}));
