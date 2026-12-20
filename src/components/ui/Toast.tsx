import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { AccessibilityInfo, Platform, StyleSheet, Text, View, type ViewProps } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { scheduleOnRN } from "react-native-worklets";

import { colors, radius, shadow, space } from "@/theme";

type IconName = keyof typeof Ionicons.glyphMap;
type ToastMessage = { id: number; message: string; icon?: IconName; color?: string };

const SHOW_MS = 1400;

/** iOS: a window of its own, above sheets. Elsewhere a full-screen layer over the app (FullWindowOverlay is iOS-only). */
const Overlay =
  Platform.OS === "ios"
    ? FullWindowOverlay
    : ({ children }: Pick<ViewProps, "children">) => (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {children}
        </View>
      );

let listener: ((t: ToastMessage) => void) | null = null;
let nextId = 0;

/** A short confirmation at the top of the screen: `toast.show("Saved to favourites", "heart", colors.terracotta)`. */
export const toast = {
  show(message: string, icon?: IconName, color?: string) {
    listener?.({ id: ++nextId, message, icon, color });
  },
};

/** Shows toasts; mount once at the root, after the navigator. It only mounts while a toast is showing. */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<ToastMessage | null>(null);
  const progress = useSharedValue(0);

  useEffect(() => {
    listener = (t) => {
      setCurrent(t);
      AccessibilityInfo.announceForAccessibility(t.message);
    };
    return () => {
      listener = null;
    };
  }, []);

  const clear = useCallback((id: number) => setCurrent((c) => (c?.id === id ? null : c)), []);

  useEffect(() => {
    if (!current) return;
    // In, wait, out; a newer toast restarts this and the older one's clear never fires.
    progress.set(
      withSequence(
        withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
        withDelay(
          SHOW_MS,
          withTiming(0, { duration: 220, easing: Easing.in(Easing.quad) }, (finished) => {
            if (finished) scheduleOnRN(clear, current.id);
          }),
        ),
      ),
    );
  }, [current, progress, clear]);

  const style = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: (1 - progress.value) * -10 }] }));

  if (!current) return null;
  return (
    <Overlay>
      <View style={[styles.wrap, { top: insets.top + space.sm }]} pointerEvents="none">
        <Animated.View style={[styles.toast, shadow.lifted, style]}>
          {current.icon && <Ionicons name={current.icon} size={16} color={current.color ?? colors.ink} />}
          <Text style={styles.text}>{current.message}</Text>
        </Animated.View>
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceHigh,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  text: { fontSize: 14, fontWeight: "600", color: colors.ink },
});
