import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { EvilEye } from "@/components/brand/EvilEye";
import { DishCarousel } from "@/components/menu/DishCarousel";
import { NewsCard, NewsCardSkeleton } from "@/components/news/NewsCard";
import { OrderOnline } from "@/components/OrderOnline";
import { CARD_GRADIENT } from "@/components/StampCard";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { BRANCHES, openStatus } from "@/data/locations";
import { POPULAR } from "@/data/menu";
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
  const { posts, loading, failed, reload } = useNews();
  const newsCardWidth = Math.min(width * 0.78, 340);
  const { member, stamps, rewards, justJoined, dismissJustJoined, refresh } = useSession();
  const firstName = member?.name.split(" ")[0] ?? "";
  const full = stamps >= STAMPS_PER_CARD;

  const now = useMinuteClock();

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refresh().catch(() => {}), reload()]);
    setRefreshing(false);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} progressViewOffset={insets.top} />}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + space.md }]}>
          <View style={{ flex: 1 }}>
            <Text style={type.overline}>{greeting(now)}</Text>
            <Text style={[type.title, { marginTop: 2 }]} numberOfLines={1}>
              {firstName}
            </Text>
          </View>
          <Avatar size={44} onPress={() => router.push("/account")} />
        </View>

        {/* Loyalty card first: the pass is what people open the app for at the counter. */}
        <View style={styles.pad}>
          <View style={[styles.rewardCard, full && styles.rewardCardFull]}>
            <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <PressableScale onPress={() => router.navigate("/rewards")} scaleTo={0.98} accessibilityLabel="Rewards">
              <View style={styles.rewardTop}>
                <EvilEye size={44} idleBlink />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rewardEyebrow}>Loyalty card</Text>
                  <Text style={styles.rewardTitle}>
                    {stamps} of {STAMPS_PER_CARD} evil eyes
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
              </View>
              <View style={styles.segments}>
                {Array.from({ length: STAMPS_PER_CARD }, (_, i) => (
                  <View key={i} style={[styles.segment, i < stamps && styles.segmentOn]} />
                ))}
              </View>
              <Text style={styles.rewardProgress}>{full ? "Your free gyro is ready" : `${STAMPS_PER_CARD - stamps} more for a free gyro`}</Text>
            </PressableScale>

            <PressableScale style={styles.passButton} onPress={() => router.push("/redeem")} accessibilityLabel="Show my pass">
              <Ionicons name="qr-code" size={18} color={colors.navy} />
              <Text style={styles.passButtonText}>Show my pass</Text>
            </PressableScale>

            {rewards.length > 0 && (
              <View style={styles.rewardsReady}>
                <Ionicons name="gift" size={16} color={colors.gold} />
                <Text style={styles.rewardsReadyText}>
                  {rewards.length === 1 ? `${rewards[0].title} ready to use` : `${rewards.length} rewards ready to use`}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Open now */}
        <View style={styles.section}>
          <View style={styles.group}>
            {BRANCHES.map((b, i) => {
              const status = openStatus(b, now);
              return (
                <Pressable
                  key={b.id}
                  style={({ pressed }) => [styles.branch, i > 0 && styles.branchDivider, pressed && styles.branchPressed]}
                  onPress={() => router.navigate("/locations")}
                  accessibilityRole="button"
                  accessibilityLabel={`${b.name}. ${status.label}`}
                >
                  <View style={[styles.dot, { backgroundColor: status.open ? colors.uberEats : colors.terracotta }]} />
                  <Text style={styles.branchName}>{b.short}</Text>
                  <Text style={styles.branchStatus} numberOfLines={1}>
                    {status.label}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Popular dishes */}
        <Text style={[type.heading, styles.sectionTitle]}>Popular right now</Text>
        <DishCarousel items={POPULAR} />

        {/* Hero */}
        <View style={[styles.section, { marginTop: space.xxl }]}>
          <PressableScale style={styles.hero} onPress={() => router.navigate("/menu")} scaleTo={0.98}>
            <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
            <LinearGradient colors={["rgba(8,12,30,0)", "rgba(8,12,30,0.75)"]} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>Get a taste of Greece</Text>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Explore the menu</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.navy} />
              </View>
            </View>
          </PressableScale>
        </View>

        {/* News & events: placeholder cards while the feed loads, then the real ones fade in. */}
        {(posts.length > 0 || loading) && (
          <>
            <Text style={[type.heading, styles.sectionTitle]}>News & events</Text>
            {posts.length > 0 ? (
              <Animated.View entering={FadeIn.duration(300)}>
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
              </Animated.View>
            ) : (
              <View style={styles.skeletons}>
                <NewsCardSkeleton width={newsCardWidth} />
                <NewsCardSkeleton width={newsCardWidth} />
              </View>
            )}
          </>
        )}
        {failed && !loading && posts.length === 0 && (
          <View style={[styles.section, { marginTop: space.xxl }]}>
            <View style={styles.notice}>
              <Ionicons name="cloud-offline-outline" size={20} color={colors.muted} />
              <Text style={[type.body, { flex: 1 }]}>We couldn&apos;t load news and events.</Text>
              <Pressable onPress={reload} hitSlop={8} accessibilityRole="button">
                <Text style={styles.retry}>Try again</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Order online */}
        <View style={[styles.section, { marginTop: space.xxl }]}>
          <OrderOnline />
        </View>

        <View style={[styles.footer, { paddingBottom: bottomSpace }]}>
          <Text style={type.label}>Follow our socials</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>Events, specials and what&apos;s cooking</Text>
          <View style={styles.socials}>
            {SOCIALS.map((s) => (
              <PressableScale key={s.id} style={styles.social} onPress={() => Linking.openURL(s.url)} accessibilityLabel={`SouvLucky on ${s.label}`}>
                <Ionicons name={s.icon} size={20} color={colors.ink} />
              </PressableScale>
            ))}
          </View>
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
  pad: { paddingHorizontal: space.xl },
  section: { paddingHorizontal: space.xl, marginTop: space.xl },
  sectionTitle: { paddingHorizontal: space.xl, marginTop: space.xxl, marginBottom: space.md },

  rewardCard: {
    padding: space.lg,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  rewardCardFull: { borderColor: colors.gold, borderWidth: 1.5 },
  rewardTop: { flexDirection: "row", alignItems: "center", gap: space.md },
  rewardEyebrow: { ...type.eyebrow, color: "rgba(255,255,255,0.7)" },
  rewardTitle: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, color: colors.white, marginTop: 2 },
  segments: { flexDirection: "row", gap: 4, marginTop: space.lg },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "rgba(10,16,40,0.35)" },
  segmentOn: { backgroundColor: colors.white },
  rewardProgress: { fontSize: 14, fontWeight: "600", color: "rgba(255,255,255,0.85)", marginTop: space.sm },
  passButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    marginTop: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
  },
  passButtonText: { fontSize: 16, fontWeight: "600", color: colors.navy },
  rewardsReady: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    marginTop: space.lg,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.22)",
  },
  rewardsReadyText: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.gold },

  group: { backgroundColor: colors.surface, borderRadius: radius.md, overflow: "hidden" },
  branch: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg, minHeight: 48 },
  branchDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  branchPressed: { backgroundColor: colors.surfaceHigh },
  dot: { width: 8, height: 8, borderRadius: 4 },
  branchName: { fontSize: 15, fontWeight: "600", color: colors.ink },
  branchStatus: { flex: 1, fontSize: 13, color: colors.muted, textAlign: "right" },

  hero: { height: 200, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surface },
  heroText: { position: "absolute", left: space.xl, right: space.xl, bottom: space.xl },
  heroTitle: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: colors.white },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: space.md,
    backgroundColor: colors.paper,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  heroCtaText: { fontWeight: "600", color: colors.navy, fontSize: 14 },

  skeletons: { flexDirection: "row", gap: space.md, paddingHorizontal: space.xl, overflow: "hidden" },
  notice: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  retry: { color: colors.accent, fontWeight: "600", fontSize: 15 },

  footer: { marginTop: space.xxl, paddingTop: space.xl, alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, marginHorizontal: space.xl },
  socials: { flexDirection: "row", gap: space.md, marginTop: space.md },
  social: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  modalScrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: space.xl },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, alignItems: "center", width: "100%", maxWidth: 380 },
  mascot: { width: 120, height: 120, marginBottom: space.md },
});
