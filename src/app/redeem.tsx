import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming, ZoomIn } from "react-native-reanimated";

import { goBack } from "@/lib/navigation";
import { Logo } from "@/components/brand/Decor";
import { Confetti } from "@/components/Confetti";
import { DevRewardsButton } from "@/components/DevRewardsPanel";
import { QrCode } from "@/components/QrCode";
import { CARD_GRADIENT, StampCard } from "@/components/StampCard";
import { Button } from "@/components/ui/Button";
import { haptic } from "@/lib/haptics";
import { REWARD_LABEL, STAMPS_PER_CARD, useSession } from "@/lib/session";
import { friendlyError, supabase } from "@/lib/supabase";
import { colors, fonts, radius, space, type } from "@/theme";

/** The QR refreshes well before the server-side code expires (2 minutes). */
const REFRESH_MS = 50_000;

/** `stamps` set: a stamp just landed (the stamp moment). Otherwise a reward was used. */
type Celebration = { title: string; body: string; stamps?: number } | null;
/** How long each celebration stays before returning to Rewards: the stamp moment needs time for the drop. */
const STAMP_MOMENT_MS = 3800;
const REWARD_USED_MS = 2600;

export default function MemberPassScreen() {
  const { member, stamps, rewards } = useSession();
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<Celebration>(null);
  const timer = useSharedValue(1);

  const refresh = useCallback(async () => {
    const { data, error: e } = await supabase.rpc("create_scan_token");
    if (e) {
      setError(friendlyError(e));
      return;
    }
    setError(null);
    setToken(data as string);
    timer.set(1);
    timer.set(withTiming(0, { duration: REFRESH_MS, easing: Easing.linear }));
  }, [timer]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const every = setInterval(refresh, REFRESH_MS);
    // Timers stop while the app is in the background, so the code on screen may have expired by the time it's back.
    const appState = AppState.addEventListener("change", (state) => state === "active" && refresh());
    return () => {
      clearTimeout(first);
      clearInterval(every);
      appState.remove();
    };
  }, [refresh]);

  // Staff actions arrive via realtime: celebrate when a stamp lands or a reward is used.
  const prev = useRef({ stamps, rewardIds: rewards.map((r) => r.id) });
  useEffect(() => {
    const before = prev.current;
    const usedReward = before.rewardIds.find((id) => !rewards.some((r) => r.id === id));
    if (stamps > before.stamps) {
      // The haptic waits for the eye to land on the card.
      setCelebration({
        title: stamps >= STAMPS_PER_CARD ? "Card complete!" : "Evil eye added!",
        body: stamps >= STAMPS_PER_CARD ? "Your next gyro is on us." : `${stamps} of ${STAMPS_PER_CARD} collected`,
        stamps,
      });
    } else if (usedReward) {
      haptic.success();
      setCelebration({ title: "Enjoy!", body: "Your reward has been redeemed. Enjoy your meal." });
    }
    prev.current = { stamps, rewardIds: rewards.map((r) => r.id) };
  }, [stamps, rewards]);

  useEffect(() => {
    if (!celebration) return;
    const t = setTimeout(() => goBack("/rewards"), celebration.stamps === undefined ? REWARD_USED_MS : STAMP_MOMENT_MS);
    return () => clearTimeout(t);
  }, [celebration]);

  const timerStyle = useAnimatedStyle(() => ({ width: `${timer.value * 100}%` }));

  if (celebration?.stamps !== undefined) return <StampMoment title={celebration.title} body={celebration.body} stamps={celebration.stamps} />;

  if (celebration) {
    return (
      <View style={styles.center}>
        <Animated.View entering={ZoomIn.springify().damping(10)} style={styles.success}>
          <Ionicons name="checkmark" size={56} color={colors.white} />
        </Animated.View>
        <Animated.Text entering={FadeIn.delay(200)} style={[type.title, styles.textCenter, { marginTop: space.xl }]}>
          {celebration.title}
        </Animated.Text>
        <Text style={[type.body, styles.textCenter, { marginTop: space.xs }]}>{celebration.body}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <View style={styles.top}>
        <Text style={type.title}>Member pass</Text>
        {/* Test stamps landing while the pass is open (development builds only). */}
        <DevRewardsButton />
      </View>
      <Text style={[type.body, { marginTop: space.xs }]}>Show this when you pay. Staff scan it to add your evil eye or use a reward.</Text>

      <View style={styles.pass}>
        <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.passHeader}>
          <Logo width={96} />
          <Text style={styles.passLabel}>Member pass</Text>
        </View>

        <View style={styles.qrWrap}>
          {token ? <QrCode value={`souvlucky:${token}`} size={200} /> : error ? null : <ActivityIndicator color={colors.navy} style={{ height: 200 }} />}
          {error && (
            <View style={styles.qrError}>
              <Ionicons name="cloud-offline-outline" size={32} color={colors.navy} />
              <Text style={[type.caption, styles.textCenter, { color: colors.navy }]}>{error}</Text>
              <Button label="Try again" onPress={refresh} style={{ height: 44 }} />
            </View>
          )}
          <View style={styles.timerTrack}>
            <Animated.View style={[styles.timerFill, timerStyle]} />
          </View>
        </View>

        <View style={styles.passFooter}>
          <View style={{ flex: 1 }}>
            <Text style={styles.passName} numberOfLines={1}>
              {member?.name}
            </Text>
            <Text style={styles.passMeta}>{member?.memberCode}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.passStamps}>
              {stamps} <Text style={styles.passMeta}>of {STAMPS_PER_CARD}</Text>
            </Text>
            <Text style={styles.passMeta}>evil eyes</Text>
          </View>
        </View>
      </View>
      <Text style={[type.caption, styles.textCenter, { marginTop: space.md }]}>The code changes every minute to keep your account safe.</Text>

      {rewards.length > 0 && (
        <>
          <Text style={styles.groupLabel}>Ready to use</Text>
          <View style={styles.group}>
            {rewards.map((r, i) => (
              <View key={r.id} style={[styles.reward, i > 0 && styles.rewardDivider]}>
                <View style={styles.rewardIcon}>
                  <Ionicons name={r.kind === "birthday" ? "gift" : "star"} size={16} color={colors.navy} />
                </View>
                <Text style={[styles.rewardTitle, { flex: 1 }]}>{r.title}</Text>
                <Text style={type.caption}>{REWARD_LABEL[r.kind]}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      <Button label="Done" variant="secondary" onPress={() => goBack("/rewards")} style={{ marginTop: space.xl }} />
    </ScrollView>
  );
}

/** The stamp moment: the card appears, the new eye comes down onto it, then the news. Confetti when it fills the card. */
function StampMoment({ title, body, stamps }: { title: string; body: string; stamps: number }) {
  const [landed, setLanded] = useState(false);
  return (
    <View style={styles.center}>
      <Animated.View entering={FadeIn.duration(250)} style={{ alignSelf: "stretch" }}>
        <StampCard
          stamps={stamps}
          dropLast
          onLanded={() => {
            haptic.success();
            setLanded(true);
          }}
        />
      </Animated.View>
      {/* Space kept for the text, so the card doesn't move when it appears. */}
      <View style={styles.momentText}>
        {landed && (
          <Animated.View entering={FadeIn.duration(300)}>
            <Text style={[type.title, styles.textCenter]}>{title}</Text>
            <Text style={[type.body, styles.textCenter, { marginTop: space.xs }]}>{body}</Text>
          </Animated.View>
        )}
      </View>
      {landed && stamps >= STAMPS_PER_CARD && <Confetti />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { padding: space.xl, paddingTop: space.xxl, paddingBottom: space.xxl * 2 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl },
  momentText: { minHeight: 90, marginTop: space.xl, alignSelf: "stretch" },
  textCenter: { textAlign: "center" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pass: {
    marginTop: space.xl,
    borderRadius: radius.lg,
    padding: space.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  passHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  passLabel: { ...type.eyebrow, color: "rgba(255,255,255,0.7)" },
  qrWrap: {
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginTop: space.xl,
    padding: space.sm,
    paddingBottom: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    minWidth: 216,
    minHeight: 216,
  },
  qrError: { width: 200, alignItems: "center", gap: space.sm, padding: space.md },
  timerTrack: { width: 200, height: 3, borderRadius: 2, backgroundColor: "rgba(29,42,87,0.12)", overflow: "hidden", marginTop: space.md },
  timerFill: { height: 3, backgroundColor: colors.aegean },
  passFooter: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: space.xl,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.22)",
  },
  passName: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, color: colors.white },
  passMeta: { fontSize: 13, fontWeight: "500", color: "rgba(255,255,255,0.7)" },
  passStamps: { fontSize: 20, fontWeight: "600", color: colors.white },
  groupLabel: { ...type.overline, marginTop: space.xl, marginBottom: space.sm, marginLeft: space.xs },
  group: { backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg },
  reward: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
  rewardDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  rewardIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  rewardTitle: { fontSize: 15, fontWeight: "600", color: colors.ink },
  success: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.olive, alignItems: "center", justifyContent: "center" },
});
