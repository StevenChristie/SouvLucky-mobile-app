/**
 * Holds the email + password of someone waiting to confirm their email, in memory only, so the
 * "I've confirmed — sign me in" button can sign them in without retyping. Never persisted and
 * never put in a URL; cleared as soon as they're signed in (or the app is closed).
 */
let pending: { email: string; password: string } | null = null;

export const setPendingSignIn = (email: string, password: string) => {
  pending = { email, password };
};
export const getPendingSignIn = () => pending;
export const clearPendingSignIn = () => {
  pending = null;
};
