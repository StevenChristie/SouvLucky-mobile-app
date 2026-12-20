import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Form";
import { haptic } from "@/lib/haptics";
import { clearPendingSignIn, getPendingSignIn } from "@/lib/pendingSignIn";
import { useSession } from "@/lib/session";
import { friendlyError } from "@/lib/supabase";
import { colors, radius, space, type } from "@/theme";

const RESEND_AFTER_S = 60;

export default function ConfirmEmailScreen() {
  const insets = useSafeAreaInsets();
  const { email = "" } = useLocalSearchParams<{ email: string }>();
  const { signIn, resendConfirmation, confirmEmail } = useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [wait, setWait] = useState(RESEND_AFTER_S);
  const [code, setCode] = useState("");
  const hasCode = code.length >= 6;

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const continueIn = async () => {
    const pending = getPendingSignIn();
    if (!pending || pending.email !== email) {
      // App was restarted since joining — ask for the password again.
      router.replace({ pathname: "/welcome", params: { mode: "signin", email } });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await signIn(pending.email, pending.password);
      clearPendingSignIn();
      haptic.success();
      // Signed in — the navigator moves into the app by itself.
    } catch (e) {
      haptic.warn();
      const text = /not confirmed/i.test((e as Error).message ?? "")
        ? "Not confirmed yet. Open the email from SouvLucky and tap the confirmation link first."
        : friendlyError(e);
      setMessage({ ok: false, text });
      setBusy(false);
    }
  };

  const confirmWithCode = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await confirmEmail(email, code);
      clearPendingSignIn();
      haptic.success();
      // Signed in — the navigator moves into the app by itself.
    } catch (e) {
      haptic.warn();
      setMessage({ ok: false, text: friendlyError(e) });
      setBusy(false);
    }
  };

  const resend = async () => {
    setMessage(null);
    try {
      await resendConfirmation(email);
      setWait(RESEND_AFTER_S);
      haptic.success();
      setMessage({ ok: true, text: "Sent! Check your inbox for a new email." });
    } catch (e) {
      setMessage({ ok: false, text: friendlyError(e) });
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + space.xl }} keyboardShouldPersistTaps="handled" bounces={false}>
      <Animated.View entering={FadeInDown.duration(500)} style={styles.content}>
        <Animated.View entering={ZoomIn.springify().damping(12).delay(150)} style={styles.icon}>
          <Ionicons name="mail-open-outline" size={44} color={colors.white} />
        </Animated.View>

        <Text style={[type.title, styles.center, { marginTop: space.xl }]}>Confirm your email</Text>
        <Text style={[type.body, styles.center, { marginTop: space.sm }]}>
          We&apos;ve sent a confirmation link to{"\n"}
          <Text style={{ fontWeight: "700", color: colors.ink }}>{email}</Text>
        </Text>

        <View style={styles.steps}>
          {["Open the email from SouvLucky", "Type the code from it below", "Or tap the link in the email, then come back here"].map((s, i) => (
            <View key={s} style={styles.step}>
              <Text style={styles.stepNum}>{i + 1}</Text>
              <Text style={[type.body, { flex: 1 }]}>{s}</Text>
            </View>
          ))}
        </View>

        <View style={styles.code}>
          <Field
            icon="keypad-outline"
            placeholder="Code from the email"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={10}
          />
        </View>

        {message && (
          <Text style={[styles.message, { color: message.ok ? colors.olive : colors.danger }]}>{message.text}</Text>
        )}

        <Button
          label={busy ? "Signing you in…" : hasCode ? "Confirm and sign in" : "I tapped the link, sign me in"}
          icon="checkmark-circle"
          onPress={hasCode ? confirmWithCode : continueIn}
          disabled={busy}
          style={{ alignSelf: "stretch", marginTop: space.lg }}
        />
        {busy && <ActivityIndicator color={colors.accent} style={{ marginTop: space.md }} />}

        <Pressable onPress={resend} disabled={wait > 0} style={styles.link} accessibilityRole="button">
          <Text style={[styles.linkText, wait > 0 && { color: colors.muted }]}>
            {wait > 0 ? `Resend email in ${wait}s` : "Resend confirmation email"}
          </Text>
        </Pressable>
        <Text style={[type.caption, styles.center]}>Can&apos;t find it? Check your spam or promotions folder.</Text>

        <Pressable onPress={() => router.replace("/welcome")} style={styles.link} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.inkSoft }]}>Use a different email</Text>
        </Pressable>
      </Animated.View>

      <View style={{ height: insets.bottom + space.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { alignItems: "center", paddingHorizontal: space.xl },
  center: { textAlign: "center" },
  icon: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.aegean, alignItems: "center", justifyContent: "center" },
  steps: { alignSelf: "stretch", gap: space.sm, marginTop: space.xl, padding: space.lg, borderRadius: radius.md, backgroundColor: colors.surface },
  step: { flexDirection: "row", alignItems: "center", gap: space.md },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.skySoft,
    color: colors.accent,
    textAlign: "center",
    lineHeight: 26,
    fontWeight: "600",
    overflow: "hidden",
  },
  code: { alignSelf: "stretch", marginTop: space.lg },
  message: { textAlign: "center", marginTop: space.lg, fontSize: 14, fontWeight: "600" },
  link: { paddingVertical: space.md },
  linkText: { color: colors.accent, fontWeight: "700", fontSize: 15 },
});
