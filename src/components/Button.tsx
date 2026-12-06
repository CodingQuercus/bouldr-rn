import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { color, font } from '@/theme';
import { Icon, type IconName } from './Icon';

type Props = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'sticker' | 'ink' | 'plain' | 'danger';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

const SHADOW = 4;

/**
 * "sticker" is the brand button: lime, ink outline and a hard offset
 * shadow like the BouldR wordmark. It sinks into its shadow when pressed.
 */
export function Button({ label, onPress, icon, variant = 'sticker', style, disabled }: Props) {
  const v = variants[variant];
  const sticker = variant === 'sticker';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[sticker && { paddingRight: SHADOW, paddingBottom: SHADOW }, style]}
    >
      {({ pressed }) => (
        <View>
          {sticker && <View style={[styles.shadow, { borderRadius: 14 }]} />}
          <View
            style={[
              styles.body,
              v.body,
              sticker && pressed && { transform: [{ translateX: SHADOW }, { translateY: SHADOW }] },
              !sticker && pressed && { opacity: 0.7 },
              disabled && { opacity: 0.4 },
            ]}
          >
            {icon && <Icon name={icon} size={20} tint={v.text} weight={2.4} />}
            <Text style={[styles.label, { color: v.text }]}>{label}</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const variants = {
  sticker: { body: { backgroundColor: color.lime, borderWidth: 2.5, borderColor: color.ink }, text: color.ink },
  ink: { body: { backgroundColor: color.ink }, text: '#FFFFFF' },
  plain: { body: { backgroundColor: 'transparent' }, text: color.ink },
  danger: { body: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: color.danger }, text: color.danger },
} as const;

const styles = StyleSheet.create({
  shadow: {
    position: 'absolute',
    left: SHADOW,
    top: SHADOW,
    right: -SHADOW,
    bottom: -SHADOW,
    backgroundColor: color.ink,
  },
  body: {
    minHeight: 54,
    borderRadius: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: { fontFamily: font.semibold, fontSize: 16 },
});
