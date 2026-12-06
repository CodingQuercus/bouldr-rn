import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HoldShape } from '@/components/Hold';
import { Icon, type IconName } from '@/components/Icon';
import { useI18n, type Strings } from '@/lib/i18n';
import { color, font } from '@/theme';

const tabs: Record<string, { label: keyof Strings['tabs']; icon: IconName }> = {
  index: { label: 'projects', icon: 'projects' },
  log: { label: 'log', icon: 'log' },
  settings: { label: 'settings', icon: 'settings' },
};

/** Bottom menu. The active tab sits on a small lime hold. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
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
              if (!focused) navigateToTab(route.key);
            }}
          >
            <View style={styles.iconWrap}>
              {focused && (
                <View style={StyleSheet.absoluteFill}>
                  <HoldShape
                    size={44}
                    colors={{ light: color.lime, dark: color.limeDeep, outline: color.ink, text: color.ink }}
                    stroke={6}
                  />
                </View>
              )}
              <Icon name={tab.icon} size={22} tint={focused ? color.ink : color.muted} weight={focused ? 2.5 : 2} />
            </View>
            <Text style={[styles.label, focused && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.chalk } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="log" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: color.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.line,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.medium, fontSize: 11, color: color.muted },
  labelActive: { fontFamily: font.semibold, color: color.ink },
});
