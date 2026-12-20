import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Logo } from "@/components/brand/Decor";
import { EvilEye, type EvilEyeHandle } from "@/components/brand/EvilEye";
import { haptic } from "@/lib/haptics";
import { STAMPS_PER_CARD } from "@/lib/session";
import { colors, radius, space, type } from "@/theme";

const SLOT = 48;
/** Evil-eye cobalt fading to night navy. */
export const CARD_GRADIENT = ["#3A82E4", "#245FC0", "#163A80"] as const;

/** The stamp moment: a pause to take in the card, then the eye comes down onto it. */
const DROP_DELAY = 450;
const DROP_MS = 380;

type Props = {
  stamps: number;
  /** The stamp moment: the newest eye drops onto its slot and the count ticks up when it lands. */
  dropLast?: boolean;
  onLanded?: () => void;
};

/** The loyalty card, laid out like a paper stamp card: two rows of five evil-eye slots, the last one the free gyro. */
export function StampCard({ stamps, dropLast, onLanded }: Props) {
  const eyes = useRef<(EvilEyeHandle | null)[]>([]);
  const [landed, setLanded] = useState(!dropLast);
  // Until the dropping eye lands, the card shows the count from before it.
  const shown = landed ? stamps : stamps - 1;
  const full = shown >= STAMPS_PER_CARD;

  return (
    <View style={[styles.card, full && styles.cardFull]}>
      {/* Rounded itself rather than clipped by the card, so the shadow shows on iOS and the dropping eye can start off the card. */}
      <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.gradient]} />

      <View style={styles.header}>
        <Logo width={96} />
        <Text style={styles.cardLabel}>Loyalty card</Text>
      </View>

      <View style={styles.grid}>
        {Array.from({ length: STAMPS_PER_CARD }, (_, i) => {
          const filled = i < stamps;
          const isReward = i === STAMPS_PER_CARD - 1;
          const dropping = dropLast && i === stamps - 1;
          const eye = (
            <View style={[styles.stamped, isReward && styles.stampedReward]}>
              <EvilEye
                ref={(r) => {
                  eyes.current[i] = r;
                }}
                size={SLOT - 6}
                popIn={!dropLast}
                popDelay={i * 70}
                idleBlink
              />
            </View>
          );
          return (
            <Pressable
              key={i}
              style={styles.spot}
              disabled={!filled}
              accessibilityLabel={filled ? `Evil eye ${i + 1} collected` : isReward ? "Free gyro" : `Evil eye ${i + 1} to collect`}
              onPress={() => {
                haptic.tap();
                eyes.current[i]?.look();
              }}
            >
              {dropping ? (
                // The slot it's heading for stays visible underneath until the eye covers it.
                <View style={[styles.empty, styles.emptyNext, isReward && styles.emptyReward]}>
                  <DropIn
                    onLanded={() => {
                      setLanded(true);
                      onLanded?.();
                    }}
                  >
                    {eye}
                  </DropIn>
                </View>
              ) : filled ? (
                eye
              ) : (
                <View style={[styles.empty, i === stamps && styles.emptyNext, isReward && styles.emptyReward]}>
                  {isReward && <Ionicons name="gift" size={20} color={colors.gold} />}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Text style={styles.count}>
          {shown} <Text style={styles.countOf}>of {STAMPS_PER_CARD}</Text>
        </Text>
        <View style={styles.prize}>
          <Ionicons name="gift" size={14} color={colors.gold} />
          <Text style={styles.prizeText}>{full ? "Free gyro unlocked" : `${STAMPS_PER_CARD - shown} more for a free gyro`}</Text>
        </View>
      </View>
    </View>
  );
}

/** Brings an eye down onto the card like a rubber stamp: from big and faint to its slot, a small press, then a ripple. */
function DropIn({ children, onLanded }: { children: ReactNode; onLanded: () => void }) {
  const progress = useSharedValue(0);
  const press = useSharedValue(1);
  const ripple = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        DROP_DELAY,
        withTiming(1, { duration: DROP_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(onLanded);
        }),
      ),
    );
    // A press, not a bounce: it never grows past full size.
    press.set(withDelay(DROP_DELAY + DROP_MS, withSequence(withTiming(0.88, { duration: 70 }), withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }))));
    ripple.set(withDelay(DROP_DELAY + DROP_MS, withTiming(1, { duration: 650, easing: Easing.out(Easing.quad) })));
    // Runs once: the drop plays a single time when the card mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fall = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value * 2.5),
    transform: [{ translateY: (1 - progress.value) * -36 }, { scale: (3 - progress.value * 2) * press.value }],
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: ripple.value === 0 ? 0 : (1 - ripple.value) * 0.8,
    transform: [{ scale: 1 + ripple.value * 0.9 }],
  }));

  return (
    <View style={styles.drop}>
      <Animated.View style={[styles.ripple, ring]} pointerEvents="none" />
      <Animated.View style={fall}>{children}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: space.xl,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  cardFull: { borderColor: colors.gold, borderWidth: 1.5 },
  gradient: { borderRadius: radius.lg - 1 },
  // Sits exactly over the slot, outside its 1.5 px ring.
  drop: { position: "absolute", top: -1.5, left: -1.5, width: SLOT, height: SLOT, alignItems: "center", justifyContent: "center" },
  ripple: { position: "absolute", width: SLOT, height: SLOT, borderRadius: SLOT / 2, borderWidth: 2, borderColor: colors.white },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardLabel: { ...type.eyebrow, color: "rgba(255,255,255,0.7)" },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: space.md, marginTop: space.xl, marginHorizontal: -space.xs },
  spot: { width: "20%", alignItems: "center", justifyContent: "center" },
  stamped: {
    width: SLOT,
    height: SLOT,
    borderRadius: SLOT / 2,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  stampedReward: { borderWidth: 2, borderColor: colors.gold },
  empty: {
    width: SLOT,
    height: SLOT,
    borderRadius: SLOT / 2,
    backgroundColor: "rgba(10,16,40,0.28)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyNext: { borderWidth: 1.5, borderColor: "rgba(255,255,255,0.75)" },
  emptyReward: { borderWidth: 1.5, borderColor: colors.gold, backgroundColor: "rgba(197,160,89,0.18)" },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: space.xl,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.22)",
  },
  count: { fontSize: 22, fontWeight: "600", color: colors.white },
  countOf: { fontSize: 15, fontWeight: "500", color: "rgba(255,255,255,0.7)" },
  prize: { flexDirection: "row", alignItems: "center", gap: 6 },
  prizeText: { fontSize: 13, fontWeight: "600", color: colors.gold },
});
