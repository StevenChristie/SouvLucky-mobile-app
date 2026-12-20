import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextInputInstance } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Logo, Waves } from "@/components/brand/Decor";
import { Button } from "@/components/ui/Button";
import { BirthdayField, Checkbox, EMAIL_PATTERN, Field, parseBirthday, PasswordField } from "@/components/ui/Form";
import { haptic } from "@/lib/haptics";
import { setPendingSignIn } from "@/lib/pendingSignIn";
import { useSession } from "@/lib/session";
import { getTermsAcceptedAt, TERMS_VERSION, useTermsAccepted } from "@/lib/terms";
import { friendlyError } from "@/lib/supabase";
import { colors, radius, space, type } from "@/theme";

const HERO = require("@assets/images/photos/santorini.jpg");

type Mode = "join" | "signin";

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { signUp, signIn } = useSession();
  // Arriving from the confirm-email screen pre-fills sign-in.
  const params = useLocalSearchParams<{ mode?: Mode; email?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === "signin" ? "signin" : "join");
  /** Joining takes two short steps: account details, then birthday and terms. */
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(params.email ?? "");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [password, setPassword] = useState("");
  const agreed = useTermsAccepted();
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const joining = mode === "join";
  const nameOk = name.trim().length >= 2;
  const emailOk = EMAIL_PATTERN.test(email.trim());
  const passwordOk = joining ? password.length >= 8 : password.length > 0;
  const birthday = parseBirthday(birthDay, birthMonth, birthYear);
  const birthdayOk = birthday !== undefined;
  const accountOk = nameOk && emailOk && passwordOk;
  const firstStep = joining && step === 1;
  const valid = firstStep ? accountOk : joining ? accountOk && birthdayOk && agreed : emailOk && passwordOk;

  const submit = async () => {
    setTouched(true);
    setServerError(null);
    if (!valid || sending) {
      haptic.warn();
      return;
    }
    if (firstStep) {
      haptic.select();
      setTouched(false);
      setStep(2);
      return;
    }
    setSending(true);
    try {
      // Once signed in, the session updates and the navigator moves into the app by itself.
      const cleanEmail = email.trim().toLowerCase();
      if (joining) {
        const { needsConfirmation } = await signUp(cleanEmail, password, {
          name,
          birthday: birthday ?? null,
          marketingOptIn,
          termsVersion: TERMS_VERSION,
          termsAcceptedAt: getTermsAcceptedAt(),
        });
        haptic.success();
        if (needsConfirmation) {
          setPendingSignIn(cleanEmail, password);
          router.push({ pathname: "/confirm-email", params: { email: cleanEmail } });
        }
      } else {
        await signIn(cleanEmail, password);
        haptic.success();
      }
    } catch (e) {
      haptic.warn();
      if (!joining && /not confirmed/i.test((e as Error).message ?? "")) {
        // Signed up but hasn't clicked the link yet — show the confirm screen (with resend).
        const cleanEmail = email.trim().toLowerCase();
        setPendingSignIn(cleanEmail, password);
        router.push({ pathname: "/confirm-email", params: { email: cleanEmail } });
        return;
      }
      setServerError(friendlyError(e));
    } finally {
      setSending(false);
    }
  };

  const switchMode = () => {
    haptic.select();
    setMode(joining ? "signin" : "join");
    setStep(1);
    setTouched(false);
    setServerError(null);
    setPassword("");
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View style={styles.hero}>
          <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
          <LinearGradient colors={["rgba(16,26,56,0)", "rgba(16,26,56,0.35)", colors.background]} locations={[0.35, 0.7, 1]} style={StyleSheet.absoluteFill} />
        </View>

        <View style={styles.body}>
          <Animated.View entering={FadeInDown.duration(600).delay(100)} style={{ alignItems: "center" }}>
            <Logo width={220} />
          </Animated.View>

          <Animated.View key={`${mode}-${step}`} entering={FadeIn.duration(300)}>
            <Text style={[type.title, styles.center, { marginTop: space.lg }]}>{!joining ? "Welcome back" : firstStep ? "Join the family" : "Almost there"}</Text>
            <Text style={[type.body, styles.center, { marginTop: space.xs }]}>
              {!joining
                ? "Sign in with your email and password."
                : firstStep
                  ? "Register today and your first gyro is on us."
                  : "Add your birthday for a free treat every year, then agree to the terms."}
            </Text>
            {joining && (
              <View style={styles.steps} accessibilityLabel={`Step ${step} of 2`}>
                <View style={[styles.stepDot, styles.stepDotOn]} />
                <View style={[styles.stepDot, step === 2 && styles.stepDotOn]} />
              </View>
            )}
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(600).delay(340)} style={{ marginTop: space.xl, gap: space.md }}>
            {firstStep && (
              <Field
                icon="person-outline"
                placeholder="Your name"
                value={name}
                onChangeText={setName}
                error={touched && !nameOk ? "Please enter your name" : undefined}
                textContentType="name"
                autoComplete="name"
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            )}
            {(!joining || firstStep) && (
              <>
                <Field
                  ref={emailRef}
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
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
                <PasswordField
                  ref={passwordRef}
                  placeholder={joining ? "Create a password (8+ characters)" : "Password"}
                  value={password}
                  onChangeText={setPassword}
                  error={touched && !passwordOk ? (joining ? "Please use at least 8 characters" : "Please enter your password") : undefined}
                  textContentType={joining ? "newPassword" : "password"}
                  autoComplete={joining ? "new-password" : "current-password"}
                  returnKeyType={joining ? "next" : "go"}
                  onSubmitEditing={submit}
                />
              </>
            )}

            {!joining && (
              <Pressable
                onPress={() => router.push({ pathname: "/reset-password", params: { email: email.trim().toLowerCase() } })}
                style={styles.forgot}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={styles.link}>Forgot password?</Text>
              </Pressable>
            )}

            {joining && !firstStep && (
              <>
                <BirthdayField
                  day={birthDay}
                  month={birthMonth}
                  year={birthYear}
                  onChangeDay={setBirthDay}
                  onChangeMonth={setBirthMonth}
                  onChangeYear={setBirthYear}
                  error={touched && !birthdayOk ? "Please enter a valid date of birth (DD / MM / YYYY)" : undefined}
                />
                {agreed ? (
                  <View style={styles.agreed}>
                    <Ionicons name="checkmark-circle" size={22} color={colors.olive} />
                    <Text style={[styles.agreedText, { flex: 1 }]}>You&apos;ve agreed to the Terms of Use</Text>
                    <Pressable onPress={() => router.push("/terms")} hitSlop={8} accessibilityRole="button">
                      <Text style={styles.link}>View</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View>
                    <Button
                      label="Read & agree to the Terms of Use"
                      icon="document-text-outline"
                      variant="secondary"
                      onPress={() => router.push("/terms")}
                      style={touched ? { borderColor: colors.danger, borderWidth: 1.5 } : undefined}
                    />
                    {touched && <Text style={styles.termsError}>Please read and agree to the Terms of Use to join</Text>}
                  </View>
                )}
                <Checkbox checked={marketingOptIn} onChange={setMarketingOptIn}>
                  Send me news, events and offers by email. You can unsubscribe at any time.
                </Checkbox>
              </>
            )}

            {serverError && <Text style={styles.serverError}>{serverError}</Text>}

            <Button
              label={sending ? (joining ? "Creating your account…" : "Signing in…") : firstStep ? "Continue" : joining ? "Join the family" : "Sign in"}
              onPress={submit}
              disabled={sending}
              style={{ marginTop: space.sm, opacity: valid ? 1 : 0.6 }}
            />

            {joining && !firstStep && (
              <Button
                label="Back"
                variant="ghost"
                onPress={() => {
                  setTouched(false);
                  setServerError(null);
                  setStep(1);
                }}
              />
            )}

            <Pressable onPress={switchMode} style={styles.switch} accessibilityRole="button">
              <Text style={styles.switchText}>
                {joining ? "Already a member? " : "New here? "}
                <Text style={styles.link}>{joining ? "Sign in" : "Join the family"}</Text>
              </Text>
            </Pressable>
          </Animated.View>
        </View>

        <Waves style={{ marginTop: "auto" }} />
        <View style={{ height: insets.bottom, backgroundColor: colors.logo }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  hero: { height: 260 },
  body: { paddingHorizontal: space.xl, marginTop: -70 },
  center: { textAlign: "center" },
  link: { color: colors.accent, fontWeight: "700", textDecorationLine: "underline" },
  serverError: { color: colors.danger, fontSize: 14, textAlign: "center" },
  forgot: { alignSelf: "flex-end" },
  steps: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: space.md },
  stepDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.track },
  stepDotOn: { width: 18, backgroundColor: colors.gold },
  switch: { alignItems: "center", paddingVertical: space.sm },
  switchText: { fontSize: 14, color: colors.inkSoft },
  agreed: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: "rgba(110,139,78,0.12)",
  },
  agreedText: { fontSize: 14, fontWeight: "600", color: colors.olive },
  termsError: { color: colors.danger, fontSize: 12, marginTop: 4, marginLeft: space.sm },
});
