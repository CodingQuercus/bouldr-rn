import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HoldShape } from '@/components/Hold';
import { Icon, type IconName } from '@/components/Icon';
import { useI18n, type Strings } from '@/lib/i18n';
import { makeStyles, useTheme } from '@/lib/theme';
import { useReportBottomBar } from '@/lib/undo';
import { font } from '@/theme';

const tabs: Record<string, { label: keyof Strings['tabs']; icon: IconName }> = {
  index: { label: 'projects', icon: 'projects' },
  log: { label: 'log', icon: 'log' },
  settings: { label: 'settings', icon: 'settings' },
};

/** Bottom menu. The active tab sits on a small lime hold. */
function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const reportBar = useReportBottomBar();
  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}
      onLayout={(e) => reportBar('(tabs)', e.nativeEvent.layout.height)}
    >
      {state.routes.map((route, index) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const label = t.tabs[tab.label];
        return (
          <Pressable
            key={route.key}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => {
              // Screens listen for this: tapping the tab you're on scrolls it to the top.
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          >
            <View style={styles.iconWrap}>
              {focused && (
                <View style={StyleSheet.absoluteFill}>
                  <HoldShape
                    size={44}
                    colors={{ light: c.lime, dark: c.limeDeep, outline: c.ink }}
                    stroke={6}
                  />
                </View>
              )}
              <Icon name={tab.icon} size={22} tint={focused ? c.ink : c.muted} weight={focused ? 2.5 : 2} />
            </View>
            {/* Three tabs share the width: the labels grow, but not past what fits. */}
            <Text maxFontSizeMultiplier={1.6} numberOfLines={1} style={[styles.label, focused && styles.labelActive]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="log" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const useStyles = makeStyles((c) => ({
  bar: {
    flexDirection: 'row',
    backgroundColor: c.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.line,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.medium, fontSize: 11, color: c.muted },
  labelActive: { fontFamily: font.semibold, color: c.text },
}));
