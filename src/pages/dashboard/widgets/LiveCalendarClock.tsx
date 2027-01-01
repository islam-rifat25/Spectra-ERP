import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Box,
    Typography,
} from "@mui/material";

import {
    CalendarMonthOutlined,
    DarkModeOutlined,
    TranslateRounded,
} from "@mui/icons-material";

import "../../../styles/dashboard-live-clock.css";


const ENGLISH_MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
];


const BANGLA_MONTHS = [
    "Boishakh",
    "Joishtho",
    "Asharh",
    "Srabon",
    "Bhadro",
    "Ashwin",
    "Kartik",
    "Agrahayan",
    "Poush",
    "Magh",
    "Falgun",
    "Choitro",
];


const HIJRI_MONTHS = [
    "Muharram",
    "Safar",
    "Rabi I",
    "Rabi II",
    "Jumada I",
    "Jumada II",
    "Rajab",
    "Shaban",
    "Ramadan",
    "Shawwal",
    "Dhul-Qadah",
    "Dhul-Hijjah",
];


function pad(
    value: number
): string {

    return String(value)
        .padStart(2, "0");
}


function formatEnglishDate(
    date: Date
): string {

    return [
        pad(date.getDate()),
        ENGLISH_MONTHS[
            date.getMonth()
        ],
        date.getFullYear(),
    ].join("-");
}


function formatBanglaDate(
    date: Date
): string {

    const currentYear =
        date.getFullYear();


    const currentDay =
        new Date(
            currentYear,
            date.getMonth(),
            date.getDate(),
            12
        );


    const thisBanglaNewYear =
        new Date(
            currentYear,
            3,
            14,
            12
        );


    const startYear =
        currentDay >=
        thisBanglaNewYear
            ? currentYear
            : currentYear - 1;


    const banglaYear =
        startYear - 593;


    const monthStarts = [

        new Date(
            startYear,
            3,
            14,
            12
        ),

        new Date(
            startYear,
            4,
            15,
            12
        ),

        new Date(
            startYear,
            5,
            15,
            12
        ),

        new Date(
            startYear,
            6,
            16,
            12
        ),

        new Date(
            startYear,
            7,
            16,
            12
        ),

        new Date(
            startYear,
            8,
            16,
            12
        ),

        new Date(
            startYear,
            9,
            17,
            12
        ),

        new Date(
            startYear,
            10,
            16,
            12
        ),

        new Date(
            startYear,
            11,
            16,
            12
        ),

        new Date(
            startYear + 1,
            0,
            15,
            12
        ),

        new Date(
            startYear + 1,
            1,
            14,
            12
        ),

        new Date(
            startYear + 1,
            2,
            15,
            12
        ),
    ];


    let monthIndex =
        0;


    for (
        let index = 0;
        index < monthStarts.length;
        index += 1
    ) {

        if (
            currentDay >=
            monthStarts[index]
        ) {

            monthIndex =
                index;

        } else {

            break;
        }
    }


    const start =
        monthStarts[
            monthIndex
        ];


    const todayUTC =
        Date.UTC(
            currentDay.getFullYear(),
            currentDay.getMonth(),
            currentDay.getDate()
        );


    const startUTC =
        Date.UTC(
            start.getFullYear(),
            start.getMonth(),
            start.getDate()
        );


    const day =
        Math.floor(
            (
                todayUTC -
                startUTC
            )
            /
            86400000
        )
        + 1;


    return [
        pad(day),
        BANGLA_MONTHS[
            monthIndex
        ],
        banglaYear,
    ].join("-");
}


function formatArabicDate(
    date: Date
): string {

    try {

        const parts =
            new Intl.DateTimeFormat(
                "en-US-u-ca-islamic-umalqura",
                {
                    day:
                        "2-digit",

                    month:
                        "numeric",

                    year:
                        "numeric",
                }
            )
            .formatToParts(
                date
            );


        const day =
            parts.find(
                (part) =>
                    part.type ===
                    "day"
            )?.value ||
            "--";


        const monthNumber =
            Number(
                parts.find(
                    (part) =>
                        part.type ===
                        "month"
                )?.value ||
                0
            );


        const year =
            parts.find(
                (part) =>
                    part.type ===
                    "year"
            )?.value ||
            "--";


        const month =
            HIJRI_MONTHS[
                monthNumber - 1
            ] ||
            "--";


        return [
            day,
            month,
            year,
        ].join("-");


    } catch {

        return "--";
    }
}


