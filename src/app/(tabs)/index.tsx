import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { FlatList, Linking, Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { EvilEye } from "@/components/brand/EvilEye";
import { NewsCard } from "@/components/news/NewsCard";
import { OrderOnline } from "@/components/OrderOnline";
import { CARD_GRADIENT } from "@/components/StampCard";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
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
          <Avatar size={44} onPress={() => router.push("/account")} />
        </View>

        {/* Hero */}
        <View style={styles.heroWrap}>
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

        {/* Rewards snapshot: a slice of the loyalty card */}
        <View style={styles.section}>
          <PressableScale style={styles.rewardCard} onPress={() => router.navigate("/rewards")} scaleTo={0.98} accessibilityLabel="Rewards">
            <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={styles.rewardTop}>
              <EvilEye size={40} idleBlink />
              <View style={{ flex: 1 }}>
                <Text style={styles.rewardEyebrow}>Loyalty card</Text>
                <Text style={styles.rewardTitle}>
                  {stamps >= STAMPS_PER_CARD ? "Your free gyro is ready" : `${stamps} of ${STAMPS_PER_CARD} evil eyes`}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
            </View>
            <View style={styles.segments}>
              {Array.from({ length: STAMPS_PER_CARD }, (_, i) => (
                <View key={i} style={[styles.segment, i < stamps && styles.segmentOn]} />
              ))}
            </View>
            {rewards.length > 0 && (
              <View style={styles.rewardsReady}>
                <Ionicons name="gift" size={16} color={colors.gold} />
                <Text style={styles.rewardsReadyText}>
                  {rewards.length === 1 ? `${rewards[0].title} ready to use` : `${rewards.length} rewards ready to use`}
                </Text>
              </View>
            )}
          </PressableScale>
        </View>

        {/* News & events */}
        {posts.length > 0 && (
          <>
            <Text style={[type.heading, styles.sectionTitle]}>News & events</Text>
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
  sectionTitle: { paddingHorizontal: space.xl, marginTop: space.xxl, marginBottom: space.md },
  rewardCard: {
    padding: space.lg,
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  rewardTop: { flexDirection: "row", alignItems: "center", gap: space.md },
  rewardEyebrow: { ...type.eyebrow, color: "rgba(255,255,255,0.7)" },
  rewardTitle: { fontSize: 17, fontWeight: "600", color: colors.white, marginTop: 2 },
  segments: { flexDirection: "row", gap: 4, marginTop: space.lg },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "rgba(10,16,40,0.35)" },
  segmentOn: { backgroundColor: colors.white },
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
  footer: { marginTop: space.xxl, paddingTop: space.xl, alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, marginHorizontal: space.xl },
  socials: { flexDirection: "row", gap: space.md, marginTop: space.md },
  social: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  modalScrim: { flex: 1, backgroundColor: colors.scrim, alignItems: "center", justifyContent: "center", padding: space.xl },
  modalCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, alignItems: "center", width: "100%", maxWidth: 380 },
  mascot: { width: 120, height: 120, marginBottom: space.md },
});
