import type { Components } from "@mui/material/styles";

import { COLORS } from "./colors";
import { RADIUS } from "./radius";
import { SHADOWS } from "./shadows";

export const components: Components = {
    MuiButton: {
        defaultProps: {
            disableElevation: true,
        },

        styleOverrides: {
            root: {
                minHeight: 40,
                padding: "8px 18px",
                borderRadius: RADIUS.md,
                textTransform: "none",
                fontWeight: 700,
                letterSpacing: 0,
                boxShadow: SHADOWS.none,
            },

            containedPrimary: {
                backgroundColor: COLORS.primary,
                color: COLORS.background,

                "&:hover": {
                    backgroundColor: COLORS.primaryHover,
                    boxShadow: SHADOWS.orangeGlow,
                },

                "&:active": {
                    backgroundColor: COLORS.primaryActive,
                },
            },

            outlinedPrimary: {
                borderColor: COLORS.primary,
                color: COLORS.primary,

                "&:hover": {
                    borderColor: COLORS.primaryHover,
                    backgroundColor: COLORS.primarySoft,
                },
            },
        },
    },

    MuiIconButton: {
        styleOverrides: {
            root: {
                borderRadius: RADIUS.md,
            },
        },
    },

    MuiPaper: {
        styleOverrides: {
            root: {
                backgroundColor: COLORS.surface,
                backgroundImage: "none",
            },
        },
    },

    MuiCard: {
        styleOverrides: {
            root: {
                border: "1px solid " + COLORS.borderStrong,
                borderRadius: RADIUS.lg,
                background: COLORS.glass,
                backgroundImage: "none",
                boxShadow: SHADOWS.glass,
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
            },
        },
    },

    MuiOutlinedInput: {
        styleOverrides: {
            root: {
                borderRadius: RADIUS.md,
                backgroundColor: COLORS.surface,

                "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: COLORS.borderStrong,
                },

                "&:hover .MuiOutlinedInput-notchedOutline": {
                    borderColor: "rgba(255,255,255,0.22)",
                },

                "&.Mui-focused": {
                    boxShadow: SHADOWS.focus,
                },

                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: COLORS.primary,
                },
            },
        },
    },

    MuiInputLabel: {
        styleOverrides: {
            root: {
                color: COLORS.textMuted,

                "&.Mui-focused": {
                    color: COLORS.primaryHover,
                },
            },
        },
    },

    MuiDialog: {
        styleOverrides: {
            paper: {
                border: "1px solid " + COLORS.borderStrong,
                borderRadius: RADIUS.lg,
                background: COLORS.glass,
                backgroundImage: "none",
                boxShadow: SHADOWS.lg,
                backdropFilter: "blur(20px)",
            },
        },
    },

    MuiTableCell: {
        styleOverrides: {
            root: {
                borderColor: COLORS.divider,
            },

            head: {
                color: COLORS.textMuted,
                fontSize: 11,
                fontWeight: 700,
            },

            body: {
                color: COLORS.text,
                fontSize: 12.5,
            },
        },
    },

    MuiChip: {
        styleOverrides: {
            root: {
                borderRadius: RADIUS.round,
                fontWeight: 700,
            },
        },
    },

    MuiTooltip: {
        styleOverrides: {
            tooltip: {
                border: "1px solid " + COLORS.borderStrong,
                borderRadius: RADIUS.sm,
                backgroundColor: COLORS.surfaceRaised,
                color: COLORS.text,
            },
        },
    },
};

export default components;
