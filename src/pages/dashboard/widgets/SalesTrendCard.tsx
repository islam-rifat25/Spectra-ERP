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


interface ChartPoint {
    label: string;
    value: number;
    x: number;
    y: number;
}


const emptyState: SalesState = {
    today: 0,
    week: 0,
    month: 0,
    year: 0,
};


function niceAxisMaximum(
    value: number
) {

    if (
        !Number.isFinite(value)
        ||
        value <= 0
    ) {
        return 100;
    }

    const power =
        Math.pow(
            10,
            Math.floor(
                Math.log10(value)
            )
        );

    const normalized =
        value / power;

    let factor =
        10;

    if (normalized <= 1) {
        factor = 1;
    }
    else if (normalized <= 2) {
        factor = 2;
    }
    else if (normalized <= 5) {
        factor = 5;
    }

    return factor * power;
}


function compactMoney(
    value: number
) {

    const amount =
        Math.max(
            0,
            Number(value) || 0
        );

    if (amount >= 1000000) {

        const result =
            amount / 1000000;

        return (
            result % 1 === 0
                ? `${result.toFixed(0)}M`
                : `${result.toFixed(1)}M`
        );
    }

    if (amount >= 1000) {

        const result =
            amount / 1000;

        return (
            result % 1 === 0
                ? `${result.toFixed(0)}K`
                : `${result.toFixed(1)}K`
        );
    }

    return Math.round(
        amount
    ).toLocaleString(
        "en-US"
    );
}


function straightLinePath(
    points: ChartPoint[]
) {

    if (!points.length) {
        return "";
    }

    return points
        .map(
            (
                point,
                index
            ) =>
                (
                    index === 0
                        ? "M "
                        : "L "
                )
                +
                point.x
                +
                " "
                +
                point.y
        )
        .join(" ");
}


