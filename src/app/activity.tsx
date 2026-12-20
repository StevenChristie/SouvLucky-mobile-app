import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";

import { EvilEye } from "@/components/brand/EvilEye";
import { Button } from "@/components/ui/Button";
import { BRANCHES } from "@/data/locations";
import { friendlyError, supabase } from "@/lib/supabase";
import { colors, radius, space, type } from "@/theme";

type Entry = { id: string; kind: "stamp" | "reward"; title: string; at: string; branchId: string | null };

/** "Parkmore · 12 Nov, 14:05" */
function detail(e: Entry) {
  const when = new Date(e.at).toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const branch = BRANCHES.find((b) => b.id === e.branchId)?.short;
  return branch ? `${branch} · ${when}` : when;
}

/** The member's history: every evil eye collected and reward used, newest first. */
export default function ActivityScreen() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      // Row level security returns only the signed-in member's rows.
      Promise.all([
        supabase.from("stamp_events").select("id, branch_id, created_at").order("created_at", { ascending: false }).limit(50),
        supabase.from("rewards").select("id, title, redeemed_at, branch_id").not("redeemed_at", "is", null).order("redeemed_at", { ascending: false }).limit(50),
      ]).then(([stamps, used]) => {
        const failure = stamps.error ?? used.error;
        if (failure) {
          setError(friendlyError(failure));
          return;
        }
        const all: Entry[] = [
          ...(stamps.data ?? []).map((s): Entry => ({ id: `stamp-${s.id}`, kind: "stamp", title: "Evil eye collected", at: s.created_at, branchId: s.branch_id })),
          ...(used.data ?? []).map((r): Entry => ({ id: `reward-${r.id}`, kind: "reward", title: `${r.title} used`, at: r.redeemed_at, branchId: r.branch_id })),
        ];
        setError(null);
        setEntries(all.sort((a, b) => b.at.localeCompare(a.at)));
      }),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={type.title}>Activity</Text>
      <Text style={[type.body, { marginTop: space.xs }]}>Your evil eyes and rewards, newest first.</Text>

      {error ? (
        <View style={styles.state}>
          <Ionicons name="cloud-offline-outline" size={32} color={colors.muted} />
          <Text style={[type.body, styles.center]}>{error}</Text>
          <Button label="Try again" variant="secondary" onPress={load} />
        </View>
      ) : !entries ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.state}>
          <EvilEye size={48} />
          <Text style={[type.body, styles.center]}>Nothing yet. Show your pass when you pay to collect your first evil eye.</Text>
        </View>
      ) : (
        <View style={styles.group}>
          {entries.map((e, i) => (
            <View key={e.id} style={[styles.row, i > 0 && styles.divider]}>
              {e.kind === "stamp" ? (
                <EvilEye size={32} />
              ) : (
                <View style={styles.gift}>
                  <Ionicons name="gift" size={16} color={colors.navy} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{e.title}</Text>
                <Text style={[type.caption, { marginTop: 1 }]}>{detail(e)}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { padding: space.xl, paddingTop: space.xxl, paddingBottom: space.xxl * 2 },
  center: { textAlign: "center" },
  state: { alignItems: "center", gap: space.md, paddingVertical: space.xxl * 2 },
  group: { backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg, marginTop: space.xl },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  gift: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15, fontWeight: "600", color: colors.ink },
});
