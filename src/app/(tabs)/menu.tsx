import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MenuItemRow } from "@/components/menu/MenuItemRow";
import { DishCard, DishCarousel } from "@/components/menu/DishCarousel";
import { MENU, POPULAR, type MenuItem } from "@/data/menu";
import { haptic } from "@/lib/haptics";
import { useTabBarSpace } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { colors, radius, space, type } from "@/theme";

const MASCOT = require("@assets/images/brand/mascot.png");
const CHIP_BAR_HEIGHT = 58;
const POPULAR_ID = "popular";
/** Categories shown as a grid of photo cards; the rest are compact rows. */
const PHOTO_GRID = new Set(["gyros", "platters"]);

type Section = { id: string; title: string; desc?: string; items: MenuItem[] };

export default function MenuScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const { favourites } = useSession();
  const gridCardWidth = (useWindowDimensions().width - space.xl * 2 - space.md) / 2;

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [active, setActive] = useState(POPULAR_ID);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const chipsRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef<Record<string, number>>({});
  const chipX = useRef<Record<string, number>>({});
  // While a chip-triggered scroll animates, ignore scroll-spy updates so the chips don't flicker.
  const spyPaused = useRef(false);

  const sections = useMemo<Section[]>(() => {
    const q = query.trim().toLowerCase();
    const keep = (i: MenuItem) => (!savedOnly || favourites.includes(i.id)) && (!vegOnly || !!i.veg);
    // Popular is a shortcut to dishes listed below, so it steps aside while searching or showing saved dishes.
    const popular: Section = { id: POPULAR_ID, title: "Popular", desc: "What everyone's ordering.", items: q || savedOnly ? [] : POPULAR.filter(keep) };
    const categories = MENU.map((c) => ({
      ...c,
      items: c.items.filter((i) => keep(i) && (!q || i.name.toLowerCase().includes(q) || !!i.desc?.toLowerCase().includes(q) || c.title.toLowerCase().includes(q))),
    }));
    return [popular, ...categories].filter((s) => s.items.length > 0);
  }, [query, savedOnly, vegOnly, favourites]);

  const highlight = (id: string) => {
    setActive(id);
    const x = chipX.current[id];
    if (x !== undefined) chipsRef.current?.scrollTo({ x: Math.max(0, x - space.xl), animated: true });
  };

  const jumpTo = (id: string) => {
    haptic.select();
    spyPaused.current = true;
    setTimeout(() => (spyPaused.current = false), 600);
    highlight(id);
    const y = sectionY.current[id];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: y - CHIP_BAR_HEIGHT, animated: true });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (spyPaused.current) return;
    const y = e.nativeEvent.contentOffset.y + CHIP_BAR_HEIGHT + 24;
    let current = sections[0]?.id;
    for (const s of sections) if ((sectionY.current[s.id] ?? Infinity) <= y) current = s.id;
    if (current && current !== active) highlight(current);
  };

  const closeSearch = () => {
    setSearching(false);
    setQuery("");
  };

  const sectionChip = (s: Section) => (
    <View key={s.id} onLayout={(e) => (chipX.current[s.id] = e.nativeEvent.layout.x)}>
      <Chip label={s.title} active={active === s.id} onPress={() => jumpTo(s.id)} />
    </View>
  );
  const [first, ...rest] = sections;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        stickyHeaderIndices={[1]}
        onScroll={onScroll}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        {/* 0 — title, or the search field while searching */}
        <View style={styles.top}>
          {searching ? (
            <View style={styles.titleRow}>
              <View style={styles.search}>
                <Ionicons name="search" size={18} color={colors.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search gyros, meze, platters…"
                  placeholderTextColor={colors.muted}
                  style={styles.searchInput}
                  returnKeyType="search"
                  clearButtonMode="while-editing"
                  autoCorrect={false}
                  autoFocus
                />
              </View>
              <Pressable onPress={closeSearch} hitSlop={10} accessibilityRole="button">
                <Text style={styles.cancel}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.titleRow}>
              <Text style={type.hero}>Menu</Text>
              <Pressable style={styles.searchButton} onPress={() => setSearching(true)} accessibilityRole="button" accessibilityLabel="Search the menu">
                <Ionicons name="search" size={20} color={colors.ink} />
              </Pressable>
            </View>
          )}
        </View>

        {/* 1 — sticky chips: Popular, the filters, then each category */}
        <View style={styles.chipBar}>
          <ScrollView ref={chipsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {first?.id === POPULAR_ID && sectionChip(first)}
            <Chip
              label="Saved"
              icon={savedOnly ? "heart" : "heart-outline"}
              active={savedOnly}
              onPress={() => {
                haptic.select();
                setSavedOnly((s) => !s);
              }}
            />
            <Chip
              label="Vegetarian"
              icon={vegOnly ? "leaf" : "leaf-outline"}
              active={vegOnly}
              onPress={() => {
                haptic.select();
                setVegOnly((v) => !v);
              }}
            />
            {(first?.id === POPULAR_ID ? rest : sections).map(sectionChip)}
          </ScrollView>
        </View>

        {/* 2… — sections */}
        {sections.map((s) => (
          <Animated.View
            key={s.id}
            layout={LinearTransition.duration(250)}
            entering={FadeIn.duration(250)}
            style={styles.section}
            onLayout={(e) => (sectionY.current[s.id] = e.nativeEvent.layout.y)}
          >
            <Text style={[type.heading, styles.sectionHeader]}>{s.title}</Text>
            {s.desc && <Text style={[type.caption, styles.sectionDesc]}>{s.desc}</Text>}
            {s.id === POPULAR_ID ? (
              <View style={styles.bleed}>
                <DishCarousel items={s.items} />
              </View>
            ) : PHOTO_GRID.has(s.id) ? (
              <View style={styles.grid}>
                {s.items.map((item) => (
                  <DishCard key={item.id} item={item} width={gridCardWidth} />
                ))}
              </View>
            ) : (
              s.items.map((item) => <MenuItemRow key={item.id} item={item} />)
            )}
          </Animated.View>
        ))}

        {sections.length === 0 && (
          <View style={styles.empty}>
            <Image source={MASCOT} style={{ width: 130, height: 130 }} contentFit="contain" />
            <Text style={[type.heading, { marginTop: space.md }]}>{savedOnly ? "No favourites yet" : "Nothing found"}</Text>
            <Text style={[type.body, { textAlign: "center", marginTop: space.xs }]}>
              {savedOnly
                ? "Tap the heart on any dish to save it here."
                : query
                  ? `We couldn't find "${query}". Try another dish.`
                  : "No dishes match these filters."}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/** Every chip shares one look; the selected one turns white, like a lit-up tab. */
function Chip({ label, active, onPress, icon }: { label: string; active: boolean; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  const color = active ? colors.background : colors.inkSoft;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" aria-selected={active} style={[styles.chip, active && styles.chipActive]}>
      {icon && <Ionicons name={icon} size={14} color={color} />}
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.sm },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md, minHeight: 46 },
  searchButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    height: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.ink, height: "100%" },
  cancel: { color: colors.accent, fontWeight: "600", fontSize: 15 },
  chipBar: { height: CHIP_BAR_HEIGHT, backgroundColor: colors.background, justifyContent: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  chips: { paddingHorizontal: space.xl, gap: space.sm, alignItems: "center" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.ink },
  chipText: { fontSize: 14, fontWeight: "600" },
  section: { paddingHorizontal: space.xl, paddingTop: space.xxl },
  sectionHeader: { marginBottom: space.xs },
  sectionDesc: { marginBottom: space.xs },
  bleed: { marginHorizontal: -space.xl, marginTop: space.sm },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.md, marginTop: space.sm },
  empty: { alignItems: "center", paddingHorizontal: space.xxl, paddingTop: space.xxl },
});
