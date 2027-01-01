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
    DarkModeRounded,
    LightModeRounded,
    NightsStayRounded,
    WbSunnyRounded,
    WbTwilightRounded,
} from "@mui/icons-material";


type PrayerName =
    | "Fajr"
    | "Dhuhr"
    | "Asr"
    | "Maghrib"
    | "Isha";


type PrayerResponse = {

    date:
        string;

    city:
        string;

    country:
        string;

    timings:
        Record<
            PrayerName,
            string
        >;
};


const prayerItems = [

    {
        key:
            "Fajr" as PrayerName,

        label:
            "\u09ab\u099c\u09b0",

        color:
            "#60A5FA",
    },

    {
        key:
            "Dhuhr" as PrayerName,

        label:
            "\u09af\u09cb\u09b9\u09b0",

        color:
            "#FACC15",
    },

    {
        key:
            "Asr" as PrayerName,

        label:
            "\u0986\u09b8\u09b0",

        color:
            "#FB923C",
    },

    {
        key:
            "Maghrib" as PrayerName,

        label:
            "\u09ae\u09be\u0997\u09b0\u09bf\u09ac",

        color:
            "#F97316",
    },

    {
        key:
            "Isha" as PrayerName,

        label:
            "\u098f\u09b6\u09be",

        color:
            "#A78BFA",
    },
];


function iconFor(
    prayer:
        PrayerName
) {

    if (prayer === "Fajr") {
        return <NightsStayRounded />;
    }

    if (prayer === "Dhuhr") {
        return <LightModeRounded />;
    }

    if (prayer === "Asr") {
        return <WbSunnyRounded />;
    }

    if (prayer === "Maghrib") {
        return <WbTwilightRounded />;
    }

    return <DarkModeRounded />;
}


function asDate(
    date:
        string,

    time:
        string
) {

    const d =
        date
            .split("-")
            .map(Number);

    const t =
        time
            .split(":")
            .map(Number);


    return new Date(
        d[0],
        d[1] - 1,
        d[2],
        t[0],
        t[1],
        0,
        0
    );
}


function showTime(
    date:
        string,

    time:
        string
) {

    return asDate(
        date,
        time
    ).toLocaleTimeString(
        "en-US",
        {
            hour:
                "numeric",

            minute:
                "2-digit",

            hour12:
                true,
        }
    );
}


function countdown(
    value:
        number
) {

    const total =
        Math.max(
            0,
            Math.floor(
                value /
                1000
            )
        );

    const h =
        Math.floor(
            total /
            3600
        );

    const m =
        Math.floor(
            (
                total %
                3600
            )
            /
            60
        );

    const s =
        total %
        60;


    return (
        String(h).padStart(2, "0")
        +
        ":"
        +
        String(m).padStart(2, "0")
        +
        ":"
        +
        String(s).padStart(2, "0")
    );
}


