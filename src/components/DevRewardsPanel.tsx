import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { haptic } from "@/lib/haptics";
import { STAMPS_PER_CARD, useSession, type CardPreview, type Reward } from "@/lib/session";
import { colors, radius, space, type } from "@/theme";

const SAMPLES: Record<Reward["kind"], Pick<Reward, "title" | "details">> = {
  welcome: { title: "Free Gyro", details: "Welcome to the SouvLucky family!" },
  card: { title: "Free Gyro", details: "Loyalty card complete — ten evil eyes!" },
  birthday: { title: "Free Baklava", details: "Happy birthday! A free baklava with any purchase." },
};

let sampleCount = 0;
const sampleReward = (kind: Reward["kind"]): Reward => ({
  id: `test-${kind}-${++sampleCount}`,
  kind,
  ...SAMPLES[kind],
  // Like the real one, a birthday treat is valid for a week.
  expiresAt: kind === "birthday" ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null,
});

/**
 * Development builds only: a "DEV" pill that opens a panel for filling the loyalty card with test
 * stamps and rewards. The test data lives in memory on this phone — nothing is saved to the account.
 */
export function DevRewardsButton() {
  const [open, setOpen] = useState(false);
  const { preview } = useSession();
  if (!__DEV__) return null;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.pill, !!preview && styles.pillActive]}
        accessibilityRole="button"
        accessibilityLabel="Open the rewards test panel"
      >
        <Ionicons name="bug" size={13} color={preview ? colors.navy : colors.accent} />
        <Text style={[styles.pillText, !!preview && { color: colors.navy }]}>{preview ? "TEST DATA" : "DEV"}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Panel onClose={() => setOpen(false)} />
      </Modal>
    </>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { stamps, cardsCompleted, rewards, preview, setPreview } = useSession();
  const card: CardPreview = preview ?? { stamps, cardsCompleted, rewards };

  const update = (patch: Partial<CardPreview>) => {
    haptic.select();
    setPreview({ ...card, ...patch });
  };

  // These mirror the database: the tenth stamp adds a free gyro, and redeeming it starts a new card.
  const setStamps = (n: number) => {
    const next = Math.max(0, Math.min(STAMPS_PER_CARD, n));
    const filled = next === STAMPS_PER_CARD && card.stamps < STAMPS_PER_CARD;
    update({ stamps: next, rewards: filled ? [...card.rewards, sampleReward("card")] : card.rewards });
  };
  const redeemOne = () => {
    const [first, ...rest] = card.rewards;
    if (!first) return;
    update(first.kind === "card" ? { rewards: rest, stamps: 0, cardsCompleted: card.cardsCompleted + 1 } : { rewards: rest });
  };

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close the test panel" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.titleRow}>
          <Ionicons name="bug" size={18} color={colors.gold} />
          <Text style={[type.heading, { flex: 1 }]}>Rewards test panel</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close the test panel">
            <Ionicons name="close" size={24} color={colors.muted} />
          </Pressable>
        </View>
        <Text style={type.caption}>Test data on this phone only — nothing is saved to the account.</Text>

        <Row label="Evil eyes">
          <Stepper value={`${card.stamps}/${STAMPS_PER_CARD}`} onMinus={() => setStamps(card.stamps - 1)} onPlus={() => setStamps(card.stamps + 1)} />
        </Row>
        <View style={styles.chips}>
          <Chip label="Empty card" onPress={() => setStamps(0)} />
          <Chip label={`${STAMPS_PER_CARD - 1} of ${STAMPS_PER_CARD}`} onPress={() => setStamps(STAMPS_PER_CARD - 1)} />
          <Chip label="Full card" onPress={() => setStamps(STAMPS_PER_CARD)} />
        </View>

        <Row label="Cards completed">
          <Stepper
            value={String(card.cardsCompleted)}
            onMinus={() => update({ cardsCompleted: Math.max(0, card.cardsCompleted - 1) })}
            onPlus={() => update({ cardsCompleted: card.cardsCompleted + 1 })}
          />
        </Row>

        <Row label={`Rewards · ${card.rewards.length}`} />
        <View style={styles.chips}>
          <Chip label="+ Welcome gyro" onPress={() => update({ rewards: [...card.rewards, sampleReward("welcome")] })} />
          <Chip label="+ Birthday baklava" onPress={() => update({ rewards: [...card.rewards, sampleReward("birthday")] })} />
          <Chip label="+ Card gyro" onPress={() => update({ rewards: [...card.rewards, sampleReward("card")] })} />
          <Chip label="Staff redeems one" onPress={redeemOne} />
          <Chip label="Clear rewards" onPress={() => update({ rewards: [] })} />
        </View>

        <Button
          label="Back to the real card"
          icon="refresh"
          variant="secondary"
          disabled={!preview}
          onPress={() => {
            setPreview(null);
            onClose();
          }}
          style={{ marginTop: space.sm }}
        />
      </View>
    </View>
  );
}

function Row({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={[type.label, { flex: 1 }]}>{label}</Text>
      {children}
    </View>
  );
}

function Stepper({ value, onMinus, onPlus }: { value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Pressable style={styles.stepButton} onPress={onMinus} accessibilityLabel="Less">
        <Ionicons name="remove" size={18} color={colors.ink} />
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable style={styles.stepButton} onPress={onPlus} accessibilityLabel="More">
        <Ionicons name="add" size={18} color={colors.ink} />
      </Pressable>
    </View>
  );
}

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.chip} onPress={onPress} accessibilityRole="button">
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  pillActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  pillText: { fontSize: 11, fontWeight: "800", letterSpacing: 0.8, color: colors.accent },
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.3)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    borderColor: colors.line,
    padding: space.xl,
    gap: space.md,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", marginTop: space.sm },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.sm },
  stepButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.track, alignItems: "center", justifyContent: "center" },
  stepValue: { minWidth: 52, textAlign: "center", fontSize: 17, fontWeight: "700", color: colors.ink },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: { height: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, justifyContent: "center" },
  chipText: { fontSize: 13, fontWeight: "700", color: colors.accent },
});
