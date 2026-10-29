import { Image } from "expo-image";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { space, type } from "@/theme";

const WAVES = require("@assets/images/brand/waves.png");
const LOGO = require("@assets/images/brand/logo.png");

/** The Aegean waves from the splash video, full-width. */
export function Waves({ style, height }: { style?: StyleProp<ViewStyle>; height?: number }) {
  return (
    <View style={[{ width: "100%", height: height, aspectRatio: height ? undefined : 964 / 316 }, style]} pointerEvents="none">
      <Image source={WAVES} style={StyleSheet.absoluteFill} contentFit="fill" />
    </View>
  );
}

export function Logo({ width = 200 }: { width?: number }) {
  return <Image source={LOGO} style={{ width, aspectRatio: 528 / 172 }} contentFit="contain" accessibilityLabel="SouvLucky Greek Kitchen" />;
}

/** Heading that opens each section of a screen, with an optional action on the right. */
export function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={[type.heading, { flex: 1 }]}>{title}</Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: "row", alignItems: "flex-end", marginBottom: space.md, gap: space.md },
});
