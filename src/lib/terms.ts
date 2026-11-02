import { useSyncExternalStore } from "react";

/** Bump this whenever the Terms of Use change, so new acceptances are recorded against the new text. */
export const TERMS_VERSION = "2026-11-01";

// Whether the person signing up has accepted the terms on the Terms screen. Shared between the
// sign-up form and the Terms screen; reset after joining.
let acceptedAt: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function acceptTerms() {
  acceptedAt = new Date().toISOString();
  emit();
}

export function resetTerms() {
  acceptedAt = null;
  emit();
}

export function getTermsAcceptedAt() {
  return acceptedAt;
}

export function useTermsAccepted() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => acceptedAt !== null,
  );
}
