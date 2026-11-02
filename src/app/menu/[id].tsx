import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { goBack } from "@/lib/navigation";
import { EvilEye } from "@/components/brand/EvilEye";
import { DishCarousel } from "@/components/menu/DishCarousel";
import { FavouriteButton } from "@/components/menu/FavouriteButton";
import { Button } from "@/components/ui/Button";
import { formatPrice, getMenuItem, goesWellWith, moreFrom } from "@/data/menu";
import { colors, radius, space, type } from "@/theme";

export default function MenuItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getMenuItem(id);
  // The photo grows with the screen, so the full-height sheet is filled on bigger phones too.
  const photoHeight = Math.max(300, Math.round(useWindowDimensions().height * 0.4));

  if (!item) {
    return (
      <View style={styles.missing}>
        <Text style={type.heading}>Dish not found</Text>
        <Button label="Back to menu" variant="secondary" onPress={() => goBack("/menu")} style={{ marginTop: space.lg }} />
      </View>
    );
  }

  const combo = item.combo ? getMenuItem(item.combo) : undefined;
  const sides = goesWellWith(item.id);
  const more = moreFrom(item.id);
  // Suggestions open in this same sheet.
  const show = (next: string) => router.setParams({ id: next });

  return (
    <ScrollView key={item.id} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <View style={[styles.photo, { height: photoHeight }]}>
        {item.image ? <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <EvilEye size={72} />}
        {/* The photo melts into the page, so the name below reads as part of it. */}
        <LinearGradient colors={["rgba(16,26,56,0)", colors.background]} locations={[0.45, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <Pressable style={[styles.roundButton, styles.close]} onPress={() => goBack("/menu")} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
          <Ionicons name="close" size={22} color={colors.ink} />
        </Pressable>
        <View style={[styles.roundButton, styles.fav]}>
          <FavouriteButton itemId={item.id} size={22} />
        </View>
      </View>

      <Animated.View entering={FadeIn.duration(300)} style={styles.content}>
        <View style={styles.chips}>
          <Chip label={item.category} color={colors.accent} />
          {item.veg && <Chip icon="leaf" label="Vegetarian" color={colors.olive} />}
          {item.popular && <Chip icon="flame" label="Popular" color={colors.gold} />}
        </View>

        <View style={styles.titleRow}>
          <Text style={[type.title, { flex: 1 }]}>{item.name}</Text>
          <View style={styles.pricePill}>
            <Text style={styles.price}>{formatPrice(item.price)}</Text>
          </View>
        </View>
        {item.desc && <Text style={[type.body, styles.desc]}>{item.desc}</Text>}

        {combo && (
          <Pressable style={({ pressed }) => [styles.combo, pressed && styles.pressed]} onPress={() => show(combo.id)} accessibilityRole="button">
            <View style={styles.comboIcon}>
              <Ionicons name="fast-food-outline" size={22} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.label}>Make it a combo</Text>
              <Text style={[type.caption, { marginTop: 2 }]}>Add half a portion of chips and a soft drink</Text>
            </View>
            <Text style={styles.comboPrice}>+{formatPrice(combo.price - item.price)}</Text>
          </Pressable>
        )}

        {sides.length > 0 && (
          <View style={styles.section}>
            <Text style={[type.heading, { marginBottom: space.md }]}>Goes well with</Text>
            <View style={styles.sides}>
              {sides.map((side) => (
                <Pressable
                  key={side.id}
                  style={({ pressed }) => [styles.side, pressed && styles.pressed]}
                  onPress={() => show(side.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${side.name}, ${formatPrice(side.price)}`}
                >
                  <View style={styles.sidePhoto}>
                    {side.image ? <Image source={side.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <EvilEye size={28} />}
                  </View>
                  <View style={styles.sideBody}>
                    <Text style={styles.sideName} numberOfLines={2}>
                      {side.name}
                    </Text>
                    <Text style={styles.sidePrice}>{formatPrice(side.price)}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {more.length > 0 && (
          <View style={styles.section}>
            <Text style={[type.heading, { marginBottom: space.sm }]}>More from {item.category}</Text>
            <View style={styles.bleed}>
              <DishCarousel items={more} onSelect={show} />
            </View>
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

function Chip({ icon, label, color }: { icon?: keyof typeof Ionicons.glyphMap; label: string; color: string }) {
  return (
    <View style={[styles.chip, { borderColor: color }]}>
      {icon && <Ionicons name={icon} size={12} color={color} />}
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
  photo: { backgroundColor: colors.skySoft, alignItems: "center", justifyContent: "center" },
  roundButton: { position: "absolute", top: space.lg, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  close: { left: space.lg },
  fav: { right: space.lg },
  // Pulled up over the faded bottom of the photo.
  content: { paddingHorizontal: space.xl, marginTop: -space.xxl },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: "600" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.md, marginTop: space.md },
  pricePill: { backgroundColor: colors.skySoft, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  price: { fontSize: 17, fontWeight: "600", color: colors.accent },
  desc: { marginTop: space.sm },
  pressed: { opacity: 0.7 },
  combo: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    marginTop: space.xl,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  comboIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" },
  comboPrice: { fontSize: 15, fontWeight: "600", color: colors.gold },
  section: { marginTop: space.xl },
  bleed: { marginHorizontal: -space.xl },
  sides: { flexDirection: "row", gap: space.sm },
  side: { flex: 1, borderRadius: radius.md, backgroundColor: colors.surface, overflow: "hidden" },
  sidePhoto: { height: 80, backgroundColor: colors.skySoft, alignItems: "center", justifyContent: "center" },
  sideBody: { padding: space.sm },
  sideName: { fontSize: 13, fontWeight: "600", color: colors.ink, minHeight: 34 },
  sidePrice: { fontSize: 12, fontWeight: "700", color: colors.accent, marginTop: 2 },
});
