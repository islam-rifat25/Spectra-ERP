import { Box, Typography } from "@mui/material";

import {
    TrendingUp,
    Receipt,
    Wallet,
    AccountBalanceWallet,
    PendingActions,
    WorkOutline,
} from "@mui/icons-material";

import KPICard from "./KPICard";

const BUSINESS_DATA = [
    {
        title: "Total Sales",
        value: "৳ 0",
        icon: <TrendingUp />,
        color: "#FF6A00",
    },
    {
        title: "Revenue",
        value: "৳ 0",
        icon: <AccountBalanceWallet />,
        color: "#FF6A00",
    },
    {
        title: "Expenses",
        value: "৳ 0",
        icon: <Wallet />,
        color: "#FF6A00",
    },
    {
        title: "Net Profit",
        value: "৳ 0",
        icon: <Receipt />,
        color: "#FF6A00",
    },
    {
        title: "Pending Payments",
        value: "৳ 0",
        icon: <PendingActions />,
        color: "#FF6A00",
    },
    {
        title: "Active Jobs",
        value: "0",
        icon: <WorkOutline />,
        color: "#FF6A00",
    },
];

export default function BusinessSection() {

    return (

        <Box>

            <Typography
                sx={{
                    color: "#FFFFFF",
                    fontSize: 28,
                    fontWeight: 800,
                    letterSpacing: ".2px",
                    mb: 3,
                }}
            >
                Business Overview
            </Typography>

            <Box
                sx={{
                    display: "grid",

                    gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2,1fr)",
                        md: "repeat(3,1fr)",
                        lg: "repeat(6,1fr)",
                    },

                    gap: 2.5,
                }}
            >

                {BUSINESS_DATA.map((item) => (

                    <KPICard
                        key={item.title}
                        title={item.title}
                        value={item.value}
                        icon={item.icon}
                    />

                ))}

            </Box>

        </Box>

    );

}