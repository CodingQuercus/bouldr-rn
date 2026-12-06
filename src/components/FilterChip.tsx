import { Pressable, StyleSheet, Text } from 'react-native';
import { tick } from '@/lib/haptics';
import { color, font } from '@/theme';

/** Pill used for sorting and filtering lists. The active one is solid ink. */
export function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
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
      <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: color.line,
    backgroundColor: color.card,
  },
  active: { backgroundColor: color.ink, borderColor: color.ink },
  text: { fontFamily: font.medium, fontSize: 14, color: color.inkSoft },
  textActive: { color: '#FFFFFF' },
});
