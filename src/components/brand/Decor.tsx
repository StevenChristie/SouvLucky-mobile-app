import { Image } from "expo-image";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { space, type } from "@/theme";

const WAVES = require("@assets/images/brand/waves.png");
/** White-lettered for the dark theme; made from logo.png (the original blue logo), keeping the evil eye's colours. */
const LOGO = require("@assets/images/brand/logo-light.png");

/** The Aegean waves from the splash video, full-width. */
export function Waves({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: "100%", aspectRatio: 964 / 316 }, style]} pointerEvents="none">
      <Image source={WAVES} style={StyleSheet.absoluteFill} contentFit="fill" />
    </View>
  );
}

export function Logo({ width = 200 }: { width?: number }) {
  return <Image source={LOGO} style={{ width, aspectRatio: 528 / 172 }} contentFit="contain" accessibilityLabel="SouvLucky Greek Kitchen" />;
}

/** Heading that opens each section of a screen. */
export function SectionTitle({ title }: { title: string }) {
  return <Text style={[type.heading, styles.sectionTitle]}>{title}</Text>;
}

const styles = StyleSheet.create({
  sectionTitle: { marginBottom: space.md },
});
