import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/Button";
import { BirthdayField, formatBirthday, parseBirthday } from "@/components/ui/Form";
import { SOCIALS } from "@/data/socials";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { friendlyError } from "@/lib/supabase";
import { colors, radius, space, type } from "@/theme";

/** Asks before doing something destructive; uses `confirm()` on web where Alert has no buttons. */
function confirmAction(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: action, style: "destructive", onPress: onConfirm },
  ]);
}

export default function AccountScreen() {
  const { member, updateProfile, signOut, deleteAccount } = useSession();
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [saving, setSaving] = useState(false);
  /** The email choice being saved. Shown straight away: a switch waiting for the server snaps back, which invites repeat taps. */
  const [savingMarketing, setSavingMarketing] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [birthdayError, setBirthdayError] = useState<string | null>(null);

  if (!member) return null;

  const birthday = parseBirthday(day, month, year);

  const saveBirthday = async () => {
    if (!birthday) {
      setBirthdayError("Please enter a valid date of birth (DD / MM / YYYY)");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ birthday });
      haptic.success();
      setBirthdayError(null);
    } catch (e) {
      setBirthdayError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleMarketing = async (value: boolean) => {
    haptic.select();
    setSavingMarketing(value);
    try {
      await updateProfile({ marketingOptIn: value });
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSavingMarketing(null);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <View style={styles.header}>
        <Avatar size={80} />
        <Text style={[type.title, { marginTop: space.md }]}>{member.name}</Text>
        <Text style={[type.caption, { marginTop: 2 }]}>{member.email}</Text>
      </View>

      {/* Birthday — can be set once, so the reward can't be claimed repeatedly. */}
      <Text style={styles.groupLabel}>Birthday</Text>
      {member.birthday ? (
        <View style={styles.group}>
          <Row icon="gift-outline" label={formatBirthday(member.birthday)} detail="A free baklava every birthday" />
        </View>
      ) : (
        <View style={{ gap: space.sm }}>
          <BirthdayField
            day={day}
            month={month}
            year={year}
            onChangeDay={setDay}
            onChangeMonth={setMonth}
            onChangeYear={setYear}
            error={birthdayError ?? undefined}
            hint="Add your birthday for a free baklava every year, starting 30 days after you add it. It can't be changed later."
          />
          <Button label={saving ? "Saving…" : "Save birthday"} variant="secondary" disabled={saving || !day || !month || year.length !== 4} onPress={saveBirthday} />
        </View>
      )}

      <Text style={styles.groupLabel}>Emails</Text>
      <View style={styles.group}>
        <Row
          icon="mail-outline"
          label="News, events & offers"
          detail="Be the first to hear about events and specials"
          right={
            <Switch
              value={savingMarketing ?? member.marketingOptIn}
              disabled={savingMarketing !== null}
              onValueChange={toggleMarketing}
              trackColor={{ true: colors.aegean, false: colors.track }}
              thumbColor={colors.white}
              accessibilityLabel="Receive news, events and offers by email"
            />
          }
        />
      </View>

      <Text style={styles.groupLabel}>Follow us</Text>
      <View style={styles.group}>
        {SOCIALS.map((s, i) => (
          <Row key={s.id} icon={s.icon} label={s.label} value={s.handle} onPress={() => Linking.openURL(s.url)} divider={i > 0} />
        ))}
      </View>

      {member.isStaff && (
        <>
          <Text style={styles.groupLabel}>Staff</Text>
          <View style={styles.group}>
            <Row icon="scan-outline" label="Open staff scanner" onPress={() => router.replace("/staff")} />
          </View>
        </>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={[styles.group, { marginTop: space.xxl }]}>
        <Row icon="time-outline" label="Activity" onPress={() => router.push("/activity")} />
        <Row icon="document-text-outline" label="Terms of Use" onPress={() => router.push("/terms")} divider />
        <Row
          icon="log-out-outline"
          label="Sign out"
          chevron={false}
          divider
          onPress={() => confirmAction("Sign out?", "Your evil eyes and rewards are saved to your account. Sign back in any time with your email.", "Sign out", signOut)}
        />
      </View>
      <Pressable
        style={styles.delete}
        hitSlop={8}
        accessibilityRole="button"
        onPress={() =>
          confirmAction(
            "Delete your account?",
            "This permanently deletes your account, evil eyes and rewards. This can't be undone.",
            "Delete",
            () => deleteAccount().catch((e) => setError(friendlyError(e))),
          )
        }
      >
        <Text style={styles.deleteText}>Delete my account</Text>
      </Pressable>
      <Text style={styles.memberCode}>Member {member.memberCode}</Text>
    </ScrollView>
  );
}

/** One line of a settings group: icon, label (and detail), then a value, a control or a chevron. */
function Row({
  icon,
  label,
  detail,
  value,
  right,
  onPress,
  divider,
  chevron = true,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  detail?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  divider?: boolean;
  /** Off for rows that act straight away (Sign out) rather than open something. */
  chevron?: boolean;
}) {
  const content = (
    <>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {detail && <Text style={[type.caption, { marginTop: 1 }]}>{detail}</Text>}
      </View>
      {value && (
        <Text style={styles.rowValue} numberOfLines={1}>
          {value}
        </Text>
      )}
      {right}
      {onPress && chevron && <Ionicons name="chevron-forward" size={18} color={colors.muted} />}
    </>
  );
  const style = [styles.row, divider && styles.rowDivider];
  return onPress ? (
    <Pressable style={({ pressed }) => [style, pressed && styles.rowPressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
}

const styles = StyleSheet.create({
  root: { padding: space.xl, paddingTop: space.xxl, paddingBottom: space.xxl * 2 },
  header: { alignItems: "center", marginBottom: space.sm },
  groupLabel: { ...type.overline, marginTop: space.xl, marginBottom: space.sm, marginLeft: space.xs },
  group: { backgroundColor: colors.surface, borderRadius: radius.md, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, minHeight: 56, paddingVertical: space.md },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  rowPressed: { backgroundColor: colors.surfaceHigh },
  rowIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: colors.surfaceHigh, alignItems: "center", justifyContent: "center" },
  rowText: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: "500", color: colors.ink },
  rowValue: { fontSize: 14, color: colors.muted, maxWidth: "50%" },
  delete: { alignSelf: "center", marginTop: space.xl, padding: space.sm },
  deleteText: { fontSize: 15, fontWeight: "500", color: colors.danger },
  memberCode: { ...type.caption, textAlign: "center", marginTop: space.lg },
  error: { color: colors.danger, marginTop: space.lg, textAlign: "center" },
});
