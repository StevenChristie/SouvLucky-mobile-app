import { useSafeAreaInsets } from "react-native-safe-area-context";

export const TAB_BAR_HEIGHT = 56;

/** Height of the tab bar, including the home-indicator area it sits over. */
export function useTabBarHeight() {
  const { bottom } = useSafeAreaInsets();
  return TAB_BAR_HEIGHT + Math.max(bottom, 8);
}

/** Bottom padding a tab screen needs so its content clears the tab bar. */
export function useTabBarSpace() {
  return useTabBarHeight() + 32;
}
