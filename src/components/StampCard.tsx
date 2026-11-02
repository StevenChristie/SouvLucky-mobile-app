import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Logo } from "@/components/brand/Decor";
import { EvilEye, type EvilEyeHandle } from "@/components/brand/EvilEye";
import { haptic } from "@/lib/haptics";
import { STAMPS_PER_CARD } from "@/lib/session";
import { colors, radius, space, type } from "@/theme";

const SLOT = 48;
/** Evil-eye cobalt fading to night navy. */
export const CARD_GRADIENT = ["#3A82E4", "#245FC0", "#163A80"] as const;

/** The loyalty card, laid out like a paper stamp card: two rows of five evil-eye slots, the last one the free gyro. */
export function StampCard({ stamps }: { stamps: number }) {
  const eyes = useRef<(EvilEyeHandle | null)[]>([]);
  const full = stamps >= STAMPS_PER_CARD;

  return (
    <View style={[styles.card, full && styles.cardFull]}>
      <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />

      <View style={styles.header}>
        <Logo width={96} />
        <Text style={styles.cardLabel}>Loyalty card</Text>
      </View>

      <View style={styles.grid}>
        {Array.from({ length: STAMPS_PER_CARD }, (_, i) => {
          const filled = i < stamps;
          const isReward = i === STAMPS_PER_CARD - 1;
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
              {filled ? (
                <View style={[styles.stamped, isReward && styles.stampedReward]}>
                  <EvilEye
                    ref={(r) => {
                      eyes.current[i] = r;
                    }}
                    size={SLOT - 6}
                    popIn
                    popDelay={i * 70}
                    idleBlink
                  />
                </View>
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
          {stamps} <Text style={styles.countOf}>of {STAMPS_PER_CARD}</Text>
        </Text>
        <View style={styles.prize}>
          <Ionicons name="gift" size={14} color={colors.gold} />
          <Text style={styles.prizeText}>{full ? "Free gyro unlocked" : "Free gyro at 10"}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: space.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  cardFull: { borderColor: colors.gold, borderWidth: 1.5 },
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
