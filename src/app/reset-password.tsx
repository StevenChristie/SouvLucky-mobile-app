import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { EMAIL_PATTERN, Field, PasswordField } from "@/components/ui/Form";
import { toast } from "@/components/ui/Toast";
import { haptic } from "@/lib/haptics";
import { goBack } from "@/lib/navigation";
import { useSession } from "@/lib/session";
import { friendlyError } from "@/lib/supabase";
import { colors, space, type } from "@/theme";

const RESEND_AFTER_S = 60;

/**
 * Forgot password: email → a code from the email → a new password, all inside the app.
 * The "Reset password" email template in Supabase must show the code: {{ .Token }}.
 */
export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ email?: string }>();
  const { sendPasswordReset, resetPassword } = useSession();
  const [email, setEmail] = useState(params.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  /** The code has been sent: ask for it and the new password. */
  const [sent, setSent] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const cleanEmail = email.trim().toLowerCase();
  const emailOk = EMAIL_PATTERN.test(cleanEmail);
  const codeOk = code.length >= 6;
  const passwordOk = password.length >= 8;

  const send = async () => {
    setTouched(true);
    if (!emailOk || busy) {
      haptic.warn();
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await sendPasswordReset(cleanEmail);
      haptic.success();
      setSent(true);
      setTouched(false);
      setWait(RESEND_AFTER_S);
    } catch (e) {
      haptic.warn();
      setMessage({ ok: false, text: friendlyError(e) });
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setTouched(true);
    if (!codeOk || !passwordOk || busy) {
      haptic.warn();
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      // A correct code signs them in, so the navigator moves into the app by itself.
      const { saved } = await resetPassword(cleanEmail, code, password);
      if (saved) {
        haptic.success();
        toast.show("Password updated", "checkmark-circle", colors.olive);
      } else {
        haptic.warn();
        toast.show("Signed in, but your new password wasn't saved", "alert-circle", colors.danger);
      }
    } catch (e) {
      haptic.warn();
      setMessage({ ok: false, text: friendlyError(e) });
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + space.xl }} keyboardShouldPersistTaps="handled" bounces={false}>
      <Animated.View entering={FadeInDown.duration(500)} style={styles.content}>
        <Animated.View entering={ZoomIn.springify().damping(12).delay(150)} style={styles.icon}>
          <Ionicons name="key-outline" size={44} color={colors.white} />
        </Animated.View>

        <Animated.View key={String(sent)} entering={FadeIn.duration(300)} style={styles.stretch}>
          <Text style={[type.title, styles.center, { marginTop: space.xl }]}>{sent ? "Check your email" : "Forgot your password?"}</Text>
          <Text style={[type.body, styles.center, { marginTop: space.sm }]}>
            {sent ? (
              <>
                If there&apos;s an account for <Text style={styles.strong}>{cleanEmail}</Text>, we&apos;ve sent it a code. Enter it below with your new password.
              </>
            ) : (
              "Enter your email and we'll send you a code to set a new one."
            )}
          </Text>

          <View style={styles.form}>
            {sent ? (
              <>
                <Field
                  icon="keypad-outline"
                  placeholder="Code from the email"
                  value={code}
                  onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
                  error={touched && !codeOk ? "Please enter the code from the email" : undefined}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  maxLength={10}
                />
                <PasswordField
                  placeholder="New password (8+ characters)"
                  value={password}
                  onChangeText={setPassword}
                  error={touched && !passwordOk ? "Please use at least 8 characters" : undefined}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  returnKeyType="go"
                  onSubmitEditing={save}
                />
              </>
            ) : (
              <Field
                icon="mail-outline"
                placeholder="Email address"
                value={email}
                onChangeText={setEmail}
                error={touched && !emailOk ? "Please enter a valid email" : undefined}
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="send"
                onSubmitEditing={send}
              />
            )}

            {message && <Text style={[styles.message, { color: message.ok ? colors.olive : colors.danger }]}>{message.text}</Text>}

            {sent ? (
              <Button label={busy ? "Saving…" : "Save new password"} icon="checkmark-circle" onPress={save} disabled={busy} />
            ) : (
              <Button label={busy ? "Sending…" : "Send me a code"} icon="send" onPress={send} disabled={busy} />
            )}
          </View>
        </Animated.View>

        {sent && (
          <>
            <Pressable onPress={send} disabled={wait > 0 || busy} style={styles.link} accessibilityRole="button">
              <Text style={[styles.linkText, wait > 0 && { color: colors.muted }]}>{wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}</Text>
            </Pressable>
            <Text style={[type.caption, styles.center]}>Can&apos;t find it? Check your spam or promotions folder.</Text>
          </>
        )}

        <Pressable onPress={() => goBack("/welcome")} style={styles.link} accessibilityRole="button">
          <Text style={[styles.linkText, { color: colors.inkSoft }]}>Back to sign in</Text>
        </Pressable>
      </Animated.View>

      <View style={{ height: insets.bottom + space.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { alignItems: "center", paddingHorizontal: space.xl },
  stretch: { alignSelf: "stretch" },
  center: { textAlign: "center" },
  strong: { fontWeight: "700", color: colors.ink },
  icon: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.aegean, alignItems: "center", justifyContent: "center" },
  form: { gap: space.md, marginTop: space.xl },
  message: { textAlign: "center", fontSize: 14, fontWeight: "600" },
  link: { paddingVertical: space.md },
  linkText: { color: colors.accent, fontWeight: "700", fontSize: 15 },
});