export default function PrayerDutyStrip() {

    const [
        data,
        setData,
    ] =
        useState<PrayerResponse | null>(
            null
        );


    const [
        now,
        setNow,
    ] =
        useState(
            new Date()
        );


    const [
        error,
        setError,
    ] =
        useState(
            ""
        );


    useEffect(
        () => {

            const timer =
                window.setInterval(
                    () => {

                        setNow(
                            new Date()
                        );
                    },
                    1000
                );


            return () => {

                window.clearInterval(
                    timer
                );
            };
        },
        []
    );


    useEffect(
        () => {

            let mounted =
                true;


            const load =
                async () => {

                    try {

                        const api =
                            (window as any)
                                .api
                                ?.prayerDuty;


                        if (!api?.today) {

                            throw new Error(
                                "Prayer API unavailable."
                            );
                        }


                        const result =
                            await api.today();


                        if (mounted) {

                            setData(
                                result
                            );

                            setError(
                                ""
                            );
                        }
                    }
                    catch (
                        loadError:
                            any
                    ) {

                        console.error(
                            "PRAYER TIME LOAD ERROR",
                            loadError
                        );


                        if (mounted) {

                            setError(
                                loadError?.message
                                ||
                                "Prayer times unavailable."
                            );
                        }
                    }
                };


            void load();


            const refresh =
                window.setInterval(
                    () => {

                        void load();
                    },
                    600000
                );


            return () => {

                mounted =
                    false;

                window.clearInterval(
                    refresh
                );
            };
        },
        []
    );


    const nextPrayer =
        useMemo(
            () => {

                if (!data) {
                    return null;
                }


                for (
                    const prayer
                    of
                    prayerItems
                ) {

                    const target =
                        asDate(
                            data.date,
                            data.timings[
                                prayer.key
                            ]
                        );


                    if (
                        target.getTime()
                        >
                        now.getTime()
                    ) {

                        return {
                            ...prayer,
                            target,
                        };
                    }
                }


                const target =
                    asDate(
                        data.date,
                        data.timings.Fajr
                    );


                target.setDate(
                    target.getDate()
                    +
                    1
                );


                return {
                    ...prayerItems[0],

                    label:
                        "\u0986\u0997\u09be\u09ae\u09c0 \u09ab\u099c\u09b0",

                    target,
                };
            },
            [
                data,
                now,
            ]
        );


    if (!data) {

        return (
            <Paper
                elevation={0}
                sx={{
                    minHeight:
                        58,

                    px:
                        2,

                    display:
                        "flex",

                    alignItems:
                        "center",

                    border:
                        "1px solid rgba(255,255,255,.08)",

                    borderRadius:
                        "14px",

                    background:
                        "#111821",
                }}
            >

                <Typography
                    sx={{
                        fontSize:
                            12,

                        color:
                            error
                                ? "#EF9A9A"
                                : "#9DA8B6",
                    }}
                >
                    {
                        error
                            ? "\u09a8\u09be\u09ae\u09be\u099c\u09c7\u09b0 \u09b8\u09ae\u09df \u09aa\u09be\u0993\u09df\u09be \u09af\u09be\u09df\u09a8\u09bf"
                            : "\u09a8\u09be\u09ae\u09be\u099c\u09c7\u09b0 \u09b8\u09ae\u09df \u09b2\u09cb\u09a1 \u09b9\u099a\u09cd\u099b\u09c7..."
                    }
                </Typography>

            </Paper>
        );
    }


    return (
        <Paper
            elevation={0}
            sx={{
                width:
                    "100%",

                minHeight:
                    72,

                px:
                    1,

                py:
                    0.85,

                display:
                    "flex",

                alignItems:
                    "center",

                gap:
                    0.8,

                border:
                    "1px solid rgba(255,255,255,.08)",

                borderRadius:
                    "15px",

                background:
                    "linear-gradient(135deg,#10161E,#141D28)",
            }}
        >

            <Box
                sx={{
                    flex:
                        1,

                    minWidth:
                        0,

                    display:
                        "grid",

                    gridTemplateColumns:
                        "repeat(5,minmax(84px,1fr))",

                    gap:
                        0.6,
                }}
            >

                {
                    prayerItems.map(
                        (
                            prayer
                        ) => {

                            const active =
                                nextPrayer?.key
                                ===
                                prayer.key;


                            return (
                                <Box
                                    key={
                                        prayer.key
                                    }
                                    sx={{
                                        display:
                                            "flex",

                                        alignItems:
                                            "center",

                                        gap:
                                            0.65,

                                        px:
                                            0.8,

                                        py:
                                            0.6,

                                        borderRadius:
                                            "10px",

                                        border:
                                            active
                                                ? `1px solid ${prayer.color}88`
                                                : "1px solid rgba(255,255,255,.04)",

                                        background:
                                            active
                                                ? `${prayer.color}12`
                                                : "rgba(255,255,255,.02)",
                                    }}
                                >

                                    <Box
                                        sx={{
                                            width:
                                                34,

                                            height:
                                                34,

                                            display:
                                                "grid",

                                            placeItems:
                                                "center",

                                            flex:
                                                "0 0 34px",

                                            borderRadius:
                                                "9px",

                                            color:
                                                prayer.color,

                                            background:
                                                `${prayer.color}18`,

                                            "& svg":
                                                {
                                                    fontSize:
                                                        21,
                                                },
                                        }}
                                    >
                                        {
                                            iconFor(
                                                prayer.key
                                            )
                                        }
                                    </Box>


                                    <Box>

                                        <Typography
                                            sx={{
                                                fontSize:
                                                    14,

                                                fontWeight:
                                                    900,

                                                color:
                                                    "#F7F8FA",
                                            }}
                                        >
                                            {
                                                prayer.label
                                            }
                                        </Typography>


                                        <Typography
                                            sx={{
                                                mt:
                                                    0.2,

                                                fontSize:
                                                    12.5,

                                                fontWeight:
                                                    900,

                                                whiteSpace:
                                                    "nowrap",

                                                color:
                                                    prayer.color,
                                            }}
                                        >
                                            {
                                                showTime(
                                                    data.date,
                                                    data.timings[
                                                        prayer.key
                                                    ]
                                                )
                                            }
                                        </Typography>

                                    </Box>

                                </Box>
                            );
                        }
                    )
                }

            </Box>


            {
                nextPrayer
                &&
                (
                    <Box
                        sx={{
                            minWidth:
                                180,

                            pl:
                                1.2,

                            borderLeft:
                                "1px solid rgba(255,255,255,.08)",
                        }}
                    >

                        <Typography
                            sx={{
                                fontSize:
                                    11,

                                fontWeight:
                                    800,

                                color:
                                    "#82909F",
                            }}
                        >
                            {
                                "\u09aa\u09b0\u09ac\u09b0\u09cd\u09a4\u09c0 \u09a8\u09be\u09ae\u09be\u099c"
                            }
                        </Typography>


                        <Box
                            sx={{
                                display:
                                    "flex",

                                alignItems:
                                    "baseline",

                                gap:
                                    0.7,
                            }}
                        >

                            <Typography
                                sx={{
                                    fontSize:
                                        13,

                                    fontWeight:
                                        900,

                                    color:
                                        nextPrayer.color,
                                }}
                            >
                                {
                                    nextPrayer.label
                                }
                            </Typography>


                            <Typography
                                sx={{
                                    fontSize:
                                        20,

                                    fontWeight:
                                        900,

                                    color:
                                        "#FFFFFF",

                                    fontVariantNumeric:
                                        "tabular-nums",
                                }}
                            >
                                {
                                    countdown(
                                        nextPrayer.target.getTime()
                                        -
                                        now.getTime()
                                    )
                                }
                            </Typography>

                        </Box>


                        <Typography
                            sx={{
                                fontSize:
                                    10.5,

                                color:
                                    "#8A96A3",
                            }}
                        >
                            {data.city}, {data.country}
                        </Typography>

                    </Box>
                )
            }

        </Paper>
    );
}