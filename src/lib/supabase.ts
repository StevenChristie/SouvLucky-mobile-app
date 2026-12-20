import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY — see .env");
}

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Refresh the session only while the app is in the foreground.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Turns a Supabase/Postgres error into a sentence suitable for showing to people. */
export function friendlyError(error: unknown): string {
  const message = (error as { message?: string } | null)?.message ?? String(error);
  if (/rate limit|only request this after/i.test(message)) return "Too many attempts. Please wait a minute and try again.";
  if (/token has expired|otp.*(expired|invalid)|expired or is invalid/i.test(message)) return "That code is wrong or has expired. Check it, or send a new one.";
  if (/different from the old password/i.test(message)) return "That's your current password. Please choose a new one.";
  if (/invalid login credentials/i.test(message)) return "That email and password don't match. Check them and try again.";
  if (/already registered|already been registered/i.test(message)) return "There's already an account with that email. Tap “Sign in” instead.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email first. Tap the link in the email we sent you.";
  if (/password should be at least/i.test(message)) return "Please use a password of at least 8 characters.";
  if (/weak password|password.*(weak|pwned|leaked)/i.test(message)) return "That password is too easy to guess. Please choose a stronger one.";
  if (/network|fetch/i.test(message)) return "Can't reach SouvLucky right now. Check your internet connection.";
  return message;
}
