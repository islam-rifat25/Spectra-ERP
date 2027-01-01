import { createTheme } from "@mui/material/styles";

import { COLORS } from "./colors";
import { components } from "./components";
import { FONT } from "./typography";
import { RADIUS } from "./radius";

const theme = createTheme({
    palette: {
        mode: "dark",

        primary: {
            main: COLORS.primary,
            light: COLORS.primaryHover,
            dark: COLORS.primaryActive,
            contrastText: COLORS.background,
        },

        background: {
            default: COLORS.background,
            paper: COLORS.surface,
        },

        text: {
            primary: COLORS.text,
            secondary: COLORS.textSecondary,
            disabled: COLORS.textDisabled,
        },

        divider: COLORS.divider,

        success: {
            main: COLORS.success,
        },

        warning: {
            main: COLORS.warning,
        },

        error: {
            main: COLORS.danger,
        },

        info: {
            main: COLORS.info,
        },
    },

    typography: {
        fontFamily: FONT.family.primary,

        h1: {
            fontWeight: FONT.weight.bold,
            letterSpacing: "-0.025em",
        },

        h2: {
            fontWeight: FONT.weight.bold,
            letterSpacing: "-0.02em",
        },

        h3: {
            fontWeight: FONT.weight.bold,
            letterSpacing: "-0.015em",
        },

        button: {
            fontWeight: FONT.weight.bold,
            textTransform: "none",
        },
    },

    shape: {
        borderRadius: RADIUS.md,
    },

    components,
});

export default theme;
