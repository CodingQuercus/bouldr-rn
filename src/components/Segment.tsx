import { Pressable, Text, View } from 'react-native';
import { tick } from '@/lib/haptics';
import { makeStyles } from '@/lib/theme';
import { font } from '@/theme';

type Props<T extends string> = {
  /** What's being chosen, for VoiceOver. */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
};

/** A row of choices where one is picked, like iOS's segmented control. */
export function Segment<T extends string>({ label, options, value, onChange }: Props<T>) {
  const styles = useStyles();
  return (
    <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (active) return;
              tick();
              onChange(o.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[styles.item, active && styles.itemActive]}
          >
            {/* Up to three choices share one row: they grow, but keep their words whole. */}
            <Text maxFontSizeMultiplier={1.5} style={[styles.text, active && styles.textActive]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  segment: { flexDirection: 'row', backgroundColor: c.card, borderRadius: 16, marginHorizontal: 16, padding: 4, gap: 4 },
  item: { flex: 1, minHeight: 42, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemActive: { backgroundColor: c.selected },
  text: { fontFamily: font.medium, fontSize: 15, color: c.textSoft, textAlign: 'center' },
  textActive: { fontFamily: font.semibold, color: c.onSelectedAccent },
}));
