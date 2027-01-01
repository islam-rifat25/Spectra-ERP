export const SHADOWS = {
    none: "none",

    sm: "0 4px 12px rgba(0,0,0,0.20)",
    md: "0 8px 22px rgba(0,0,0,0.28)",
    lg: "0 18px 48px rgba(0,0,0,0.36)",

    glass:
        "0 20px 60px rgba(0,0,0,0.35)",

    orangeGlow:
        "0 0 22px rgba(255,106,0,0.22)",

    focus:
        "0 0 0 3px rgba(255,106,0,0.12)",
} as const;

export type ShadowToken = keyof typeof SHADOWS;

export default SHADOWS;
