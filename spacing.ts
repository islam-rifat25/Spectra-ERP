/**
 * ============================================================
 * Spectra ERP
 * Enterprise Design System
 * Spacing Tokens v1.0
 * ============================================================
 */

export const SPACING = {

    none: 0,

    xs: 4,

    sm: 8,

    md: 12,

    lg: 16,

    xl: 20,

    xxl: 24,

    xxxl: 32,

    section: 40,

    page: 48

} as const;

export type SpacingToken = keyof typeof SPACING;

export default SPACING;