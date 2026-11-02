import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useRef, useState } from "react";
import { FlatList, Linking, Platform, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BranchMap } from "@/components/BranchMap";
import { UberEatsButton } from "@/components/OrderOnline";
import { Button } from "@/components/ui/Button";
import { BRANCHES, openStatus, type Branch } from "@/data/locations";
import { useMinuteClock } from "@/lib/clock";
import { haptic } from "@/lib/haptics";
import { useTabBarHeight } from "@/lib/layout";
import { colors, radius, shadow, space, type } from "@/theme";

function openDirections(b: Branch) {
  const { latitude, longitude } = b.coords;
  const label = encodeURIComponent(b.name);
  const url =
    Platform.OS === "ios"
      ? `http://maps.apple.com/?daddr=${latitude},${longitude}&q=${label}`
      : Platform.OS === "android"
        ? `geo:0,0?q=${latitude},${longitude}(${label})`
        : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  Linking.openURL(url);
}

export default function LocationsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Branch>>(null);
  const [active, setActive] = useState(0);

  const cardWidth = width - space.xl * 2;
  const snap = cardWidth + space.md;
  const now = useMinuteClock();
  const statuses = useMemo(() => BRANCHES.map((b) => openStatus(b, now)), [now]);

  const focus = (index: number, scrollList = false) => {
    setActive(index);
    haptic.select();
    if (scrollList) listRef.current?.scrollToIndex({ index, animated: true });
  };

  return (
    <View style={styles.root}>
      <BranchMap branches={BRANCHES} active={active} onSelect={(i) => focus(i, true)} padding={{ top: insets.top + 60, bottom: tabBarHeight + 330 }} />

      <LinearGradient colors={[colors.background, "rgba(16,26,56,0)"]} style={[styles.topFade, { height: insets.top + 110 }]} pointerEvents="none" />
      <View style={[styles.title, { top: insets.top + space.md }]} pointerEvents="none">
        <Text style={type.hero}>Visit us</Text>
      </View>

      <View style={[styles.cards, { bottom: tabBarHeight + space.md }]}>
        <FlatList
          ref={listRef}
          data={BRANCHES}
          horizontal
          keyExtractor={(b) => b.id}
          showsHorizontalScrollIndicator={false}
          snapToInterval={snap}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}
          getItemLayout={(_, index) => ({ length: snap, offset: snap * index, index })}
          onMomentumScrollEnd={(e) => {
            const index = Math.round(e.nativeEvent.contentOffset.x / snap);
            if (index !== active && BRANCHES[index]) focus(index);
          }}
          renderItem={({ item, index }) => {
            const status = statuses[index];
            return (
              <View style={[styles.card, shadow.lifted, { width: cardWidth }]}>
                <View style={styles.cardTop}>
                  <Image source={item.photo} style={styles.photo} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={type.heading} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View style={styles.status}>
                      <View style={[styles.dot, { backgroundColor: status.open ? colors.uberEats : colors.terracotta }]} />
                      <Text style={styles.statusText}>{status.label}</Text>
                    </View>
                  </View>
                </View>
                <Info icon="location-outline" text={item.address} />
                <Info icon="time-outline" text={item.hoursLabel} />
                <View style={styles.actions}>
                  <Button label="Directions" icon="navigate" onPress={() => openDirections(item)} style={{ flex: 1 }} />
                  <Button
                    label="Call"
                    icon="call"
                    variant="secondary"
                    onPress={() => Linking.openURL(`tel:${item.phone.replace(/\s/g, "")}`)}
                    style={{ flex: 1 }}
                  />
                </View>
                {item.uberEatsUrl && <UberEatsButton branch={item} />}
              </View>
            );
          }}
        />
        <View style={styles.dots}>
          {BRANCHES.map((b, i) => (
            <View key={b.id} style={[styles.pageDot, i === active && styles.pageDotActive]} />
          ))}
        </View>
      </View>
    </View>
  );
}

function Info({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.info}>
      <Ionicons name={icon} size={17} color={colors.muted} />
      <Text style={[type.body, { flex: 1, fontSize: 14 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topFade: { position: "absolute", top: 0, left: 0, right: 0 },
  title: { position: "absolute", left: space.xl },
  cards: { position: "absolute", left: 0, right: 0 },
  card: { backgroundColor: colors.background, borderRadius: radius.lg, padding: space.lg, gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  cardTop: { flexDirection: "row", gap: space.md, alignItems: "center", marginBottom: space.xs },
  photo: { width: 60, height: 60, borderRadius: 12 },
  status: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, marginTop: 4 },
  statusText: { fontSize: 13, fontWeight: "500", color: colors.inkSoft },
  dot: { width: 7, height: 7, borderRadius: 4 },
  info: { flexDirection: "row", gap: space.sm, alignItems: "flex-start" },
  actions: { flexDirection: "row", gap: space.sm, marginTop: space.sm },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: space.md },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(142,193,242,0.35)" },
  pageDotActive: { width: 18, backgroundColor: colors.ink },
});
