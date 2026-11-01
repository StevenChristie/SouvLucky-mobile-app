import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";

import { Logo } from "@/components/brand/Decor";
import { EvilEye, type EvilEyeHandle } from "@/components/brand/EvilEye";
import { haptic } from "@/lib/haptics";
import { STAMPS_PER_CARD } from "@/lib/session";
import { colors, radius, space } from "@/theme";

const GYRO = require("@assets/images/menu/gyro.jpg");
const GREEK_KEY = require("@assets/images/brand/greek-key.png");
const SLOT = 46;
/** Space between the ring of slots and the gyro in the middle. */
const GAP = 16;

/** The loyalty card: ten evil-eye slots in a ring around the free gyro they earn, filled clockwise from the top. */
export function StampCard({ stamps, memberName, memberCode }: { stamps: number; memberName: string; memberCode: string }) {
  const { width } = useWindowDimensions();
  const eyes = useRef<(EvilEyeHandle | null)[]>([]);
  const full = stamps >= STAMPS_PER_CARD;
  // The card sits inside the page padding and has its own padding.
  const ring = Math.min(width - 2 * space.xl - 2 * space.lg, 300);
  const orbit = ring / 2 - SLOT / 2;

  return (
    <LinearGradient colors={[colors.aegean, colors.logo, colors.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.header}>
        <Logo width={104} />
        <Text style={styles.cardLabel}>LOYALTY CARD</Text>
      </View>

      <View style={{ width: ring, height: ring, alignSelf: "center", marginTop: space.lg }}>
        <Prize size={ring - 2 * (SLOT + GAP)} offset={SLOT + GAP} ready={full} />
        {Array.from({ length: STAMPS_PER_CARD }, (_, i) => {
          const angle = ((360 / STAMPS_PER_CARD) * i - 90) * (Math.PI / 180);
          const filled = i < stamps;
          const isReward = i === STAMPS_PER_CARD - 1;
          return (
            <Pressable
              key={i}
              style={[styles.slot, { left: orbit + orbit * Math.cos(angle), top: orbit + orbit * Math.sin(angle) }]}
              disabled={!filled}
              accessibilityLabel={filled ? `Stamp ${i + 1} collected` : isReward ? "Free gyro" : `Stamp ${i + 1} empty`}
              onPress={() => {
                haptic.tap();
                eyes.current[i]?.look();
              }}
            >
              {filled ? (
                <View style={[styles.stamped, isReward && styles.stampedReward]}>
                  <EvilEye
                    ref={(r) => {
                      eyes.current[i] = r;
                    }}
                    size={SLOT - 8}
                    popIn
                    popDelay={i * 70}
                    idleBlink
                  />
                </View>
              ) : (
                <EmptySlot number={i + 1} reward={isReward} next={i === stamps} />
              )}
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.headline}>{full ? "Your free gyro is ready!" : `${STAMPS_PER_CARD - stamps} more to a free gyro`}</Text>
      <Text style={styles.member} numberOfLines={1}>
        {[memberName, memberCode].filter(Boolean).join("  ·  ").toUpperCase()}
      </Text>
      <Image source={GREEK_KEY} style={styles.key} contentFit="contain" />
    </LinearGradient>
  );
}

/** An empty slot. The next one to be stamped gently pulses; the last holds the gift. */
function EmptySlot({ number, reward, next }: { number: number; reward: boolean; next: boolean }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!next) return;
    pulse.set(withRepeat(withSequence(withTiming(1.12, { duration: 700 }), withTiming(1, { duration: 700 })), -1));
    return () => {
      cancelAnimation(pulse);
      pulse.set(1);
    };
  }, [next, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <Animated.View style={[styles.empty, next && styles.emptyNext, reward && styles.emptyReward, style]}>
      {reward ? <Ionicons name="gift" size={20} color={colors.gold} /> : <Text style={[styles.emptyNum, next && { color: colors.white }]}>{number}</Text>}
    </Animated.View>
  );
}

/** The free gyro in the middle of the ring; it turns gold and glows once the card is full. */
function Prize({ size, offset, ready }: { size: number; offset: number; ready: boolean }) {
  const glow = useSharedValue(1);
  useEffect(() => {
    if (!ready) return;
    glow.set(withRepeat(withSequence(withTiming(1.05, { duration: 900 }), withTiming(1, { duration: 900 })), -1));
    return () => {
      cancelAnimation(glow);
      glow.set(1);
    };
  }, [ready, glow]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: glow.value }] }));

  return (
    <Animated.View style={[styles.prize, { width: size, height: size, borderRadius: size / 2, left: offset, top: offset }, ready && styles.prizeReady, style]}>
      <Image source={GYRO} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={styles.prizeTag}>
        <Text style={styles.prizeTagText}>{ready ? "IT'S FREE!" : "FREE GYRO"}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: space.lg, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardLabel: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontWeight: "800", letterSpacing: 1.6 },
  slot: { position: "absolute", width: SLOT, height: SLOT, alignItems: "center", justifyContent: "center" },
  stamped: { width: SLOT, height: SLOT, borderRadius: SLOT / 2, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  stampedReward: { borderWidth: 2, borderColor: colors.gold },
  empty: {
    width: SLOT,
    height: SLOT,
    borderRadius: SLOT / 2,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyNext: { borderStyle: "solid", borderColor: colors.white, backgroundColor: "rgba(255,255,255,0.12)" },
  emptyReward: { borderStyle: "solid", borderColor: colors.gold, backgroundColor: "rgba(197,160,89,0.22)" },
  emptyNum: { color: "rgba(255,255,255,0.6)", fontWeight: "700" },
  prize: { position: "absolute", overflow: "hidden", alignItems: "center", borderWidth: 3, borderColor: "rgba(255,255,255,0.85)" },
  prizeReady: { borderWidth: 4, borderColor: colors.gold },
  prizeTag: { position: "absolute", bottom: 14, backgroundColor: colors.gold, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  prizeTagText: { color: colors.navy, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  headline: { color: colors.white, fontSize: 20, fontWeight: "700", textAlign: "center", marginTop: space.lg },
  member: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: "600", letterSpacing: 1.2, textAlign: "center", marginTop: space.xs },
  key: { width: "100%", aspectRatio: 908 / 95, opacity: 0.22, marginTop: space.lg },
});
