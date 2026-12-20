import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { EvilEye } from "@/components/brand/EvilEye";
import { formatPrice, type MenuItem } from "@/data/menu";
import { colors, radius, space } from "@/theme";
import { FavouriteButton } from "./FavouriteButton";

const openDish = (id: string) => router.push({ pathname: "/menu/[id]", params: { id } });

/**
 * A full-width, side-scrolling row of photo cards: Popular on the menu, "More from…" on a dish page.
 * Tapping a card opens that dish, unless `onSelect` handles it (e.g. to show it in the same sheet).
 */
export function DishCarousel({ items, onSelect = openDish }: { items: MenuItem[]; onSelect?: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {items.map((item) => (
        <DishCard key={item.id} item={item} onSelect={onSelect} />
      ))}
    </ScrollView>
  );
}

/** A dish as a photo card. Tapping it opens the dish, unless `onSelect` handles it. */
export function DishCard({ item, onSelect = openDish, width = 210 }: { item: MenuItem; onSelect?: (id: string) => void; width?: number }) {
  return (
    <View>
      <Pressable
        style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
        onPress={() => onSelect(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${formatPrice(item.price)}`}
      >
        <View style={styles.photo}>
          {item.image ? <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <EvilEye size={44} />}
        </View>
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.price}>{formatPrice(item.price)}</Text>
        </View>
      </Pressable>
      {/* Sibling of the card, not a child, so buttons are never nested. */}
      <View style={styles.fav}>
        <FavouriteButton itemId={item.id} size={18} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Bleeds to the screen edges while the first and last cards line up with the page padding.
  row: { gap: space.md, paddingHorizontal: space.xl, paddingTop: space.xs },
  card: { borderRadius: radius.md, backgroundColor: colors.surface, overflow: "hidden" },
  pressed: { opacity: 0.7 },
  photo: { height: 140, backgroundColor: colors.skySoft, alignItems: "center", justifyContent: "center" },
  body: { padding: space.md },
  name: { fontSize: 15, fontWeight: "600", color: colors.ink },
  price: { fontSize: 14, fontWeight: "600", color: colors.accent, marginTop: 2 },
  fav: { position: "absolute", top: space.xs + 8, right: 8, backgroundColor: colors.background, borderRadius: 16, padding: 5 },
});
