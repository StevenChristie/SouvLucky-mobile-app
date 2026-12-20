import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Confetti } from "@/components/Confetti";
import { DevRewardsButton } from "@/components/DevRewardsPanel";
import { StampCard } from "@/components/StampCard";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { useTabBarSpace } from "@/lib/layout";
import { REWARD_LABEL, STAMPS_PER_CARD, useSession, type Reward } from "@/lib/session";
import { colors, fonts, radius, space, type } from "@/theme";

const GYRO = require("@assets/images/menu/gyro.jpg");
/** Width of the half-circles cut into each side of a reward ticket. */
const NOTCH = 20;

const STEPS = [
  { title: "Order at either branch", detail: "Parkmore or Prison Break Market" },
  { title: "Show your pass when you pay", detail: "Staff scan it at the counter" },
  { title: "Collect an evil eye", detail: "Ten fill your card, and the next gyro is on us" },
];


export default function RewardsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const { width } = useWindowDimensions();
  const { member, stamps, rewards, cardsCompleted, refresh } = useSession();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await refresh().catch(() => {});
    setRefreshing(false);
  };
  const full = stamps >= STAMPS_PER_CARD;
  // One reward fills the width; more scroll sideways with the next one peeking in.
  const rewardWidth = rewards.length === 1 ? width - space.xl * 2 : Math.min(width * 0.7, 300);

  // Fire confetti whenever the card goes from not-full to full.
  const [burst, setBurst] = useState(0);
  const wasFull = useRef(full);
  useEffect(() => {
    if (full && !wasFull.current) setBurst((b) => b + 1);
    wasFull.current = full;
  }, [full]);

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: bottomSpace }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} progressViewOffset={insets.top} />}
      >
        <View style={[styles.pad, styles.header]}>
          <Text style={type.hero}>Rewards</Text>
          <DevRewardsButton />
        </View>

        <Animated.View entering={FadeInDown.duration(500)} style={[styles.pad, { marginTop: space.lg }]}>
          <StampCard key={`card-${cardsCompleted}`} stamps={stamps} />
        </Animated.View>

        <View style={[styles.pad, { marginTop: space.xl }]}>
          <Button
            label={full ? "Claim your free gyro" : "Show my pass"}
            icon={full ? "gift" : "qr-code"}
            variant={full ? "gold" : "primary"}
            onPress={() => router.push("/redeem")}
          />
          {member?.isStaff && (
            <Button label="Staff: scan a customer" variant="ghost" icon="scan" onPress={() => router.push("/staff")} style={{ marginTop: space.xs }} />
          )}
        </View>

        <View style={[styles.pad, styles.sectionHead]}>
          <Text style={type.heading}>Your rewards</Text>
          {rewards.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{rewards.length}</Text>
            </View>
          )}
          <Pressable style={styles.history} onPress={() => router.push("/activity")} hitSlop={8} accessibilityRole="button">
            <Text style={styles.historyText}>History</Text>
          </Pressable>
        </View>
        {rewards.length > 0 ? (
          <ScrollView
            horizontal
            scrollEnabled={rewards.length > 1}
            showsHorizontalScrollIndicator={false}
            snapToInterval={rewardWidth + space.md}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}
          >
            {rewards.map((reward, i) => (
              <Animated.View key={reward.id} entering={FadeIn.duration(400).delay(100 + i * 80)}>
                <RewardCard reward={reward} width={rewardWidth} />
              </Animated.View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.pad}>
            <View style={styles.noRewards}>
              <View style={styles.noRewardsIcon}>
                <Ionicons name="gift-outline" size={22} color={colors.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={type.label}>{full ? "Your free gyro is on your card" : "Nothing to redeem yet"}</Text>
                <Text style={[type.caption, { marginTop: 2 }]}>
                  {full ? "Show your pass at the counter to claim it." : "Rewards you earn will appear here."}
                </Text>
              </View>
            </View>
          </View>
        )}

        <View style={[styles.pad, styles.sectionHead]}>
          <Text style={type.heading}>How it works</Text>
        </View>
        <View style={styles.pad}>
          <View style={styles.group}>
            {STEPS.map((step, i) => (
              <View key={step.title} style={[styles.step, i > 0 && styles.stepDivider]}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={[type.caption, { marginTop: 2 }]}>{step.detail}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={[type.caption, styles.rule]}>One evil eye per visit, at most one every two hours.</Text>
        </View>
      </ScrollView>

      {burst > 0 && <Confetti key={burst} />}
    </View>
  );
}

/** A reward as a voucher: the treat on top (the gyro photo, or gold for a birthday), the details below. */
function RewardCard({ reward, width }: { reward: Reward; width: number }) {
  const until = reward.expiresAt && new Date(reward.expiresAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
  const validity = reward.kind === "birthday" ? `With any purchase${until ? ` · until ${until}` : ""}` : until ? `Valid until ${until}` : "No expiry";

  return (
    <PressableScale
      style={[styles.reward, { width }]}
      onPress={() => router.push("/redeem")}
      accessibilityLabel={`${REWARD_LABEL[reward.kind]}: ${reward.title}. ${validity}`}
    >
      <View style={styles.rewardArt}>
        {reward.kind === "birthday" ? (
          <>
            <LinearGradient colors={["#D9B66E", "#B68C44", "#8C6A2E"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <Ionicons name="gift" size={44} color="rgba(29,42,87,0.85)" />
          </>
        ) : (
          <Image source={GYRO} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        )}
        <View style={styles.rewardTag}>
          <Text style={styles.rewardTagText}>{REWARD_LABEL[reward.kind]}</Text>
        </View>
      </View>
      {/* The tear line of a ticket: a notch on each side and a row of dashes. */}
      <View style={styles.seam}>
        <View style={[styles.notch, { left: -NOTCH / 2 }]} />
        <View style={styles.dashes}>
          {Array.from({ length: 20 }, (_, i) => (
            <View key={i} style={styles.dash} />
          ))}
        </View>
        <View style={[styles.notch, { right: -NOTCH / 2 }]} />
      </View>
      <View style={styles.rewardBody}>
        <View style={{ flex: 1 }}>
          <Text style={styles.rewardTitle} numberOfLines={1}>
            {reward.title}
          </Text>
          <Text style={[type.caption, styles.rewardValidity]} numberOfLines={1}>
            {validity}
          </Text>
        </View>
        <View style={styles.useButton}>
          <Text style={styles.useText}>Use</Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: space.xl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: space.xxl + space.sm, marginBottom: space.md },
  countBadge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  countBadgeText: { fontSize: 12, fontWeight: "600", color: colors.navy },

  reward: { backgroundColor: colors.paper, borderRadius: radius.md, overflow: "hidden" },
  seam: { height: 0, zIndex: 1 },
  notch: { position: "absolute", top: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.background },
  dashes: { position: "absolute", top: 0, left: NOTCH, right: NOTCH, flexDirection: "row", justifyContent: "space-between" },
  dash: { width: 6, height: 2, borderRadius: 1, backgroundColor: "rgba(29,42,87,0.25)" },
  history: { marginLeft: "auto" },
  historyText: { fontSize: 15, fontWeight: "600", color: colors.accent },
  rewardArt: { height: 132, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  rewardTag: { position: "absolute", top: space.md, left: space.md, backgroundColor: "rgba(16,26,56,0.85)", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  rewardTagText: { ...type.eyebrow, fontSize: 10, color: colors.gold },
  rewardBody: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg },
  rewardTitle: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.navy },
  rewardValidity: { marginTop: 2, color: colors.paperMuted },
  useButton: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 8 },
  useText: { fontSize: 14, fontWeight: "600", color: colors.navy },

  noRewards: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  noRewardsIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surfaceHigh, alignItems: "center", justifyContent: "center" },

  group: { backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg },
  step: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.lg },
  stepDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  stepNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.skySoft, alignItems: "center", justifyContent: "center" },
  stepNumText: { fontSize: 15, fontWeight: "600", color: colors.accent },
  stepTitle: { fontSize: 15, fontWeight: "600", color: colors.ink },
  rule: { marginTop: space.md, paddingHorizontal: space.xs },
});
