import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, Linking, Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { EvilEye } from "@/components/brand/EvilEye";
import { SectionTitle } from "@/components/brand/Decor";
import { FavouriteButton } from "@/components/menu/FavouriteButton";
import { NewsCard } from "@/components/news/NewsCard";
import { OrderOnline } from "@/components/OrderOnline";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { BRANCHES, openStatus } from "@/data/locations";
import { formatPrice, POPULAR } from "@/data/menu";
import { SOCIALS } from "@/data/socials";
import { useMinuteClock } from "@/lib/clock";
import { useTabBarSpace } from "@/lib/layout";
import { useNews } from "@/lib/news";
import { STAMPS_PER_CARD, useSession } from "@/lib/session";
import { colors, fonts, radius, shadow, space, type } from "@/theme";

const HERO = require("@assets/images/photos/food-spread.jpg");
const MASCOT = require("@assets/images/brand/mascot.png");

function greeting(now: Date) {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h >= 17) return "Good evening";
  return "Good afternoon";
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const bottomSpace = useTabBarSpace();
  const { posts } = useNews();
  const newsCardWidth = Math.min(width * 0.78, 340);
  const { member, stamps, rewards, justJoined, dismissJustJoined } = useSession();
  const firstName = member?.name.split(" ")[0] ?? "";

  const now = useMinuteClock();
  const statuses = useMemo(() => BRANCHES.map((b) => ({ branch: b, status: openStatus(b, now) })), [now]);

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + space.md }]}>
          <View style={{ flex: 1 }}>
            <Text style={type.overline}>{greeting(now)}</Text>
            <Text style={[type.title, { marginTop: 2 }]} numberOfLines={1}>
              {firstName}
            </Text>
          </View>
          <Avatar size={52} onPress={() => router.push("/account")} />
        </View>

        {/* Hero */}
        <View style={styles.heroWrap}>
          <PressableScale style={styles.hero} onPress={() => router.navigate("/menu")} scaleTo={0.98}>
            <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
            <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>Get a taste of Greece</Text>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Explore the menu</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.navy} />
              </View>
            </View>
          </PressableScale>
        </View>

        {/* Rewards snapshot */}
        <View style={styles.section}>
          <PressableScale style={[styles.rewardCard, shadow.soft]} onPress={() => router.navigate("/rewards")}>
            <EvilEye size={48} idleBlink />
            <View style={{ flex: 1 }}>
              <Text style={type.label}>
                {stamps >= STAMPS_PER_CARD ? "Your free gyro is ready!" : `${stamps} of ${STAMPS_PER_CARD} evil eyes`}
              </Text>
              <View style={styles.segments}>
                {Array.from({ length: STAMPS_PER_CARD }, (_, i) => (
                  <View key={i} style={[styles.segment, i < stamps && styles.segmentOn]} />
                ))}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </PressableScale>

          {rewards.length > 0 && (
            <PressableScale style={styles.giftBanner} onPress={() => router.navigate("/rewards")}>
              <Ionicons name="gift-outline" size={22} color={colors.gold} />
              <Text style={styles.giftText}>
                {rewards.length === 1
                  ? `Your ${rewards[0].title.toLowerCase()} is waiting — show your pass in store`
                  : `You have ${rewards.length} rewards waiting — show your pass in store`}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.inkSoft} />
            </PressableScale>
          )}
        </View>

        {/* News & events */}
        {posts.length > 0 && (
          <>
            <View style={styles.section}>
              <SectionTitle title="News & events" />
            </View>
            <FlatList
              horizontal
              data={posts}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              snapToInterval={newsCardWidth + space.md}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}
              renderItem={({ item }) => <NewsCard post={item} width={newsCardWidth} />}
            />
          </>
        )}

        {/* Popular */}
        <View style={styles.section}>
          <SectionTitle title="Popular" />
        </View>
        <FlatList
          horizontal
          data={POPULAR}
          keyExtractor={(i) => i.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}
          renderItem={({ item }) => (
            <View>
              <PressableScale
                style={styles.popCard}
                onPress={() => router.push({ pathname: "/menu/[id]", params: { id: item.id } })}
              >
                <View style={styles.popImage}>
                  {item.image ? (
                    <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                  ) : (
                    <EvilEye size={40} />
                  )}
                </View>
                <Text style={styles.popName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.popPrice}>{formatPrice(item.price)}</Text>
              </PressableScale>
              {/* Sibling of the card, not a child, so buttons are never nested. */}
              <View style={styles.popFav}>
                <FavouriteButton itemId={item.id} size={18} />
              </View>
            </View>
          )}
        />

        {/* Order online */}
        <View style={[styles.section, { marginTop: space.xxl }]}>
          <OrderOnline />
        </View>

        {/* Visit */}
        <View style={[styles.section, { marginTop: space.xxl }]}>
          <SectionTitle title="Visit us" />
          <View style={{ gap: space.md }}>
            {statuses.map(({ branch, status }) => (
              <PressableScale key={branch.id} style={[styles.branchRow, shadow.soft]} onPress={() => router.navigate("/locations")}>
                <Image source={branch.photo} style={styles.branchPhoto} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={type.label}>{branch.name}</Text>
                  <View style={styles.statusRow}>
                    <View style={[styles.dot, { backgroundColor: status.open ? colors.olive : colors.terracotta }]} />
                    <Text style={type.caption}>{status.label}</Text>
                  </View>
                </View>
                <Ionicons name="navigate-circle" size={30} color={colors.accent} />
              </PressableScale>
            ))}
          </View>
        </View>

        <View style={[styles.footer, { paddingBottom: bottomSpace }]}>
          <View style={styles.socials}>
            {SOCIALS.map((s) => (
              <PressableScale key={s.id} style={styles.social} onPress={() => Linking.openURL(s.url)} accessibilityLabel={`SouvLucky on ${s.label}`}>
                <Ionicons name={s.icon} size={20} color={colors.ink} />
              </PressableScale>
            ))}
          </View>
          <Button label="My account" variant="ghost" onPress={() => router.push("/account")} />
          <Text style={styles.footerText}>Member {member?.memberCode}</Text>
        </View>
      </ScrollView>

      <WelcomeCelebration visible={justJoined} name={firstName} onClose={dismissJustJoined} />
    </View>
  );
}

