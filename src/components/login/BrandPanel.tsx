import {
    Box,
    Chip,
    Stack,
    Typography,
} from "@mui/material";

import type { ReactNode } from "react";

import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import PrecisionManufacturingRoundedIcon from "@mui/icons-material/PrecisionManufacturingRounded";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import SecurityRoundedIcon from "@mui/icons-material/SecurityRounded";

export default function BrandPanel() {
    return (
        <Box className="spectra-brand-panel">
            <Chip
                icon={<AutoAwesomeRoundedIcon />}
                label="Enterprise Resource Planning"
                className="spectra-brand-chip"
            />

            <Typography className="spectra-brand-title">
                Control your
            </Typography>

            <Typography className="spectra-brand-title spectra-brand-title-accent">
                entire business.
            </Typography>

            <Typography className="spectra-brand-description">
                Manufacturing, work orders, customers, finance and
                business operations — connected through one secure
                desktop ERP.
            </Typography>

            <Stack
                spacing={1.7}
                className="spectra-brand-features"
            >
                <Feature
                    icon={<PrecisionManufacturingRoundedIcon />}
                    title="Production & Work Orders"
                    description="Track jobs from creation to delivery"
                />

                <Feature
                    icon={<AccountBalanceRoundedIcon />}
                    title="Finance & Accounting"
                    description="Manage payments, expenses and accounts"
                />

                <Feature
                    icon={<SecurityRoundedIcon />}
                    title="Secure Business Control"
                    description="Role-based access and approval workflow"
                />
            </Stack>
        </Box>
    );
}

type FeatureProps = {
    icon: ReactNode;
    title: string;
    description: string;
};

function Feature({
    icon,
    title,
    description,
}: FeatureProps) {
    return (
        <Box className="spectra-brand-feature">
            <Box className="spectra-brand-feature-icon">
                {icon}
            </Box>

            <Box>
                <Typography className="spectra-brand-feature-title">
                    {title}
                </Typography>

                <Typography className="spectra-brand-feature-description">
                    {description}
                </Typography>
            </Box>
        </Box>
    );
}