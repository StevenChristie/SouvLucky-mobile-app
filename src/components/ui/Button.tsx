import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";

import { colors, radius } from "@/theme";
import { PressableScale } from "./PressableScale";

type Variant = "primary" | "secondary" | "gold" | "ghost";

type Props = {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

const palette: Record<Variant, { bg: string; fg: string }> = {
  primary: { bg: colors.aegean, fg: colors.white },
  secondary: { bg: colors.surface, fg: colors.ink },
  // Navy, not white: white text on gold is too faint to read.
  gold: { bg: colors.gold, fg: colors.navy },
  ghost: { bg: "transparent", fg: colors.accent },
};

export function Button({ label, onPress, icon, variant = "primary", disabled, style }: Props) {
  const p = palette[variant];
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      aria-disabled={disabled}
      style={[styles.base, { backgroundColor: p.bg, opacity: disabled ? 0.45 : 1 }, variant === "ghost" && styles.ghost, style]}
    >
      {icon && <Ionicons name={icon} size={18} color={p.fg} />}
      <Text style={[styles.label, { color: p.fg }]}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.md,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ghost: { height: 44 },
  label: { fontSize: 16, fontWeight: "600" },
});
