import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '@/lib/theme';
import { font, type Palette } from '@/theme';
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
  const { c } = useTheme();
  const styles = useStyles();
  const v = variants(c)[variant];
  const sticker = variant === 'sticker';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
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
            <Text maxFontSizeMultiplier={1.5} style={[styles.label, { color: v.text }]}>
              {label}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const variants = (c: Palette) => ({
  sticker: { body: { backgroundColor: c.lime, borderWidth: 2.5, borderColor: c.ink }, text: c.ink },
  ink: { body: { backgroundColor: c.inverse }, text: c.onInverse },
  plain: { body: { backgroundColor: 'transparent' }, text: c.text },
  danger: { body: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: c.danger }, text: c.danger },
});

const useStyles = makeStyles((c) => ({
  shadow: {
    position: 'absolute',
    left: SHADOW,
    top: SHADOW,
    right: -SHADOW,
    bottom: -SHADOW,
    backgroundColor: c.stickerShadow,
  },
  body: {
    minHeight: 54,
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: { fontFamily: font.semibold, fontSize: 16 },
}));
