/**
 * ============================================================
 * Spectra ERP
 * Enterprise Design System
 * Radius Tokens v1.0
 * ============================================================
 */

export const RADIUS = {

    none: 0,

    xs: 4,

    sm: 8,

    md: 12,

    lg: 16,

    xl: 18,

    round: 9999

} as const;

export type RadiusToken = keyof typeof RADIUS;

export default RADIUS;