function WelcomeCelebration({ visible, name, onClose }: { visible: boolean; name: string; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.modalScrim}>
        <Animated.View entering={FadeIn.duration(250)} style={[styles.modalCard, shadow.lifted]}>
          <Image source={MASCOT} style={styles.mascot} contentFit="contain" />
          <Text style={[type.title, { textAlign: "center" }]}>Welcome to the family, {name}!</Text>
          <Text style={[type.body, { textAlign: "center", marginTop: space.sm }]}>
            We&apos;ve added a free gyro to your rewards. Show your member pass at the counter on your next visit.
          </Text>
          <Button
            label="See my rewards"
            icon="gift"
            onPress={() => {
              onClose();
              router.navigate("/rewards");
            }}
            style={{ marginTop: space.xl, alignSelf: "stretch" }}
          />
          <Button label="Maybe later" variant="ghost" onPress={onClose} style={{ marginTop: space.xs }} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.md },
  heroWrap: { paddingHorizontal: space.xl },
  hero: { height: 240, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surface },
  heroText: { position: "absolute", left: space.xl, right: space.xl, bottom: space.xl },
  heroTitle: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: colors.white },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: space.md,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  heroCtaText: { fontWeight: "600", color: colors.navy, fontSize: 14 },
  section: { paddingHorizontal: space.xl, marginTop: space.xl },
  rewardCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.lg,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  segments: { flexDirection: "row", gap: 4, marginTop: space.sm },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track },
  segmentOn: { backgroundColor: colors.aegean },
  giftBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    marginTop: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  giftText: { flex: 1, color: colors.ink, fontWeight: "500", fontSize: 14 },
  popCard: { width: 150 },
  popImage: {
    width: 150,
    height: 120,
    borderRadius: radius.md,
    backgroundColor: colors.skySoft,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  popFav: { position: "absolute", top: 8, right: 8, zIndex: 1, backgroundColor: colors.background, borderRadius: 16, padding: 5 },
  popName: { fontSize: 14, fontWeight: "600", color: colors.ink, marginTop: space.sm, minHeight: 36 },
  popPrice: { fontSize: 14, color: colors.inkSoft, marginTop: 2 },
  branchRow: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: colors.surface },
  branchPhoto: { width: 56, height: 56, borderRadius: radius.sm },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  footer: { marginTop: space.xxl, paddingTop: space.xl, alignItems: "center", borderTopWidth: 1, borderTopColor: colors.line, marginHorizontal: space.xl },
  socials: { flexDirection: "row", gap: space.md },
  social: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: { color: colors.muted, fontSize: 12 },
  modalScrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: space.xl },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, alignItems: "center", width: "100%", maxWidth: 380 },
  mascot: { width: 120, height: 120, marginBottom: space.md },
});
