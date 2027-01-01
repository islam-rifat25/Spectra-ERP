import {
    Box,
    Paper,
    Typography,
} from "@mui/material";

import type { ReactNode } from "react";

interface KPICardProps {
    title: string;
    value: string;
    subtitle?: string;
    icon: ReactNode;

    tone?:
        | "orange"
        | "green"
        | "blue"
        | "purple"
        | "red"
        | "yellow";

    valueTone?:
        | "income"
        | "expense"
        | "neutral";
}

export default function KPICard({
    title,
    value,
    subtitle,
    icon,
    tone = "orange",
    valueTone = "neutral",
}: KPICardProps) {
    return (
        <Paper
            elevation={0}
            className={`spectra-target-kpi-card tone-${tone}`}
        >
            <Box className="spectra-target-kpi-icon">
                {icon}
            </Box>

            <Box className="spectra-target-kpi-copy">

                <Typography className="spectra-target-kpi-title">
                    {title}
                </Typography>

                <Typography
                    className={
                        `spectra-target-kpi-value value-${valueTone}`
                    }
                >
                    {value}
                </Typography>

                {subtitle && (
                    <Typography className="spectra-target-kpi-subtitle">
                        {subtitle}
                    </Typography>
                )}

            </Box>
        </Paper>
    );
}