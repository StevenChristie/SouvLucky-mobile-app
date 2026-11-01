import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Linking, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { PressableScale } from "@/components/ui/PressableScale";
import { BRANCHES, type Branch } from "@/data/locations";
import { colors, radius, shadow, space, type } from "@/theme";

/** Uber's logo for dark backgrounds: white "Uber", green "Eats". */
const UBER_EATS_LOGO = require("@assets/images/brand/uber-eats.png");
const LOGO_ASPECT = 1056 / 174;

/** Opens the branch's Uber Eats store — in the Uber Eats app if installed, otherwise the website. */
const openUberEats = (branch: Branch) => branch.uberEatsUrl && Linking.openURL(branch.uberEatsUrl);

function UberEatsLogo({ height }: { height: number }) {
  return <Image source={UBER_EATS_LOGO} style={{ height, width: height * LOGO_ASPECT }} contentFit="contain" accessibilityLabel="Uber Eats" />;
}

/** Green-outlined button to the branch on Uber Eats: "Order on [logo]", or `label` where the logo is already nearby. */
export function UberEatsButton({ branch, label, style }: { branch: Branch; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <PressableScale style={[styles.button, style]} onPress={() => openUberEats(branch)} accessibilityLabel={`Order from ${branch.name} on Uber Eats`}>
      {label ? (
        <Text style={styles.buttonText}>{label}</Text>
      ) : (
        <>
          <Text style={styles.buttonText}>Order on</Text>
          <UberEatsLogo height={15} />
        </>
      )}
      <Ionicons name="open-outline" size={14} color={colors.uberEats} />
    </PressableScale>
  );
}

/** "Craving SouvLucky at home?" card with an Uber Eats button per branch that delivers. */
export function OrderOnline() {
  const branches = BRANCHES.filter((b) => b.uberEatsUrl);
  if (branches.length === 0) return null;

  return (
    <View style={[styles.card, shadow.soft]}>
      <UberEatsLogo height={20} />
      <View>
        <Text style={type.label}>Craving SouvLucky at home?</Text>
        <Text style={[type.caption, { marginTop: 2 }]}>Get it delivered from your nearest branch.</Text>
      </View>
      <View style={styles.buttons}>
        {branches.map((b) => (
          <UberEatsButton key={b.id} branch={b} label={b.short} style={{ flex: 1 }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg, gap: space.md },
  buttons: { flexDirection: "row", gap: space.sm },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.uberEats,
  },
  buttonText: { fontWeight: "700", color: colors.ink, fontSize: 14 },
});
