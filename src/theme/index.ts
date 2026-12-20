import type { TextStyle, ViewStyle } from "react-native";

/** "Aegean night": deep navy pages, the cobalt of an evil-eye bead for buttons and a lighter blue for links and icons. */
export const colors = {
  background: "#101A38",
  /** Cards, fields and chips that sit on the page. */
  surface: "#1A2652",
  /** Icon tiles and pressed rows sitting on a card. */
  surfaceHigh: "#24316A",
  /** The unfilled part of progress bars and switches. */
  track: "#2D3A6A",
  /** Text, from strongest to quietest. */
  ink: "#F4F6FC",
  inkSoft: "#C9D0E6",
  muted: "#97A1C3",
  /** Buttons, the selected tab and other filled shapes, with white on top. */
  aegean: "#2E6FDB",
  /** Links, prices and icons: the blue that reads on the dark background. */
  accent: "#8EC1F2",
  /** Brand colours that never change with the theme: the evil eye's pupil, the QR code, the logo. */
  navy: "#1D2A57",
  logo: "#40579B",
  sky: "#90C0E0",
  /** Tinted backgrounds for pills and icon circles. */
  skySoft: "rgba(142, 193, 242, 0.14)",
  /** The splash's paper: a light surface for vouchers and news cards, with navy text on top. */
  paper: "#F2ECE0",
  paperMuted: "#5C668A",
  gold: "#C5A059",
  goldSoft: "rgba(197, 160, 89, 0.16)",
  olive: "#7A9A56",
  terracotta: "#D46B45",
  danger: "#E86A5D",
  uberEats: "#06C167",
  white: "#FFFFFF",
  line: "rgba(255, 255, 255, 0.1)",
  scrim: "rgba(4, 8, 20, 0.6)",
} as const;

export const fonts = {
  /** GFS Didot — loaded in the root layout. */
  display: "GFSDidot",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
/** `md` for cards and buttons, `lg` for hero photos and the loyalty card. */
export const radius = { md: 16, lg: 22, xl: 28, pill: 999 } as const;

/**
 * Didot for page and dish titles only; everything else is the system font in three weights
 * (400 text, 500 quiet labels, 600 emphasis), so hierarchy comes from size rather than boldness.
 */
export const type = {
  hero: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.ink },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: "600", letterSpacing: -0.3, color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  label: { fontSize: 16, lineHeight: 21, fontWeight: "600", color: colors.ink },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
  /** A quiet label above a group of settings or a value. */
  overline: { fontSize: 13, fontWeight: "500", color: colors.muted },
  /** Small capitals on cards and tickets ("WELCOME GIFT"). */
  eyebrow: { fontSize: 11, fontWeight: "600", letterSpacing: 1.4, textTransform: "uppercase", color: colors.muted },
} satisfies Record<string, TextStyle>;

export const shadow = {
  /** Elements floating above content (tab bar, map cards, pop-ups). */
  lifted: {
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
} satisfies Record<string, ViewStyle>;
