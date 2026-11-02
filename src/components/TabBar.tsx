import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { haptic } from "@/lib/haptics";
import { TAB_BAR_HEIGHT } from "@/lib/layout";
import { colors } from "@/theme";

type IconName = keyof typeof Ionicons.glyphMap;

const ICONS: Record<string, [active: IconName, idle: IconName]> = {
  index: ["home", "home-outline"],
  menu: ["restaurant", "restaurant-outline"],
  rewards: ["gift", "gift-outline"],
  locations: ["location", "location-outline"],
};

/** A full-width bar on frosted glass (solid on Android), with the selected tab in white. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {Platform.OS === "ios" && <BlurView intensity={50} tint="dark" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, styles.tint]} />

      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const [activeIcon, idleIcon] = ICONS[route.name] ?? ["ellipse", "ellipse-outline"];
        const color = focused ? colors.white : colors.muted;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            aria-selected={focused}
            accessibilityLabel={label}
            style={styles.tab}
            onPress={() => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                haptic.select();
                navigateToTab(route.key);
              }
            }}
            onLongPress={() => emitter.emit({ type: "tabLongPress", target: route.key })}
          >
            <Ionicons name={focused ? activeIcon : idleIcon} size={24} color={color} />
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  tint: { backgroundColor: Platform.OS === "ios" ? "rgba(16,26,56,0.78)" : colors.background },
  tab: { flex: 1, height: TAB_BAR_HEIGHT, alignItems: "center", justifyContent: "center", gap: 3 },
  label: { fontSize: 11, fontWeight: "500" },
});
