import { Pressable, Text } from 'react-native';
import { tick } from '@/lib/haptics';
import { makeStyles } from '@/lib/theme';
import { font } from '@/theme';

/** Pill used for sorting and filtering lists. The active one is solid ink. */
export function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => {
        if (active) return;
        tick();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.active]}
    >
      <Text maxFontSizeMultiplier={1.8} style={[styles.text, active && styles.textActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  chip: {
    paddingHorizontal: 14,
    minHeight: 34,
    paddingVertical: 6,
    borderRadius: 17,
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: c.line,
    backgroundColor: c.card,
  },
  active: { backgroundColor: c.selected, borderColor: c.selected },
  text: { fontFamily: font.medium, fontSize: 14, color: c.textSoft },
  textActive: { color: c.onSelected },
}));
