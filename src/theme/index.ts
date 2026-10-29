import { Platform, type TextStyle, type ViewStyle } from "react-native";

/** Palette sampled from the splash video: parchment, Aegean blue and sea-foam sky. */
export const colors = {
  cream: "#F3EDE1",
  parchment: "#FBF8F2",
  sand: "#E9E0CE",
  ink: "#1D2A57",
  inkSoft: "#4A5478",
  muted: "#8A8FA6",
  aegean: "#40579B",
  aegeanDeep: "#2D3F7A",
  sky: "#90C0E0",
  skySoft: "#DCEAF4",
  gold: "#C5A059",
  goldSoft: "#F3E6C8",
  olive: "#6E8B4E",
  terracotta: "#D46B45",
  danger: "#C4493D",
  white: "#FFFFFF",
  line: "rgba(29, 42, 87, 0.1)",
  scrim: "rgba(18, 26, 56, 0.45)",
} as const;

export const fonts = {
  /** GFS Didot — loaded in the root layout. */
  display: "GFSDidot",
  body: Platform.select({ ios: "System", default: undefined }),
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 } as const;

/** The Didot display face is kept for page titles only; everything else uses the system font. */
export const type = {
  hero: { fontFamily: fonts.display, fontSize: 36, lineHeight: 42, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.ink },
  heading: { fontSize: 19, lineHeight: 24, fontWeight: "600", letterSpacing: -0.2, color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  label: { fontSize: 15, fontWeight: "600", color: colors.ink },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
  /** A quiet label above a group of settings or a value. */
  overline: { fontSize: 13, fontWeight: "500", color: colors.muted },
} satisfies Record<string, TextStyle>;

export const shadow = {
  /** Cards sitting on the page: a hairline border rather than a drop shadow. */
  soft: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  /** Elements floating above content (tab bar, map cards, pop-ups). */
  lifted: {
    shadowColor: colors.ink,
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
} satisfies Record<string, ViewStyle>;