export default function LiveCalendarClock() {

    const [
        now,
        setNow,
    ] =
        useState(
            () =>
                new Date()
        );


    useEffect(() => {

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

    }, []);


    const hands =
        useMemo(
            () => {

                const hour =
                    now.getHours() %
                    12;

                const minute =
                    now.getMinutes();

                const second =
                    now.getSeconds();


                return {

                    hour:
                        hour * 30
                        +
                        minute * 0.5
                        +
                        second / 120,

                    minute:
                        minute * 6
                        +
                        second * 0.1,

                    second:
                        second * 6,
                };

            },
            [now]
        );


    const formattedTime =
        now.toLocaleTimeString(
            "en-US",
            {
                hour:
                    "2-digit",

                minute:
                    "2-digit",

                second:
                    "2-digit",

                hour12:
                    true,
            }
        );


    const [
        time,
        period,
    ] =
        formattedTime.split(" ");


    const numbers =
        Array.from(
            {
                length: 12,
            },
            (
                _,
                index
            ) =>
                index + 1
        );


    return (

        <Box className="spectra-live-clock-card">

            <Box className="spectra-analog-side">

                <Box className="spectra-analog-clock">

                    <Box className="spectra-clock-inner-ring" />


                    {
                        numbers.map(
                            (
                                number
                            ) => {

                                const angle =
                                    number * 30;


                                return (

                                    <Box
                                        component="span"
                                        key={
                                            number
                                        }
                                        className="spectra-clock-number"
                                        style={{
                                            transform:
                                                `rotate(${angle}deg) translateY(-43px) rotate(${-angle}deg)`,
                                        }}
                                    >
                                        {number}
                                    </Box>

                                );
                            }
                        )
                    }


                    <Box
                        className="spectra-clock-hand spectra-hour-hand"
                        style={{
                            transform:
                                `translateX(-50%) rotate(${hands.hour}deg)`,
                        }}
                    />


                    <Box
                        className="spectra-clock-hand spectra-minute-hand"
                        style={{
                            transform:
                                `translateX(-50%) rotate(${hands.minute}deg)`,
                        }}
                    />


                    <Box
                        className="spectra-clock-hand spectra-second-hand"
                        style={{
                            transform:
                                `translateX(-50%) rotate(${hands.second}deg)`,
                        }}
                    />


                    <Box className="spectra-clock-center" />

                </Box>

            </Box>


            <Box className="spectra-live-clock-divider" />


            <Box className="spectra-digital-side">

                <Box className="spectra-live-time-label">

                    <Typography>
                        Live Time
                    </Typography>

                    <Box className="spectra-live-dot" />

                </Box>


                <Box className="spectra-live-time">

                    <Typography className="spectra-live-time-value">
                        {time}
                    </Typography>

                    <Typography className="spectra-live-time-period">
                        {period}
                    </Typography>

                </Box>


                <Box className="spectra-clock-date-list">

                    <Box className="spectra-clock-date-row">

                        <CalendarMonthOutlined />

                        <Typography className="spectra-clock-date-label">
                            English Date
                        </Typography>

                        <Typography className="spectra-clock-date-value">
                            {formatEnglishDate(now)}
                        </Typography>

                    </Box>


                    <Box className="spectra-clock-date-row">

                        <TranslateRounded />

                        <Typography className="spectra-clock-date-label">
                            Bangla Date
                        </Typography>

                        <Typography className="spectra-clock-date-value">
                            {formatBanglaDate(now)}
                        </Typography>

                    </Box>


                    <Box className="spectra-clock-date-row">

                        <DarkModeOutlined />

                        <Typography className="spectra-clock-date-label">
                            Arabic Date
                        </Typography>

                        <Typography className="spectra-clock-date-value">
                            {formatArabicDate(now)}
                        </Typography>

                    </Box>

                </Box>

            </Box>

        </Box>
    );
}