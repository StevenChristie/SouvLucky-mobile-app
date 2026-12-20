import { router, type Href } from "expo-router";

/**
 * Closes the current screen. `router.back()` throws ("GO_BACK was not handled") when there is
 * nothing to go back to — e.g. a sheet opened from a link or after a reload — so fall back to
 * `fallback` instead.
 */
export function goBack(fallback: Href = "/") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
