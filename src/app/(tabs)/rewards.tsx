import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SectionTitle } from "@/components/brand/Decor";
import { Confetti } from "@/components/Confetti";
import { DevRewardsButton } from "@/components/DevRewardsPanel";
import { StampCard } from "@/components/StampCard";
import { Button } from "@/components/ui/Button";
import { formatBirthday } from "@/components/ui/Form";
import { PressableScale } from "@/components/ui/PressableScale";
import { useTabBarSpace } from "@/lib/layout";
import { STAMPS_PER_CARD, useSession, type Reward } from "@/lib/session";
import { colors, radius, shadow, space, type } from "@/theme";

const STEPS: [keyof typeof Ionicons.glyphMap, string][] = [
  ["restaurant-outline", "Order in store"],
  ["qr-code-outline", "Show your pass"],
  ["eye-outline", "Collect an evil eye"],
];

const TICKET_LABEL: Record<Reward["kind"], string> = { welcome: "Welcome gift", birthday: "Happy birthday", card: "Card complete" };

export default function RewardsScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const { member, stamps, rewards, cardsCompleted } = useSession();
  const full = stamps >= STAMPS_PER_CARD;

  // Fire confetti whenever the card goes from not-full to full.
  const [burst, setBurst] = useState(0);
  const wasFull = useRef(full);
  useEffect(() => {
    if (full && !wasFull.current) setBurst((b) => b + 1);
    wasFull.current = full;
  }, [full]);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: bottomSpace }} showsVerticalScrollIndicator={false}>
        <View style={[styles.pad, styles.header]}>
          <Text style={type.hero}>Rewards</Text>
          <DevRewardsButton />
        </View>

        <Animated.View entering={FadeInDown.duration(500)} style={[styles.pad, { marginTop: space.lg }]}>
          <StampCard key={`card-${cardsCompleted}`} stamps={stamps} memberName={member?.name ?? ""} memberCode={member?.memberCode ?? ""} />
        </Animated.View>

        <View style={[styles.pad, { marginTop: space.lg }]}>
          <Button
            label={full ? "Claim your free gyro" : "Show my pass"}
            icon={full ? "gift" : "qr-code-outline"}
            variant={full ? "gold" : "primary"}
            onPress={() => router.push("/redeem")}
          />
          {member?.isStaff && (
            <Button label="Staff: scan a customer" variant="ghost" icon="scan" onPress={() => router.push("/staff")} style={{ marginTop: space.xs }} />
          )}
        </View>

        <View style={[styles.pad, styles.stats]}>
          <Stat icon="eye" value={cardsCompleted * STAMPS_PER_CARD + stamps} label="Evil eyes collected" />
          <Stat icon="trophy" value={cardsCompleted} label={cardsCompleted === 1 ? "Card completed" : "Cards completed"} />
        </View>

        {rewards.length > 0 && (
          <View style={[styles.pad, styles.section]}>
            <SectionTitle title="Ready to redeem" />
            <View style={{ gap: space.md }}>
              {rewards.map((reward, i) => (
                <Animated.View key={reward.id} entering={FadeInDown.duration(500).delay(120 + i * 80)}>
                  <Ticket reward={reward} />
                </Animated.View>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.pad, styles.section]}>
          <SectionTitle title="Member perks" />
          <PressableScale style={[styles.perk, shadow.soft]} disabled={!!member?.birthday} onPress={() => router.push("/account")}>
            <View style={styles.perkIcon}>
              <Ionicons name="gift" size={22} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.label}>Birthday baklava</Text>
              <Text style={[type.caption, { marginTop: 2 }]}>
                {member?.birthday
                  ? `Free with any purchase on your birthday, ${formatBirthday({ ...member.birthday, year: null })}`
                  : "Add your birthday to get a free baklava every year"}
              </Text>
            </View>
            {!member?.birthday && <Ionicons name="chevron-forward" size={20} color={colors.muted} />}
          </PressableScale>
        </View>

        <View style={[styles.pad, styles.section]}>
          <SectionTitle title="How it works" />
          <View style={styles.steps}>
            {STEPS.map(([icon, title], i) => (
              <Animated.View key={title} entering={FadeInDown.duration(400).delay(200 + i * 80)} style={[styles.step, shadow.soft]}>
                <View style={styles.stepIcon}>
                  <Ionicons name={icon} size={22} color={colors.accent} />
                </View>
                <Text style={styles.stepNum}>STEP {i + 1}</Text>
                <Text style={styles.stepTitle}>{title}</Text>
              </Animated.View>
            ))}
          </View>
          <Text style={[type.caption, styles.center, { marginTop: space.md }]}>
            One evil eye per visit (at most one every two hours). Ten earn a free gyro.
          </Text>
        </View>
      </ScrollView>

      {burst > 0 && <Confetti key={burst} />}
    </View>
  );
}

function Stat({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: number; label: string }) {
  return (
    <View style={[styles.stat, shadow.soft]}>
      <Ionicons name={icon} size={18} color={colors.gold} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

/** A reward as a tear-off ticket: a gold stub and the details, with notches where they meet. */
function Ticket({ reward }: { reward: Reward }) {
  const validity = reward.expiresAt
    ? `Valid until ${new Date(reward.expiresAt).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}`
    : "Show your pass at the counter";
  return (
    <PressableScale style={styles.ticket} onPress={() => router.push("/redeem")} accessibilityLabel={`${TICKET_LABEL[reward.kind]}: ${reward.title}`}>
      <View style={styles.stub}>
        <Ionicons name={reward.kind === "birthday" ? "gift" : "star"} size={26} color={colors.navy} />
      </View>
      <View style={styles.ticketBody}>
        <Text style={styles.ticketOverline}>{TICKET_LABEL[reward.kind]}</Text>
        <Text style={styles.ticketTitle}>1 × {reward.title}</Text>
        <Text style={type.caption}>{reward.kind === "birthday" ? `With any purchase · ${validity}` : validity}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.gold} style={{ marginRight: space.lg }} />
      <View style={[styles.notch, { top: -10 }]} />
      <View style={[styles.notch, { bottom: -10 }]} />
    </PressableScale>
  );
}

const STUB = 72;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: space.xl },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  section: { marginTop: space.xxl },
  center: { textAlign: "center" },
  stats: { flexDirection: "row", gap: space.md, marginTop: space.xl },
  stat: { flex: 1, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, gap: 2 },
  statValue: { fontSize: 26, fontWeight: "800", color: colors.ink, marginTop: space.xs },
  ticket: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, overflow: "hidden" },
  stub: { width: STUB, alignSelf: "stretch", backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  notch: { position: "absolute", left: STUB - 10, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.background },
  ticketBody: { flex: 1, paddingVertical: space.lg, paddingHorizontal: space.lg },
  ticketOverline: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, color: colors.gold, textTransform: "uppercase" },
  ticketTitle: { fontSize: 18, fontWeight: "700", color: colors.ink, marginVertical: 2 },
  perk: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  perkIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.goldSoft, alignItems: "center", justifyContent: "center" },
  steps: { flexDirection: "row", gap: space.sm },
  step: { flex: 1, alignItems: "center", gap: space.xs, paddingVertical: space.lg, paddingHorizontal: space.xs, borderRadius: radius.md, backgroundColor: colors.surface },
  stepIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.skySoft, alignItems: "center", justifyContent: "center", marginBottom: space.xs },
  stepNum: { fontSize: 10, fontWeight: "800", letterSpacing: 1, color: colors.muted },
  stepTitle: { fontSize: 13, fontWeight: "600", color: colors.ink, textAlign: "center" },
});
