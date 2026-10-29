import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session as AuthSession } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { registerForPushNotifications } from "./push";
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
  /** Profile photo — kept on this device only. */
  avatar: string | null;
};

export type Reward = {
  id: string;
  kind: "welcome" | "card" | "birthday";
  title: string;
  details: string | null;
  expiresAt: string | null;
};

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
type Local = { favourites: string[]; avatars: Record<string, string>; welcomed?: Record<string, boolean> };
const LOCAL_KEY = "@souvlucky/local/v1";
const NO_REWARDS: Reward[] = [];

type Session = {
  /** The saved login and profile have been checked — safe to decide which screen to show. */
  hydrated: boolean;
  member: Member | null;
  stamps: number;
  cardsCompleted: number;
  /** Rewards that can still be redeemed. */
  rewards: Reward[];
  favourites: string[];
  /** A new member signing in for the first time on this device — drives the welcome celebration. */
  justJoined: boolean;
  /** Creates an account. Resolves `needsConfirmation: true` when they must confirm their email first. */
  signUp: (email: string, password: string, details: SignUpDetails) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  /** Sends the "confirm your email" message again. */
  resendConfirmation: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateProfile: (patch: { name?: string; birthday?: Birthday | null; marketingOptIn?: boolean }) => Promise<void>;
  setAvatar: (uri: string | null) => void;
  toggleFavourite: (itemId: string) => void;
  dismissJustJoined: () => void;
  refresh: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [local, setLocal] = useState<Local>({ favourites: [], avatars: {} });
  const [hydrated, setHydrated] = useState(false);
  const [isNewMember, setIsNewMember] = useState(false);
  const userId = auth?.user.id ?? null;

  // ── Local (device-only) data ──
  useEffect(() => {
    AsyncStorage.getItem(LOCAL_KEY)
      .then((raw) => raw && setLocal({ favourites: [], avatars: {}, ...JSON.parse(raw) }))
      .catch(() => {});
  }, []);
  const saveLocal = useCallback((fn: (l: Local) => Local) => {
    setLocal((prev) => {
      const next = fn(prev);
      AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  // ── Loading the member's data ──
  const load = useCallback(async (uid: string) => {
    const [p, r] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).single<ProfileRow>(),
      supabase
        .from("rewards")
        .select("id, kind, title, details, expires_at")
        .eq("user_id", uid)
        .is("redeemed_at", null)
        .order("created_at"),
    ]);
    if (p.error) throw p.error;
    setProfile(p.data);
    setIsNewMember(Date.now() - Date.parse(p.data.created_at) < 7 * 24 * 60 * 60 * 1000);
    const now = Date.now();
    setRewards(
      (r.data ?? [])
        .filter((x) => !x.expires_at || Date.parse(x.expires_at) > now)
        .map((x) => ({ id: x.id, kind: x.kind, title: x.title, details: x.details, expiresAt: x.expires_at })),
    );
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setAuth(data.session);
      if (!data.session) setHydrated(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setAuth(session));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    // Fetches from Supabase; state is only set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(userId)
      .catch((e) => console.warn("Could not load your SouvLucky account", e))
      .finally(() => setHydrated(true));

    // Live updates: staff stamping the card or redeeming a reward shows up instantly.
    const channel = supabase
      .channel(`member-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, () => load(userId))
      .on("postgres_changes", { event: "*", schema: "public", table: "rewards", filter: `user_id=eq.${userId}` }, () => load(userId))
      .subscribe();

    registerForPushNotifications(userId).catch((e) => console.warn("Push notifications unavailable", e));

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, load]);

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
          throw new Error("There's already an account with that email — tap “Sign in” instead.");
        }
        resetTerms();
        // With “Confirm email” on, there is no session until they click the link in their email.
        return { needsConfirmation: !data.session };
      },
      resendConfirmation: async (email: string) => {
        const { error } = await supabase.auth.resend({ type: "signup", email: email.trim().toLowerCase() });
        if (error) throw error;
      },
      signIn: async (email: string, password: string) => {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
      },
      signOut: async () => {
        await supabase.auth.signOut();
      },
      deleteAccount: async () => {
        const { error } = await supabase.rpc("delete_my_account");
        if (error) throw error;
        await supabase.auth.signOut();
      },
      updateProfile: async (patch: { name?: string; birthday?: Birthday | null; marketingOptIn?: boolean }) => {
        const { data } = await supabase.auth.getUser();
        if (!data.user) return;
        const row: Record<string, unknown> = {};
        if (patch.name !== undefined) row.name = patch.name.trim();
        if (patch.birthday !== undefined) {
          row.birthday_day = patch.birthday?.day ?? null;
          row.birthday_month = patch.birthday?.month ?? null;
          row.birthday_year = patch.birthday?.year ?? null;
        }
        if (patch.marketingOptIn !== undefined) row.marketing_opt_in = patch.marketingOptIn;
        const { error } = await supabase.from("profiles").update(row).eq("id", data.user.id);
        if (error) throw error;
        await load(data.user.id);
      },
    }),
    [load],
  );

  const setAvatar = useCallback(
    (uri: string | null) => {
      if (!userId) return;
      saveLocal((l) => {
        const avatars = { ...l.avatars };
        if (uri) avatars[userId] = uri;
        else delete avatars[userId];
        return { ...l, avatars };
      });
    },
    [userId, saveLocal],
  );

  const toggleFavourite = useCallback(
    (id: string) =>
      saveLocal((l) => ({ ...l, favourites: l.favourites.includes(id) ? l.favourites.filter((f) => f !== id) : [...l.favourites, id] })),
    [saveLocal],
  );

  const refresh = useCallback(async () => {
    if (userId) await load(userId);
  }, [userId, load]);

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
        avatar: local.avatars[current.id] ?? null,
      },
    [current, local.avatars],
  );

  const value = useMemo<Session>(
    () => ({
      hydrated,
      member,
      stamps: current?.stamps ?? 0,
      cardsCompleted: current?.cards_completed ?? 0,
      rewards: currentRewards,
      favourites: local.favourites,
      justJoined,
      dismissJustJoined,
      ...actions,
      setAvatar,
      toggleFavourite,
      refresh,
    }),
    [hydrated, member, current, currentRewards, local.favourites, justJoined, dismissJustJoined, actions, setAvatar, toggleFavourite, refresh],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
