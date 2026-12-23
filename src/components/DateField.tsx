import DateTimePicker from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { formatDay, fromDate, toDate } from '@/lib/dates';
import { useI18n } from '@/lib/i18n';
import { makeStyles, useTheme } from '@/lib/theme';
import { font } from '@/theme';

type Props = {
  label: string;
  /** YYYY-MM-DD, like min and max. */
  value: string;
  min?: string;
  max: string;
  onChange: (day: string) => void;
};

/** A day picked with the system's own picker: a calendar from the date on iOS, a dialog on Android. */
export function DateField({ label, value, min, max, onChange }: Props) {
  const { c, scheme } = useTheme();
  const styles = useStyles();
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);

  const picker = {
    mode: 'date',
    value: toDate(value),
    minimumDate: min ? toDate(min) : undefined,
    maximumDate: toDate(max),
    themeVariant: scheme,
  } as const;

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.row}>
        <Text style={styles.label} maxFontSizeMultiplier={1.8}>
          {label}
        </Text>
        {/* In the app's language, which can differ from the phone's. */}
        <DateTimePicker {...picker} display="compact" locale={lang} accentColor={c.text} onValueChange={(_, date) => onChange(fromDate(date))} />
      </View>
    );
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatDay(value, lang)}`}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
      >
        <Text style={styles.label} maxFontSizeMultiplier={1.8}>
          {label}
        </Text>
        <Text style={styles.value} maxFontSizeMultiplier={1.8}>
          {formatDay(value, lang)}
        </Text>
      </Pressable>
      {open && (
        <DateTimePicker
          {...picker}
          presentation="dialog"
          positiveButton={{ label: t.common.done }}
          negativeButton={{ label: t.common.cancel }}
          onValueChange={(_, date) => {
            setOpen(false);
            onChange(fromDate(date));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 6,
    minHeight: 50,
    marginTop: 22,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: c.card,
  },
  label: { fontFamily: font.semibold, fontSize: 14, color: c.text },
  value: { fontFamily: font.regular, fontSize: 16, color: c.text },
}));
