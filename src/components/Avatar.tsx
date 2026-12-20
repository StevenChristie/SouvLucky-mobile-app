import { StyleSheet, Text, View } from "react-native";

import { PressableScale } from "@/components/ui/PressableScale";
import { useSession } from "@/lib/session";
import { colors } from "@/theme";

/** The member's initial in a circle. A button to the account screen when `onPress` is given. */
export function Avatar({ size = 52, onPress }: { size?: number; onPress?: () => void }) {
  const { member } = useSession();
  const circle = (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{member?.name.charAt(0).toUpperCase() || "S"}</Text>
    </View>
  );
  return onPress ? (
    <PressableScale onPress={onPress} accessibilityLabel="My account">
      {circle}
    </PressableScale>
  ) : (
    circle
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.aegean, alignItems: "center", justifyContent: "center" },
  initial: { color: colors.white, fontWeight: "600" },
});
