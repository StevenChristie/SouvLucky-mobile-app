import { Image } from "expo-image";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

const WAVES = require("@assets/images/brand/waves.png");
/** White-lettered for the dark theme, keeping the evil eye's colours. */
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