export default function SalesTrendCard() {

    const [
        sales,
        setSales,
    ] =
        useState<SalesState>(
            emptyState
        );


    useEffect(
        () => {

            let mounted =
                true;

            const load =
                async () => {

                    try {

                        const result =
                            await DashboardService
                                .getKPI();

                        if (!mounted) {
                            return;
                        }

                        setSales({

                            today:
                                Number(
                                    result
                                        ?.todaySales
                                        ?.total
                                )
                                ||
                                0,

                            week:
                                Number(
                                    result
                                        ?.weekSales
                                        ?.total
                                )
                                ||
                                0,

                            month:
                                Number(
                                    result
                                        ?.monthSales
                                        ?.total
                                )
                                ||
                                0,

                            year:
                                Number(
                                    result
                                        ?.yearSales
                                        ?.total
                                )
                                ||
                                0,
                        });

                    }
                    catch (
                        error
                    ) {

                        console.error(
                            "SALES TREND LOAD ERROR",
                            error
                        );
                    }
                };

            void load();

            return () => {
                mounted = false;
            };

        },
        []
    );


    const items =
        useMemo(
            () => [
                {
                    label: "Today",
                    value: sales.today,
                },
                {
                    label: "Week",
                    value: sales.week,
                },
                {
                    label: "Month",
                    value: sales.month,
                },
                {
                    label: "Year",
                    value: sales.year,
                },
            ],
            [sales]
        );


    const maxValue =
        useMemo(
            () =>
                Math.max(
                    ...items.map(
                        (item) =>
                            item.value
                    ),
                    0
                ),
            [items]
        );


    const axisMaximum =
        useMemo(
            () =>
                niceAxisMaximum(
                    maxValue
                ),
            [maxValue]
        );


    const chart = {
        width: 760,
        height: 250,
        left: 68,
        right: 24,
        top: 18,
        bottom: 44,
    };


    const plotWidth =
        chart.width
        -
        chart.left
        -
        chart.right;


    const plotHeight =
        chart.height
        -
        chart.top
        -
        chart.bottom;


    const baselineY =
        chart.top
        +
        plotHeight;


    const points =
        useMemo(
            () => {

                return items.map(
                    (
                        item,
                        index
                    ) => {

                        const x =
                            chart.left
                            +
                            (
                                items.length <= 1
                                    ? plotWidth / 2
                                    :
                                    (
                                        index
                                        /
                                        (
                                            items.length
                                            -
                                            1
                                        )
                                    )
                                    *
                                    plotWidth
                            );

                        const ratio =
                            Math.max(
                                0,
                                Math.min(
                                    1,
                                    item.value
                                    /
                                    axisMaximum
                                )
                            );

                        const y =
                            chart.top
                            +
                            (
                                1
                                -
                                ratio
                            )
                            *
                            plotHeight;

                        return {
                            ...item,
                            x,
                            y,
                        };
                    }
                );

            },
            [
                items,
                axisMaximum,
                plotWidth,
                plotHeight,
                chart.left,
                chart.top
            ]
        );


    const linePath =
        useMemo(
            () =>
                straightLinePath(
                    points
                ),
            [points]
        );


    const areaPath =
        useMemo(
            () => {

                if (!points.length) {
                    return "";
                }

                return (
                    linePath
                    +
                    ` L ${points[points.length - 1].x} ${baselineY}`
                    +
                    ` L ${points[0].x} ${baselineY}`
                    +
                    " Z"
                );

            },
            [
                points,
                linePath,
                baselineY
            ]
        );


    const ticks = [
        1,
        0.75,
        0.50,
        0.25,
        0,
    ];


    return (

        <Paper
            elevation={0}
            className="spectra-premium-panel spectra-sales-trend-card"
            sx={{
                position: "relative",
                overflow: "hidden",
                minHeight: "304px",
                padding: "16px 18px 14px",
                border: "1px solid rgba(255,255,255,0.09)",
                borderRadius: "16px",
                background:
                    "linear-gradient(145deg, rgba(20,28,38,0.74) 0%, rgba(10,17,26,0.82) 42%, rgba(5,12,20,0.92) 100%)",
                backdropFilter: "blur(10px)",
                boxShadow:
                    "inset 0 1px 0 rgba(255,255,255,0.028), 0 14px 34px rgba(0,0,0,0.16)",
                "&::before": {
                    content: '""',
                    position: "absolute",
                    inset: 0,
                    background:
                        "radial-gradient(circle at 76% 48%, rgba(255,106,0,0.12) 0%, rgba(255,106,0,0.045) 28%, transparent 58%)",
                    pointerEvents: "none",
                },
                "&::after": {
                    content: '""',
                    position: "absolute",
                    inset: 0,
                    background:
                        "linear-gradient(180deg, rgba(255,255,255,0.018) 0%, rgba(255,255,255,0) 24%)",
                    pointerEvents: "none",
                },
            }}
        >

            {/* SPECTRA SALES TREND PREMIUM GLASS */}

            <Box
                sx={{
                    position: "relative",
                    zIndex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    marginBottom: "4px",
                }}
            >

                <Box>

                    <Typography
                        sx={{
                            color: "#F7FAFD",
                            fontSize: "15.5px",
                            fontWeight: 800,
                            lineHeight: 1.18,
                            letterSpacing: "0.1px",
                            textShadow:
                                "0 1px 0 rgba(255,255,255,0.02)",
                        }}
                    >
                        Sales Overview
                    </Typography>


                    <Typography
                        sx={{
                            marginTop: "4px",
                            color: "#94A0AE",
                            fontSize: "10px",
                            fontWeight: 500,
                            letterSpacing: "0.14px",
                        }}
                    >
                        Live sales performance
                    </Typography>

                </Box>


                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        height: "30px",
                        padding: "0 11px",
                        border: "1px solid rgba(255,106,0,0.22)",
                        borderRadius: "9px",
                        color: "#FF8A28",
                        background:
                            "linear-gradient(180deg, rgba(255,122,24,0.10) 0%, rgba(255,122,24,0.055) 100%)",
                        boxShadow:
                            "inset 0 1px 0 rgba(255,255,255,0.025), 0 0 18px rgba(255,106,0,0.08)",
                    }}
                >

                    <ShowChartRounded
                        sx={{
                            fontSize: "16px",
                        }}
                    />

                    <Typography
                        sx={{
                            fontSize: "10px",
                            fontWeight: 700,
                            letterSpacing: "0.18px",
                        }}
                    >
                        Live KPI
                    </Typography>

                </Box>

            </Box>


            <Box
                sx={{
                    position: "relative",
                    zIndex: 1,
                    width: "100%",
                    marginTop: "3px",
                }}
            >

                <svg
                    viewBox={`0 0 ${chart.width} ${chart.height}`}
                    preserveAspectRatio="xMidYMid meet"
                    style={{
                        display: "block",
                        width: "100%",
                        height: "236px",
                        overflow: "visible",
                    }}
                >

                    <defs>

                        <linearGradient
                            id="spectraSalesOverviewArea"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="#FF7A12"
                                stopOpacity="0.24"
                            />
                            <stop
                                offset="40%"
                                stopColor="#FF7A12"
                                stopOpacity="0.11"
                            />
                            <stop
                                offset="100%"
                                stopColor="#FF7A12"
                                stopOpacity="0.015"
                            />
                        </linearGradient>


                        <linearGradient
                            id="spectraSalesLineStroke"
                            x1="0"
                            y1="0"
                            x2="1"
                            y2="0"
                        >
                            <stop
                                offset="0%"
                                stopColor="#FF6B00"
                            />
                            <stop
                                offset="100%"
                                stopColor="#FF8A1F"
                            />
                        </linearGradient>


                        <filter
                            id="spectraSalesLineGlow"
                            x="-30%"
                            y="-30%"
                            width="160%"
                            height="160%"
                        >
                            <feGaussianBlur
                                stdDeviation="3"
                                result="blur"
                            />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>


                        <filter
                            id="spectraSalesPointGlow"
                            x="-80%"
                            y="-80%"
                            width="260%"
                            height="260%"
                        >
                            <feGaussianBlur
                                stdDeviation="2.4"
                                result="blur"
                            />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>

                    </defs>


                    {ticks.map(
                        (
                            ratio,
                            index
                        ) => {

                            const y =
                                chart.top
                                +
                                (
                                    1
                                    -
                                    ratio
                                )
                                *
                                plotHeight;

                            const value =
                                axisMaximum
                                *
                                ratio;

                            return (

                                <g
                                    key={ratio}
                                >

                                    <line
                                        x1={chart.left}
                                        y1={y}
                                        x2={chart.width - chart.right}
                                        y2={y}
                                        stroke={
                                            index === ticks.length - 1
                                                ? "rgba(145,158,171,0.18)"
                                                : "rgba(145,158,171,0.075)"
                                        }
                                        strokeWidth={
                                            index === ticks.length - 1
                                                ? 1.05
                                                : 0.9
                                        }
                                        strokeDasharray={
                                            index === ticks.length - 1
                                                ? "0"
                                                : "3 7"
                                        }
                                    />


                                    <text
                                        x={chart.left - 14}
                                        y={y + 4}
                                        textAnchor="end"
                                        fill="#7E8B98"
                                        fontSize="10"
                                        fontFamily="Segoe UI, Arial, sans-serif"
                                    >
                                        {compactMoney(value)}
                                    </text>

                                </g>
                            );
                        }
                    )}


                    <path
                        d={areaPath}
                        fill="url(#spectraSalesOverviewArea)"
                        stroke="none"
                    />


                    <path
                        d={linePath}
                        fill="none"
                        stroke="url(#spectraSalesLineStroke)"
                        strokeWidth="3.5"
                        strokeLinecap="butt"
                        strokeLinejoin="miter"
                        strokeMiterlimit="8"
                        filter="url(#spectraSalesLineGlow)"
                    />


                    {points.map(
                        (
                            point
                        ) => (

                            <g
                                key={point.label}
                            >

                                <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r="7"
                                    fill="rgba(255,122,18,0.10)"
                                    filter="url(#spectraSalesPointGlow)"
                                />


                                <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r="4.1"
                                    fill="#FF7410"
                                    stroke="#FFC28F"
                                    strokeWidth="1.05"
                                >
                                    <title>
                                        {`${point.label}: ৳ ${point.value.toLocaleString("en-US")}`}
                                    </title>
                                </circle>


                                <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r="1.25"
                                    fill="#FFF2E6"
                                />


                                <text
                                    x={point.x}
                                    y={baselineY + 25}
                                    textAnchor="middle"
                                    fill="#8F9AA8"
                                    fontSize="10.5"
                                    fontFamily="Segoe UI, Arial, sans-serif"
                                >
                                    {point.label}
                                </text>

                            </g>
                        )
                    )}

                </svg>

            </Box>

        </Paper>
    );
}
