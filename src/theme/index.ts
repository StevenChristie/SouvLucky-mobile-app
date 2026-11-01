import { Platform, type TextStyle, type ViewStyle } from "react-native";

/** "Aegean night": deep navy pages, the logo blue (brightened) for buttons and a lighter blue for links and icons. */
export const colors = {
  background: "#101A38",
  /** Cards, fields and chips that sit on the page. */
  surface: "#1A2652",
  /** The unfilled part of progress bars and switches. */
  track: "#2D3A6A",
  /** The intro video's paper background; the splash colour in app.json matches it. */
  splash: "#F3EDE1",
  /** Text, from strongest to quietest. */
  ink: "#F4F6FC",
  inkSoft: "#C9D0E6",
  muted: "#97A1C3",
  /** Buttons, the selected tab and other filled shapes, with white on top. */
  aegean: "#4C68C9",
  /** Links, prices and icons: the blue that reads on the dark background. */
  accent: "#97ADF2",
  /** Brand colours that never change with the theme: the evil eye's pupil, the QR code, the logo. */
  navy: "#1D2A57",
  logo: "#40579B",
  sky: "#90C0E0",
  /** Tinted backgrounds for pills and icon circles. */
  skySoft: "rgba(151, 173, 242, 0.14)",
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
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
} satisfies Record<string, ViewStyle>;
