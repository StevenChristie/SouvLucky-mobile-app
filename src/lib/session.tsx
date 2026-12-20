import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session as AuthSession } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";

import { registerForPushNotifications, unregisterPushNotifications } from "./push";
import { supabase } from "./supabase";
import { resetTerms } from "./terms";

export const STAMPS_PER_CARD = 10;

/** Date of birth. `year` is optional for older accounts created before it was asked for. */
export type Birthday = { day: number; month: number; year?: number | null };

export type Member = {
  id: string;
  name: string;
  email: string;
  memberCode: string;
  birthday: Birthday | null;
  /** Agreed to receive news, events and offers by email (POPIA: must be opt-in). */
  marketingOptIn: boolean;
  isStaff: boolean;
};

export type Reward = {
  id: string;
  kind: "welcome" | "card" | "birthday";
  title: string;
  details: string | null;
  expiresAt: string | null;
};

/** What each kind of reward is called on cards and lists. */
export const REWARD_LABEL: Record<Reward["kind"], string> = { welcome: "Welcome gift", birthday: "Birthday treat", card: "Card complete" };

/** Made-up loyalty card data for testing the rewards screens in development (see DevRewardsPanel). */
export type CardPreview = { stamps: number; cardsCompleted: number; rewards: Reward[] };

export type SignUpDetails = {
  name: string;
  birthday: Birthday | null;
  marketingOptIn: boolean;
  /** Which Terms of Use they agreed to, and when — kept with the account as a consent record. */
  termsVersion: string;
  termsAcceptedAt: string | null;
};

type ProfileRow = {
  id: string;
  email: string;
  name: string;
  member_code: string;
  birthday_day: number | null;
  birthday_month: number | null;
  birthday_year: number | null;
  marketing_opt_in: boolean;
  is_staff: boolean;
  stamps: number;
  cards_completed: number;
  created_at: string;
};

/** `welcomed`: members who have already seen the welcome celebration on this device. */
type Local = { favourites: string[]; welcomed?: Record<string, boolean> };
const LOCAL_KEY = "@souvlucky/local/v1";
const NO_REWARDS: Reward[] = [];

/** The member's card as last loaded, kept on the phone so the app still opens signed in when offline. */
type SavedAccount = { profile: ProfileRow; rewards: Reward[] };
const ACCOUNT_KEY = "@souvlucky/account/v1";

