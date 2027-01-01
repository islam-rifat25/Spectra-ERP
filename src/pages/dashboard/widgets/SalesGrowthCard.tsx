import {
    useEffect,
    useState,
} from "react";

import {
    Box,
    Button,
    CircularProgress,
    Paper,
    Typography,
} from "@mui/material";

import {
    ArrowDownwardRounded,
    ArrowUpwardRounded,
    InsightsRounded,
    TrendingFlatRounded,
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


const periodTitles:
    Record<SalesPeriod, string> = {

    day: "Today's Sales",

    week: "This Week Sales",

    month: "This Month Sales",

    year: "This Year Sales",
};


export default function SalesGrowthCard() {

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
                    "SALES GROWTH LOAD ERROR",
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


    const taka =
        "\u09F3";


    const growth =
        data?.growth;


    const currentSales =
        Number(
            growth?.currentSales ??
            0
        );


    const growthAmount =
        Number(
            growth?.growthAmount ??
            0
        );


    const rawPercentage =
        growth?.growthPercent;


    const percentage =
        rawPercentage === null
            ? null
            : (
                typeof rawPercentage === "number" &&
                Number.isFinite(rawPercentage)
            )
                ? rawPercentage
                : 0;


    const direction =
        growthAmount > 0
            ? "positive"
            : growthAmount < 0
                ? "negative"
                : "neutral";


    const amountText =
        growthAmount > 0
            ? `+ ${taka} ${Math.abs(growthAmount).toLocaleString("en-US")}`
            : growthAmount < 0
                ? `- ${taka} ${Math.abs(growthAmount).toLocaleString("en-US")}`
                : `${taka} 0`;


    const percentText =
        percentage === null
            ? "NEW"
            : `${percentage >= 0 ? "+" : ""}${(typeof percentage === "number" && Number.isFinite(percentage) ? percentage.toFixed(2) : "0.00")}%`;


    return (

        <Paper
            elevation={0}
            className="spectra-premium-panel spectra-growth-card"
        >

            <Box className="spectra-insight-card-heading">

                <Box>

                    <Typography className="spectra-panel-title">
                        Total Sales Growth
                    </Typography>

                    <Typography className="spectra-panel-subtitle">
                        Sales performance vs previous comparable period
                    </Typography>

                </Box>


                <Box className="spectra-panel-icon">
                    <InsightsRounded />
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
                    : (

                        <Box className="spectra-growth-content">

                            <Box className="spectra-growth-current">

                                <Typography className="spectra-growth-label">
                                    {periodTitles[period]}
                                </Typography>

                                <Typography className="spectra-growth-total amount-income">
                                    {taka}{" "}
                                    {currentSales.toLocaleString("en-US")}
                                </Typography>

                            </Box>


                            <Box className="spectra-growth-metrics">

                                <Box className="spectra-growth-metric">

                                    <Typography>
                                        Growth Amount
                                    </Typography>

                                    <Typography
                                        className={`spectra-growth-number ${direction}`}
                                    >
                                        {amountText}
                                    </Typography>

                                </Box>


                                <Box className="spectra-growth-metric">

                                    <Typography>
                                        Growth
                                    </Typography>

                                    <Box
                                        className={`spectra-growth-percent ${direction}`}
                                    >

                                        {
                                            direction === "positive"
                                                ? <ArrowUpwardRounded />
                                                : direction === "negative"
                                                    ? <ArrowDownwardRounded />
                                                    : <TrendingFlatRounded />
                                        }

                                        <Typography>
                                            {percentText}
                                        </Typography>

                                    </Box>

                                </Box>

                            </Box>


                            <Typography className="spectra-growth-footnote">
                                Compared with the previous equivalent period.
                            </Typography>

                        </Box>
                    )
            }

        </Paper>
    );
}