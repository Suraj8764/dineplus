import type { RestaurantSettingsDTO } from "@/types/platform";

export interface ThemePresetDefinition {
  id: RestaurantSettingsDTO["themePreset"];
  name: string;
  tag: string;
  description: string;
  primaryColor: string;
  surfaceColor: string;
  botanicalColor: string;
  inkColor: string;
  isDarkDefault: boolean;
  swatches: [string, string, string, string];
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    id: "veloute-ivory",
    name: "Velouté Ivory",
    tag: "Active",
    description:
      "French Michelin aesthetic, heavy linen warmth, deep terracotta highlights.",
    primaryColor: "#C24B18",
    surfaceColor: "#FFF9ED",
    botanicalColor: "#346247",
    inkColor: "#1D1B15",
    isDarkDefault: false,
    swatches: ["#FFF9ED", "#A03400", "#346247", "#1D1B15"],
  },
  {
    id: "noir-charcoal",
    name: "Noir Charcoal",
    tag: "Steakhouse",
    description:
      "Dark slate luxury, candle-lit contrast, amber spirit & gold brass accents.",
    primaryColor: "#E2632B",
    surfaceColor: "#121110",
    botanicalColor: "#4ADE80",
    inkColor: "#F5F0E6",
    isDarkDefault: true,
    swatches: ["#181614", "#D4AF37", "#8E3A20", "#F4EDE2"],
  },
  {
    id: "tuscan-clay",
    name: "Tuscan Clay",
    tag: "Trattoria",
    description:
      "Sun-baked sienna, rosemary garden green, tactile parchment cards.",
    primaryColor: "#BD4B2A",
    surfaceColor: "#FAF3EC",
    botanicalColor: "#526B4E",
    inkColor: "#2C241E",
    isDarkDefault: false,
    swatches: ["#FAF3EC", "#BD4B2A", "#526B4E", "#2C241E"],
  },
  {
    id: "kyoto-minimal",
    name: "Kyoto Minimal",
    tag: "Kaiseki",
    description:
      "Subtle hinoki cedar tints, sumi ink strokes, ultra-spacious rhythm.",
    primaryColor: "#9E8160",
    surfaceColor: "#F8F7F4",
    botanicalColor: "#3F5E4D",
    inkColor: "#111111",
    isDarkDefault: false,
    swatches: ["#F8F7F4", "#111111", "#9E8160", "#FFFFFF"],
  },
];

export function computeThemeStyleVars(
  settings: Partial<RestaurantSettingsDTO> | null | undefined,
  darkModeOverride?: boolean
): Record<string, string> {
  const isDark =
    typeof darkModeOverride === "boolean"
      ? darkModeOverride
      : Boolean(settings?.defaultDarkMode);

  if (isDark) {
    return {
      "--stitch-primary": settings?.primaryColor || "#e2632b",
      "--stitch-primary-container": "#c24b18",
      "--stitch-surface": "#121110",
      "--stitch-background": "#121110",
      "--stitch-surface-bright": "#2b2723",
      "--stitch-surface-dim": "#121110",
      "--stitch-surface-container-lowest": "#1e1c19",
      "--stitch-surface-container-low": "#1a1816",
      "--stitch-surface-container": "#23201d",
      "--stitch-surface-container-high": "#2c2824",
      "--stitch-surface-container-highest": "#332e29",
      "--stitch-on-surface": "#f5f0e6",
      "--stitch-on-background": "#f5f0e6",
      "--stitch-on-surface-variant": "#a89f91",
      "--stitch-tertiary": "#4ade80",
      "--stitch-tertiary-container": "#274834",
      "--stitch-outline": "#60564d",
      "--stitch-outline-variant": "#3d3731",
      "--stitch-inverse-surface": "#2a2622",
      "--stitch-inverse-on-surface": "#f5f0e6",
    };
  }

  const cardColor =
    settings?.cardFinish === "subtle-cream"
      ? "#FAF7F0"
      : settings?.cardFinish === "warm-clay"
      ? "#F5EDE4"
      : "#FFFFFF";

  const headingFont =
    settings?.fontPairing === "grotesk-inter"
      ? "var(--font-inter), sans-serif"
      : settings?.fontPairing === "cinzel-outfit"
      ? "var(--font-cinzel), serif"
      : "var(--font-playfair), serif";

  const bodyFont =
    settings?.fontPairing === "grotesk-inter"
      ? "var(--font-inter), sans-serif"
      : settings?.fontPairing === "cinzel-outfit"
      ? "var(--font-outfit), sans-serif"
      : "var(--font-jakarta), sans-serif";

  return {
    "--stitch-primary": settings?.primaryColor || "#a03400",
    "--stitch-primary-container": settings?.primaryColor || "#c24b18",
    "--stitch-surface": settings?.surfaceColor || "#fff9ed",
    "--stitch-background": settings?.surfaceColor || "#fff9ed",
    "--stitch-surface-container-lowest": cardColor,
    "--stitch-tertiary": settings?.botanicalColor || "#346247",
    "--stitch-tertiary-container": settings?.botanicalColor || "#4d7b5e",
    "--font-heading": headingFont,
    "--font-sans": bodyFont,
  };
}