type Session = {
  /** The saved login and profile have been checked — safe to decide which screen to show. */
  hydrated: boolean;
  member: Member | null;
  stamps: number;
  cardsCompleted: number;
  /** Rewards that can still be redeemed. */
  rewards: Reward[];
  /** While set, `stamps`, `cardsCompleted` and `rewards` show this test data instead of the account's. */
  preview: CardPreview | null;
  setPreview: (preview: CardPreview | null) => void;
  favourites: string[];
  /** A new member signing in for the first time on this device — drives the welcome celebration. */
  justJoined: boolean;
  /** Creates an account. Resolves `needsConfirmation: true` when they must confirm their email first. */
  signUp: (email: string, password: string, details: SignUpDetails) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  /** Sends the "confirm your email" message again. */
  resendConfirmation: (email: string) => Promise<void>;
  /** Confirms a new account with the code from the email, which signs them in. */
  confirmEmail: (email: string, code: string) => Promise<void>;
  /** Emails a code for setting a new password. */
  sendPasswordReset: (email: string) => Promise<void>;
  /** Signs in with the emailed code and saves the new password. `saved: false` if they're signed in but the password wasn't saved. */
  resetPassword: (email: string, code: string, password: string) => Promise<{ saved: boolean }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateProfile: (patch: { name?: string; birthday?: Birthday | null; marketingOptIn?: boolean }) => Promise<void>;
  /** Reloads the card and rewards, for pull-to-refresh. */
  refresh: () => Promise<void>;
  toggleFavourite: (itemId: string) => void;
  dismissJustJoined: () => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [local, setLocal] = useState<Local>({ favourites: [] });
  const [localReady, setLocalReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [isNewMember, setIsNewMember] = useState(false);
  const [preview, setPreview] = useState<CardPreview | null>(null);
  const userId = auth?.user.id ?? null;

  // ── Local (device-only) data ──
  useEffect(() => {
    AsyncStorage.getItem(LOCAL_KEY)
      .then((raw) => raw && setLocal({ favourites: [], ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setLocalReady(true));
  }, []);
  const saveLocal = useCallback((fn: (l: Local) => Local) => {
    setLocal((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // ── Loading the member's data ──
  const applyProfile = useCallback((row: ProfileRow) => {
    setProfile(row);
    setIsNewMember(Date.now() - Date.parse(row.created_at) < 7 * 24 * 60 * 60 * 1000);
  }, []);

  const loadRewards = useCallback(async (uid: string) => {
    const { data, error } = await supabase
      .from("rewards")
      .select("id, kind, title, details, expires_at")
      .eq("user_id", uid)
      .is("redeemed_at", null)
      .order("created_at");
    // Offline or failed: keep what's showing.
    if (error) return;
    const now = Date.now();
    setRewards(
      (data ?? [])
        .filter((x) => !x.expires_at || Date.parse(x.expires_at) > now)
        .map((x) => ({ id: x.id, kind: x.kind, title: x.title, details: x.details, expiresAt: x.expires_at })),
    );
  }, []);

  const load = useCallback(
    async (uid: string) => {
      const [p] = await Promise.all([supabase.from("profiles").select("*").eq("id", uid).maybeSingle<ProfileRow>(), loadRewards(uid)]);
      if (p.error) throw p.error;
      if (!p.data) {
        // The account was deleted (say from another phone): sign out instead of leaving them stuck.
        AsyncStorage.removeItem(ACCOUNT_KEY).catch(() => {});
        await supabase.auth.signOut();
        throw new Error("We couldn't find your SouvLucky account. Join again, or contact us if you think this is a mistake.");
      }
      applyProfile(p.data);
    },
    [applyProfile, loadRewards],
  );

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setAuth(data.session);
        if (!data.session) setHydrated(true);
      })
      // Treat an unreadable saved login as signed out, so the splash screen never waits forever.
      .catch(() => setHydrated(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setAuth(session));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const reload = () => load(userId).catch((e) => console.warn("Could not load your SouvLucky account", e));
    // The copy saved on this phone shows straight away (and is all there is when offline); the live data replaces it.
    AsyncStorage.getItem(ACCOUNT_KEY)
      .then((raw) => (raw ? (JSON.parse(raw) as SavedAccount) : null))
      .catch(() => null)
      .then((saved) => {
        if (!alive) return;
        if (saved?.profile.id === userId) {
          applyProfile(saved.profile);
          setRewards(saved.rewards);
          setHydrated(true);
        }
        reload().finally(() => setHydrated(true));
      });

    // Live updates: staff stamping the card or redeeming a reward shows up instantly. A profile change
    // carries the whole new row, so it's applied as is; reward changes reload just the rewards.
    const channel = supabase
      .channel(`member-${userId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, (change) =>
        applyProfile(change.new as ProfileRow),
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "rewards", filter: `user_id=eq.${userId}` }, () => loadRewards(userId))
      .subscribe();

    // Live updates pause while the app is in the background, so catch up when it comes back —
    // e.g. after tapping the birthday notification.
    const appState = AppState.addEventListener("change", (state) => state === "active" && reload());

    registerForPushNotifications(userId).catch((e) => console.warn("Push notifications unavailable", e));

    return () => {
      alive = false;
      supabase.removeChannel(channel);
      appState.remove();
    };
  }, [userId, load, applyProfile, loadRewards]);

  useEffect(() => {
    if (!profile || profile.id !== userId) return;
    const saved: SavedAccount = { profile, rewards };
    AsyncStorage.setItem(ACCOUNT_KEY, JSON.stringify(saved)).catch(() => {});
  }, [profile, rewards, userId]);

  // ── Actions ──
  const actions = useMemo(
    () => ({
      signUp: async (email: string, password: string, details: SignUpDetails) => {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              name: details.name.trim(),
              birthday_day: details.birthday?.day ?? null,
              birthday_month: details.birthday?.month ?? null,
              birthday_year: details.birthday?.year ?? null,
              marketing_opt_in: details.marketingOptIn,
              terms_version: details.termsVersion,
              terms_accepted_at: details.termsAcceptedAt,
            },
          },
        });
        if (error) throw error;
        // Supabase returns an existing address as a user with no identities instead of an error.
        if (data.user && data.user.identities?.length === 0) {
          throw new Error("There's already an account with that email. Tap “Sign in” instead.");
        }
        resetTerms();
        // With “Confirm email” on, there is no session until they click the link in their email.
        return { needsConfirmation: !data.session };
      },
      resendConfirmation: async (email: string) => {
        const { error } = await supabase.auth.resend({ type: "signup", email: email.trim().toLowerCase() });
        if (error) throw error;
      },
      confirmEmail: async (email: string, code: string) => {
        const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "signup" });
        if (error) throw error;
      },
      sendPasswordReset: async (email: string) => {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
        if (error) throw error;
      },
      resetPassword: async (email: string, code: string, password: string) => {
        const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: "recovery" });
        if (error) throw error;
        // The code has signed them in; from here a failure can't be shown on the reset screen, so it's reported instead of thrown.
        const { error: saveError } = await supabase.auth.updateUser({ password });
        if (saveError) console.warn("Could not save the new password", saveError);
        return { saved: !saveError };
      },
      signIn: async (email: string, password: string) => {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
        // Load here rather than waiting for the user id to change: signing back in to the same
        // account (say its data failed to load offline) doesn't change it.
        await load(data.user.id);
      },
      signOut: async () => {
        // While still signed in, so this phone stops getting the member's notifications.
        await unregisterPushNotifications().catch((e) => console.warn("Could not unregister push notifications", e));
        await supabase.auth.signOut();
        AsyncStorage.removeItem(ACCOUNT_KEY).catch(() => {});
        setPreview(null);
      },
      deleteAccount: async () => {
        const { error } = await supabase.rpc("delete_my_account");
        if (error) throw error;
        AsyncStorage.removeItem(ACCOUNT_KEY).catch(() => {});
        await supabase.auth.signOut();
      },
      updateProfile: async (patch: { name?: string; birthday?: Birthday | null; marketingOptIn?: boolean }) => {
        if (!userId) return;
        const row: Record<string, unknown> = {};
        if (patch.name !== undefined) row.name = patch.name.trim();
        if (patch.birthday !== undefined) {
          row.birthday_day = patch.birthday?.day ?? null;
          row.birthday_month = patch.birthday?.month ?? null;
          row.birthday_year = patch.birthday?.year ?? null;
        }
        if (patch.marketingOptIn !== undefined) row.marketing_opt_in = patch.marketingOptIn;
        // One request: the update returns the saved row, so nothing needs fetching again.
        const { data, error } = await supabase.from("profiles").update(row).eq("id", userId).select().single<ProfileRow>();
        if (error) throw error;
        applyProfile(data);
      },
    }),
    [load, applyProfile, userId],
  );

  const refresh = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId, load]);

  const toggleFavourite = useCallback(
    (id: string) =>
      saveLocal((l) => ({ ...l, favourites: l.favourites.includes(id) ? l.favourites.filter((f) => f !== id) : [...l.favourites, id] })),
    [saveLocal],
  );

  // Data from a previous login is ignored as soon as the user signs out or switches account.
  const current = profile && profile.id === userId ? profile : null;
  const currentRewards = current ? rewards : NO_REWARDS;

  // Celebrate once per device for members who joined in the last week (they may have joined, then
  // confirmed their email and signed in later).
  const justJoined = !!current && isNewMember && !local.welcomed?.[current.id];
  const dismissJustJoined = useCallback(() => {
    if (!userId) return;
    saveLocal((l) => ({ ...l, welcomed: { ...l.welcomed, [userId]: true } }));
  }, [userId, saveLocal]);

  const member = useMemo<Member | null>(
    () =>
      current && {
        id: current.id,
        name: current.name,
        email: current.email,
        memberCode: current.member_code,
        birthday:
          current.birthday_day && current.birthday_month
            ? { day: current.birthday_day, month: current.birthday_month, year: current.birthday_year }
            : null,
        marketingOptIn: current.marketing_opt_in,
        isStaff: current.is_staff,
      },
    [current],
  );

  const value = useMemo<Session>(
    () => ({
      hydrated: hydrated && localReady,
      member,
      stamps: preview?.stamps ?? current?.stamps ?? 0,
      cardsCompleted: preview?.cardsCompleted ?? current?.cards_completed ?? 0,
      rewards: preview?.rewards ?? currentRewards,
      preview,
      setPreview,
      favourites: local.favourites,
      justJoined,
      dismissJustJoined,
      ...actions,
      toggleFavourite,
      refresh,
    }),
    [hydrated, localReady, member, current, currentRewards, preview, local.favourites, justJoined, dismissJustJoined, actions, toggleFavourite, refresh],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
