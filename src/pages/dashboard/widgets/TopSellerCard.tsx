import {
    useEffect,
    useState,
} from "react";

import {
    Avatar,
    Box,
    Button,
    CircularProgress,
    Paper,
    Typography,
} from "@mui/material";

import {
    EmojiEventsRounded,
    ReceiptLongOutlined,
    SellOutlined,
} from "@mui/icons-material";

import DashboardService from "../../../services/DashboardService";

import type {
    SalesInsights,
    SalesPeriod,
} from "../../../services/DashboardService";


const periods: Array<{
    value: SalesPeriod;
    label: string;
}> = [
    {
        value: "day",
        label: "Day",
    },
    {
        value: "week",
        label: "Week",
    },
    {
        value: "month",
        label: "Month",
    },
    {
        value: "year",
        label: "Year",
    },
];


const periodText:
    Record<SalesPeriod, string> = {

    day: "This Day",

    week: "This Week",

    month: "This Month",

    year: "This Year",
};


export default function TopSellerCard() {

    const [
        period,
        setPeriod,
    ] =
        useState<SalesPeriod>(
            "month"
        );


    const [
        data,
        setData,
    ] =
        useState<SalesInsights | null>(
            null
        );


    const [
        loading,
        setLoading,
    ] =
        useState(false);


    useEffect(() => {

        let mounted = true;


        const load = async () => {

            try {

                setLoading(true);

                const result =
                    await DashboardService
                        .getSalesInsights(
                            period
                        );

                if (mounted) {
                    setData(result);
                }

            } catch (error) {

                console.error(
                    "TOP SELLER LOAD ERROR",
                    error
                );

                if (mounted) {
                    setData(null);
                }

            } finally {

                if (mounted) {
                    setLoading(false);
                }
            }
        };


        void load();


        return () => {
            mounted = false;
        };

    }, [period]);


    const seller =
        data?.topSeller;


    const taka =
        "\u09F3";


    const initials =
        seller?.fullName
            ?.split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(
                (part) =>
                    part
                        .charAt(0)
                        .toUpperCase()
            )
            .join("") ||
        "TS";


    return (

        <Paper
            elevation={0}
            className="spectra-premium-panel spectra-top-seller-card"
        >

            <Box className="spectra-insight-card-heading">

                <Box>

                    <Typography className="spectra-panel-title">
                        Top Seller
                    </Typography>

                    <Typography className="spectra-panel-subtitle">
                        Best sales performer • {periodText[period]}
                    </Typography>

                </Box>


                <Box className="spectra-panel-icon spectra-trophy-icon">
                    <EmojiEventsRounded />
                </Box>

            </Box>


            <Box className="spectra-period-switcher">

                {periods.map((item) => (

                    <Button
                        key={item.value}
                        className={
                            period === item.value
                                ? "spectra-period-button active"
                                : "spectra-period-button"
                        }
                        onClick={() =>
                            setPeriod(
                                item.value
                            )
                        }
                    >
                        {item.label}
                    </Button>

                ))}

            </Box>


            {
                loading
                    ? (

                        <Box className="spectra-insight-loading">
                            <CircularProgress size={24} />
                        </Box>

                    )
                    : seller
                        ? (

                            <Box className="spectra-top-seller-content">

                                <Box className="spectra-seller-profile">

                                    <Avatar className="spectra-seller-avatar">
                                        {initials}
                                    </Avatar>


                                    <Box>

                                        <Typography className="spectra-seller-name">
                                            {seller.fullName}
                                        </Typography>

                                        <Typography className="spectra-seller-designation">
                                            {
                                                seller.designation?.trim() ||
                                                "Designation not assigned"
                                            }
                                        </Typography>

                                    </Box>

                                </Box>


                                <Box className="spectra-seller-stats">

                                    <Box className="spectra-seller-stat">

                                        <SellOutlined />

                                        <Box>

                                            <Typography>
                                                Total Sales
                                            </Typography>

                                            <strong>
                                                {taka}{" "}
                                                {seller.sales.toLocaleString("en-US")}
                                            </strong>

                                        </Box>

                                    </Box>


                                    <Box className="spectra-seller-stat">

                                        <ReceiptLongOutlined />

                                        <Box>

                                            <Typography>
                                                Invoices
                                            </Typography>

                                            <strong>
                                                {seller.invoiceCount.toLocaleString("en-US")}
                                            </strong>

                                        </Box>

                                    </Box>

                                </Box>

                            </Box>

                        )
                        : (

                            <Box className="spectra-seller-empty">

                                <EmojiEventsRounded />

                                <Typography className="spectra-seller-empty-title">
                                    No seller data yet
                                </Typography>

                                <Typography className="spectra-seller-empty-subtitle">
                                    Sales will appear after customers are assigned
                                    to sales users and invoices are created.
                                </Typography>

                            </Box>
                        )
            }

        </Paper>
    );
}