export const COLORS = {
    background: "#0B0F14",
    backgroundElevated: "#10151C",

    surface: "#11161D",
    surfaceRaised: "#151B23",
    card: "#161C24",
    sidebar: "#0F141B",
    header: "#0D141D",

    glass: "rgba(17,22,29,0.88)",
    glassSoft: "rgba(255,255,255,0.05)",

    border: "rgba(255,255,255,0.08)",
    borderStrong: "rgba(255,255,255,0.12)",
    divider: "rgba(255,255,255,0.05)",

    primary: "#FF6A00",
    primaryHover: "#FF7F1A",
    primaryActive: "#E65F00",
    primarySoft: "rgba(255,106,0,0.12)",
    primaryGradientStart: "#FF6A00",
    primaryGradientEnd: "#FF8A26",
    primaryGlow: "rgba(255,106,0,0.28)",

    success: "#22C55E",
    warning: "#F59E0B",
    danger: "#EF4444",
    info: "#3B82F6",
    design: "#8B5CF6",
    edit: "#60A5FA",

    text: "#F5F7FA",
    textSecondary: "#C9CDD3",
    textMuted: "#8B949E",
    textDisabled: "#5F6875",

    white: "#FFFFFF",
    black: "#000000",
    transparent: "transparent",
} as const;

export type ColorToken = keyof typeof COLORS;

export default COLORS;
