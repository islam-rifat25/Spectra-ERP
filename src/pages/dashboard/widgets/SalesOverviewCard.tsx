import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Box,
    Paper,
    Typography,
} from "@mui/material";

import {
    ShowChartRounded,
} from "@mui/icons-material";

import DashboardService from "../../../services/DashboardService";

interface SalesState {
    today: number;
    week: number;
    month: number;
    year: number;
}

const emptySales: SalesState = {
    today: 0,
    week: 0,
    month: 0,
    year: 0,
};

export default function SalesOverviewCard() {

    const [sales, setSales] =
        useState<SalesState>(emptySales);

    useEffect(() => {

        let mounted = true;

        const load = async () => {

            try {

                const result =
                    await DashboardService.getKPI();

                if (!mounted) {
                    return;
                }

                setSales({

                    today:
                        Number(
                            result?.todaySales?.total
                        ) || 0,

                    week:
                        Number(
                            result?.weekSales?.total
                        ) || 0,

                    month:
                        Number(
                            result?.monthSales?.total
                        ) || 0,

                    year:
                        Number(
                            result?.yearSales?.total
                        ) || 0,
                });

            } catch (error) {

                console.error(
                    "SALES OVERVIEW LOAD ERROR",
                    error
                );
            }
        };

        void load();

        return () => {
            mounted = false;
        };

    }, []);

    const taka = "\u09F3";

    const items = useMemo(
        () => [
            {
                label: "Today",
                value: sales.today,
            },
            {
                label: "This Week",
                value: sales.week,
            },
            {
                label: "This Month",
                value: sales.month,
            },
            {
                label: "This Year",
                value: sales.year,
            },
        ],
        [sales]
    );

    const maxValue =
        Math.max(
            ...items.map(
                (item) => item.value
            ),
            1
        );

    return (
        <Paper
            elevation={0}
            className="spectra-premium-panel spectra-sales-overview"
        >

            <Box className="spectra-panel-heading">

                <Box>

                    <Typography className="spectra-panel-title">
                        Sales Overview
                    </Typography>

                    <Typography className="spectra-panel-subtitle">
                        Live sales performance
                    </Typography>

                </Box>

                <Box className="spectra-panel-icon">
                    <ShowChartRounded />
                </Box>

            </Box>


            <Box className="spectra-sales-chart">

                {items.map((item) => {

                    const width =
                        item.value <= 0
                            ? 2
                            : Math.max(
                                (
                                    item.value /
                                    maxValue
                                ) * 100,
                                6
                            );

                    return (

                        <Box
                            key={item.label}
                            className="spectra-sales-chart-row"
                        >

                            <Box className="spectra-sales-chart-label-row">

                                <Typography>
                                    {item.label}
                                </Typography>

                                <Typography className="amount-income">
                                    {taka}{" "}
                                    {item.value.toLocaleString("en-US")}
                                </Typography>

                            </Box>


                            <Box className="spectra-sales-chart-track">

                                <Box
                                    className="spectra-sales-chart-bar"
                                    sx={{
                                        width:
                                            `${width}%`,
                                    }}
                                />

                            </Box>

                        </Box>
                    );
                })}

            </Box>


            <Box className="spectra-sales-chart-footer">

                <Typography>
                    Income values are highlighted in green.
                </Typography>

            </Box>

        </Paper>
    );
}