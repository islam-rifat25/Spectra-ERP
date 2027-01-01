import "../../../styles/dashboard-clock-final.css";
import "../../../styles/dashboard-calendar-premium.css";
import "../../../styles/dashboard-live-clock-premium.css";
import "../../../styles/dashboard-prayer-premium.css";
import {
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import {
    Box,
    Typography,
} from "@mui/material";

import {
    CalendarMonthRounded,
    DarkModeRounded,
    LightModeRounded,
    NightsStayRounded,
    TranslateRounded,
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
    date: string;
    city: string;
    country: string;
    timings: Record<PrayerName, string>;
};


type CalendarCell =
    | {
        day: number;
        today: boolean;
        date: Date;
    }
    | null;


const WEEKDAYS = [
    "Su",
    "Mo",
    "Tu",
    "We",
    "Th",
    "Fr",
    "Sa",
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
    "Rabi al-Awwal",
    "Rabi al-Thani",
    "Jumada al-Awwal",
    "Jumada al-Thani",
    "Rajab",
    "Sha'ban",
    "Ramadan",
    "Shawwal",
    "Dhu al-Qi'dah",
    "Dhu al-Hijjah",
];


const PRAYERS: Array<{
    key: PrayerName;
    label: string;
    icon: ReactNode;
}> = [
    {
        key: "Fajr",
        label: "Fajr",
        icon: <NightsStayRounded />,
    },
    {
        key: "Dhuhr",
        label: "Dhuhr",
        icon: <LightModeRounded />,
    },
    {
        key: "Asr",
        label: "Asr",
        icon: <WbSunnyRounded />,
    },
    {
        key: "Maghrib",
        label: "Maghrib",
        icon: <WbTwilightRounded />,
    },
    {
        key: "Isha",
        label: "Isha",
        icon: <DarkModeRounded />,
    },
];


const cardStyle = {

    position: "relative",

    minWidth: 0,

    minHeight: 270,

    p: 1.4,

    boxSizing: "border-box",

    overflow: "hidden",

    border:
        "1px solid rgba(148,163,184,.14)",

    borderRadius:
        "15px",

    background:
        "linear-gradient(145deg,rgba(15,25,37,.99),rgba(7,14,23,.995))",

    boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.025),0 12px 28px rgba(0,0,0,.20)",

};


function sameDate(
    a: Date,
    b: Date
) {

    return (
        a.getFullYear() === b.getFullYear()
        &&
        a.getMonth() === b.getMonth()
        &&
        a.getDate() === b.getDate()
    );
}


function cleanPrayerTime(
    value: string
) {

    return (
        value.match(
            /\d{1,2}:\d{2}/
        )?.[0]
        ||
        "00:00"
    );
}


function toPrayerDate(
    date: string,
    time: string
) {

    const d =
        date
            .split("-")
            .map(Number);

    const t =
        cleanPrayerTime(
            time
        )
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


function formatPrayerTime(
    date: string,
    time: string
) {

    return toPrayerDate(
        date,
        time
    ).toLocaleTimeString(
        "en-US",
        {
            hour:
                "2-digit",

            minute:
                "2-digit",

            hour12:
                true,
        }
    );
}


function countdown(
    milliseconds: number
) {

    const total =
        Math.max(
            0,
            Math.floor(
                milliseconds / 1000
            )
        );


    const hours =
        Math.floor(
            total / 3600
        );


    const minutes =
        Math.floor(
            (total % 3600) / 60
        );


    const seconds =
        total % 60;


    return (
        String(hours)
            .padStart(2, "0")
        +
        ":"
        +
        String(minutes)
            .padStart(2, "0")
        +
        ":"
        +
        String(seconds)
            .padStart(2, "0")
    );
}


/* ============================================================
   ENGLISH CALENDAR
============================================================ */

/* SPECTRA_BD_HOLIDAY_HELPERS_START */

/*
 * Bangladesh public/special holiday markers.
 *
 * 2026 dates reflect the government holiday calendar and
 * subsequent executive holiday notices available in 2026.
 *
 * Fixed annual national dates also work in future years.
 */

const BANGLADESH_PUBLIC_HOLIDAYS_2026:
    Record<string, string> = {

    "2026-02-03":
        "Shab-e-Barat",

    "2026-02-21":
        "International Mother Language Day",

    "2026-03-16":
        "Shab-e-Qadr",

    "2026-03-18":
        "Eid-ul-Fitr Holiday",

    "2026-03-19":
        "Eid-ul-Fitr Holiday",

    "2026-03-20":
        "Jumatul Bida / Eid-ul-Fitr Holiday",

    "2026-03-21":
        "Eid-ul-Fitr",

    "2026-03-22":
        "Eid-ul-Fitr Holiday",

    "2026-03-23":
        "Eid-ul-Fitr Holiday",

    "2026-03-26":
        "Independence and National Day",

    "2026-04-13":
        "Chaitra Sankranti (Hill Districts)",

    "2026-04-14":
        "Bangla New Year",

    "2026-05-01":
        "May Day / Buddha Purnima",

    "2026-05-25":
        "Eid-ul-Adha Holiday",

    "2026-05-26":
        "Eid-ul-Adha Holiday",

    "2026-05-27":
        "Eid-ul-Adha",

    "2026-05-28":
        "Eid-ul-Adha Holiday",

    "2026-05-29":
        "Eid-ul-Adha Holiday",

    "2026-05-30":
        "Eid-ul-Adha Holiday",

    "2026-06-26":
        "Ashura",

    "2026-08-05":
        "July Mass Uprising Day",

    "2026-08-26":
        "Eid-e-Miladunnabi",

    "2026-09-04":
        "Janmashtami",

    "2026-10-20":
        "Durga Puja - Navami",

    "2026-10-21":
        "Durga Puja - Bijoya Dashami",

    "2026-12-16":
        "Victory Day",

    "2026-12-25":
        "Christmas Day",
};


const BANGLADESH_FIXED_ANNUAL_DAYS:
    Record<string, string> = {

    "02-21":
        "International Mother Language Day",

    "03-26":
        "Independence and National Day",

    "04-14":
        "Bangla New Year",

    "05-01":
        "May Day",

    "08-05":
        "July Mass Uprising Day",

    "12-16":
        "Victory Day",

    "12-25":
        "Christmas Day",
};


function calendarDateKey(
    date: Date
) {
    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );

    return (
        `${year}-${month}-${day}`
    );
}


function calendarMonthDayKey(
    date: Date
) {
    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );

    return (
        `${month}-${day}`
    );
}


function getBangladeshHolidayName(
    date: Date
) {
    const exact =
        BANGLADESH_PUBLIC_HOLIDAYS_2026[
            calendarDateKey(
                date
            )
        ];

    if (exact) {
        return exact;
    }

    return (
        BANGLADESH_FIXED_ANNUAL_DAYS[
            calendarMonthDayKey(
                date
            )
        ]
        ??
        ""
    );
}

/* SPECTRA_BD_HOLIDAY_HELPERS_END */

function buildEnglishCalendar(
    now: Date
) {
    const year =
        now.getFullYear();

    const month =
        now.getMonth();

    const firstDay =
        new Date(
            year,
            month,
            1,
            12
        ).getDay();

    const days =
        new Date(
            year,
            month + 1,
            0,
            12
        ).getDate();

    const cells:
        CalendarCell[] =
        Array.from(
            {
                length:
                    firstDay,
            },
            () => null
        );

    for (
        let day = 1;
        day <= days;
        day += 1
    ) {
        const date =
            new Date(
                year,
                month,
                day,
                12
            );

        cells.push({
            day,

            today:
                sameDate(
                    date,
                    now
                ),

            date,
        });
    }

    while (
        cells.length < 42
    ) {
        cells.push(
            null
        );
    }

    return {
        title:
            now.toLocaleDateString(
                "en-US",
                {
                    month:
                        "long",

                    year:
                        "numeric",
                }
            ),

        cells:
            cells.slice(
                0,
                42
            ),
    };
}


/* ============================================================
   BANGLA CALENDAR
============================================================ */

function getBanglaParts(
    date: Date
) {

    const currentYear =
        date.getFullYear();


    const currentDay =
        new Date(
            currentYear,
            date.getMonth(),
            date.getDate(),
            12
        );


    const banglaNewYear =
        new Date(
            currentYear,
            3,
            14,
            12
        );


    const startYear =
        currentDay >=
        banglaNewYear
            ? currentYear
            : currentYear - 1;


    const year =
        startYear - 593;


    const starts = [

        new Date(startYear, 3, 14, 12),
        new Date(startYear, 4, 15, 12),
        new Date(startYear, 5, 15, 12),
        new Date(startYear, 6, 16, 12),
        new Date(startYear, 7, 16, 12),
        new Date(startYear, 8, 16, 12),
        new Date(startYear, 9, 17, 12),
        new Date(startYear, 10, 16, 12),
        new Date(startYear, 11, 16, 12),
        new Date(startYear + 1, 0, 15, 12),
        new Date(startYear + 1, 1, 14, 12),
        new Date(startYear + 1, 2, 15, 12),
    ];


    let monthIndex =
        0;


    for (
        let index = 0;
        index < starts.length;
        index += 1
    ) {

        if (
            currentDay >=
            starts[index]
        ) {

            monthIndex =
                index;
        }
        else {

            break;
        }
    }


    const start =
        starts[
            monthIndex
        ];


    const day =
        Math.floor(
            (
                Date.UTC(
                    currentDay.getFullYear(),
                    currentDay.getMonth(),
                    currentDay.getDate()
                )
                -
                Date.UTC(
                    start.getFullYear(),
                    start.getMonth(),
                    start.getDate()
                )
            )
            /
            86400000
        )
        +
        1;


    return {

        day,

        year,

        monthIndex,

        monthName:
            BANGLA_MONTHS[
                monthIndex
            ],
    };
}


function buildBanglaCalendar(
    now: Date
) {
    const current =
        getBanglaParts(
            now
        );

    const dates:
        Array<{
            date: Date;
            day: number;
        }> =
        [];

    for (
        let offset = -45;
        offset <= 45;
        offset += 1
    ) {
        const candidate =
            new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate()
                    +
                    offset,
                12
            );

        const parts =
            getBanglaParts(
                candidate
            );

        if (
            parts.monthIndex ===
                current.monthIndex
            &&
            parts.year ===
                current.year
        ) {
            dates.push({
                date:
                    candidate,

                day:
                    parts.day,
            });
        }
    }

    dates.sort(
        (
            a,
            b
        ) =>
            a.date.getTime()
            -
            b.date.getTime()
    );

    const cells:
        CalendarCell[] =
        [];

    if (
        dates.length > 0
    ) {
        for (
            let index = 0;
            index <
                dates[0]
                    .date
                    .getDay();
            index += 1
        ) {
            cells.push(
                null
            );
        }

        for (
            const item
            of dates
        ) {
            cells.push({
                day:
                    item.day,

                today:
                    sameDate(
                        item.date,
                        now
                    ),

                date:
                    item.date,
            });
        }
    }

    while (
        cells.length < 42
    ) {
        cells.push(
            null
        );
    }

    return {
        title:
            `${current.monthName} ${current.year}`,

        cells:
            cells.slice(
                0,
                42
            ),
    };
}


/* ============================================================
   ARABIC / HIJRI CALENDAR
============================================================ */

function getHijriParts(
    date: Date
) {

    try {

        const parts =
            new Intl.DateTimeFormat(
                "en-US-u-ca-islamic-umalqura-nu-latn",
                {
                    day:
                        "numeric",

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
            Number(
                parts.find(
                    (part) =>
                        part.type ===
                        "day"
                )?.value
            );


        const month =
            Number(
                parts.find(
                    (part) =>
                        part.type ===
                        "month"
                )?.value
            );


        const year =
            Number(
                parts.find(
                    (part) =>
                        part.type ===
                        "year"
                )?.value
            );


        if (
            !day
            ||
            !month
            ||
            !year
        ) {

            return null;
        }


        return {

            day,

            month,

            year,

            monthName:
                HIJRI_MONTHS[
                    month - 1
                ]
                ||
                "Hijri",
        };

    }
    catch {

        return null;
    }
}


function buildHijriCalendar(
    now: Date
) {
    const current =
        getHijriParts(
            now
        );

    if (
        !current
    ) {
        return {
            title:
                "Unavailable",

            cells:
                Array.from(
                    {
                        length:
                            42,
                    },
                    () => null
                ) as CalendarCell[],
        };
    }

    const dates:
        Array<{
            date: Date;
            day: number;
        }> =
        [];

    for (
        let offset = -45;
        offset <= 45;
        offset += 1
    ) {
        const candidate =
            new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate()
                    +
                    offset,
                12
            );

        const parts =
            getHijriParts(
                candidate
            );

        if (
            parts
            &&
            parts.month ===
                current.month
            &&
            parts.year ===
                current.year
        ) {
            dates.push({
                date:
                    candidate,

                day:
                    parts.day,
            });
        }
    }

    dates.sort(
        (
            a,
            b
        ) =>
            a.date.getTime()
            -
            b.date.getTime()
    );

    const cells:
        CalendarCell[] =
        [];

    if (
        dates.length > 0
    ) {
        for (
            let index = 0;
            index <
                dates[0]
                    .date
                    .getDay();
            index += 1
        ) {
            cells.push(
                null
            );
        }

        for (
            const item
            of dates
        ) {
            cells.push({
                day:
                    item.day,

                today:
                    sameDate(
                        item.date,
                        now
                    ),

                date:
                    item.date,
            });
        }
    }

    while (
        cells.length < 42
    ) {
        cells.push(
            null
        );
    }

    return {
        title:
            `${current.monthName} ${current.year}`,

        cells:
            cells.slice(
                0,
                42
            ),
    };
}


/* ============================================================
   CALENDAR CARD
============================================================ */


/* ============================================================
   SPECTRA_CALENDAR_CATEGORY_V2_START

   English Calendar:
   - Major Bangladesh national/public observances
   - Islamic observances
   - Bangla cultural observances
   - Hindu/religious festivals
   - Social observances

   Bangla Calendar:
   - Bangla cultural events
   - Hindu festivals

   Arabic Calendar:
   - Islamic observances only
============================================================ */


type SpectraCalendarKind =
    | "english"
    | "bangla"
    | "arabic";


function spectraDateKey(
    date: Date
) {

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );

    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );

    return `${year}-${month}-${day}`;
}


/*
   Major Bangladesh / cultural / religious dates for 2026.
   Moon-dependent official dates may be adjusted by authority.
*/

const SPECTRA_ENGLISH_EVENTS_2026:
    Record<string, string> =
{

    "2026-01-17":
        "Shab-e-Meraj",

    "2026-01-23":
        "Saraswati Puja",

    "2026-02-04":
        "Shab-e-Barat",

    "2026-02-14":
        "Valentine's Day",

    "2026-02-21":
        "Shaheed Day & International Mother Language Day",

    "2026-03-03":
        "Holi",

    "2026-03-17":
        "Shab-e-Qadr",

    "2026-03-19":
        "Eid-ul-Fitr Holiday",

    "2026-03-20":
        "Eid-ul-Fitr",

    "2026-03-21":
        "Eid-ul-Fitr Holiday",

    "2026-03-22":
        "Eid-ul-Fitr Holiday",

    "2026-03-23":
        "Eid-ul-Fitr Holiday",

    "2026-03-26":
        "Independence & National Day",

    "2026-04-13":
        "Chaitra Sankranti",

    "2026-04-14":
        "Pohela Boishakh - Bengali New Year",

    "2026-05-01":
        "May Day & Buddha Purnima",

    "2026-05-26":
        "Eid-ul-Azha Holiday",

    "2026-05-27":
        "Eid-ul-Azha Holiday",

    "2026-05-28":
        "Eid-ul-Azha",

    "2026-05-29":
        "Eid-ul-Azha Holiday",

    "2026-05-30":
        "Eid-ul-Azha Holiday",

    "2026-05-31":
        "Eid-ul-Azha Holiday",

    "2026-06-26":
        "Ashura",

    "2026-07-01":
        "Bank Holiday",

    "2026-08-05":
        "July Mass Uprising Day",

    "2026-08-12":
        "Akheri Chahar Somba",

    "2026-08-26":
        "Eid-e-Milad-un-Nabi",

    "2026-09-04":
        "Janmashtami",

    "2026-09-26":
        "Madhu Purnima",

    "2026-10-10":
        "Mahalaya",

    "2026-10-18":
        "Durga Puja",

    "2026-10-19":
        "Durga Puja - Ashtami",

    "2026-10-20":
        "Durga Puja - Mahanabami",

    "2026-10-21":
        "Durga Puja - Bijoya Dashami",

    "2026-12-16":
        "Victory Day",

    "2026-12-25":
        "Christmas Day",

    "2026-12-31":
        "Bank Holiday",
};


const SPECTRA_HINDU_EVENTS_2026:
    Record<string, string> =
{

    "2026-01-23":
        "Saraswati Puja",

    "2026-02-15":
        "Maha Shivaratri",

    "2026-03-03":
        "Holi",

    "2026-05-01":
        "Buddha Purnima",

    "2026-09-04":
        "Janmashtami",

    "2026-09-26":
        "Madhu Purnima",

    "2026-10-10":
        "Mahalaya",

    "2026-10-18":
        "Durga Puja",

    "2026-10-19":
        "Durga Puja - Ashtami",

    "2026-10-20":
        "Durga Puja - Mahanabami",

    "2026-10-21":
        "Durga Puja - Bijoya Dashami",
};


function spectraBanglaObservance(
    date: Date
): string {

    const parts:
        any =
        getBanglaParts(
            date
        );


    if (
        parts?.monthIndex === 0
        &&
        parts?.day === 1
    ) {

        return "Pohela Boishakh";
    }


    if (
        parts?.monthIndex === 10
        &&
        parts?.day === 1
    ) {

        return "Pohela Falgun";
    }


    if (
        parts?.monthIndex === 7
        &&
        parts?.day === 1
    ) {

        return "Nabanna Utsab";
    }


    if (
        parts?.monthIndex === 11
        &&
        parts?.day === 30
    ) {

        return "Chaitra Sankranti";
    }


    return "";
}


function spectraHijriMonth(
    parts: any
): number {

    return Number(
        parts?.month
        ??
        parts?.monthNumber
        ??
        0
    );
}


function spectraIslamicObservance(
    date: Date
): string {

    const parts:
        any =
        getHijriParts(
            date
        );


    if (!parts) {
        return "";
    }


    const month =
        spectraHijriMonth(
            parts
        );

    const day =
        Number(
            parts.day
            ??
            0
        );


    /* Ashura */

    if (
        month === 1
        &&
        day === 10
    ) {

        return "Ashura";
    }


    /* Akheri Chahar Somba = last Wednesday of Safar */

    if (
        month === 2
        &&
        date.getDay() === 3
    ) {

        const nextWeek =
            new Date(
                date
            );

        nextWeek.setDate(
            nextWeek.getDate() + 7
        );

        const nextParts:
            any =
            getHijriParts(
                nextWeek
            );

        const nextMonth =
            spectraHijriMonth(
                nextParts
            );

        if (
            nextMonth !== 2
        ) {

            return "Akheri Chahar Somba";
        }
    }


    /* Eid-e-Milad-un-Nabi */

    if (
        month === 3
        &&
        day === 12
    ) {

        return "Eid-e-Milad-un-Nabi";
    }


    /* Shab-e-Meraj */

    if (
        month === 7
        &&
        day === 27
    ) {

        return "Shab-e-Meraj";
    }


    /* Shab-e-Barat */

    if (
        month === 8
        &&
        day === 15
    ) {

        return "Shab-e-Barat";
    }


    /* Ramadan begins */

    if (
        month === 9
        &&
        day === 1
    ) {

        return "First Ramadan";
    }


    /* Shab-e-Qadr */

    if (
        month === 9
        &&
        day === 27
    ) {

        return "Shab-e-Qadr";
    }


    /* Jumat-ul-Wida */

    if (
        month === 9
        &&
        date.getDay() === 5
    ) {

        const nextWeek =
            new Date(
                date
            );

        nextWeek.setDate(
            nextWeek.getDate() + 7
        );

        const nextParts:
            any =
            getHijriParts(
                nextWeek
            );

        const nextMonth =
            spectraHijriMonth(
                nextParts
            );

        if (
            nextMonth !== 9
        ) {

            return "Jumat-ul-Wida";
        }
    }


    /* Eid-ul-Fitr */

    if (
        month === 10
        &&
        day === 1
    ) {

        return "Eid-ul-Fitr";
    }


    /* Eid-ul-Azha */

    if (
        month === 12
        &&
        day === 10
    ) {

        return "Eid-ul-Azha";
    }


    return "";
}


function spectraCalendarKind(
    title: string
): SpectraCalendarKind {

    if (
        title
            .toLowerCase()
            .includes(
                "bangla"
            )
    ) {

        return "bangla";
    }


    if (
        title
            .toLowerCase()
            .includes(
                "arabic"
            )
        ||
        title
            .toLowerCase()
            .includes(
                "hijri"
            )
    ) {

        return "arabic";
    }


    return "english";
}


function spectraCalendarEvent(
    title: string,
    date: Date
): string {

    const kind =
        spectraCalendarKind(
            title
        );

    const key =
        spectraDateKey(
            date
        );


    if (
        kind ===
        "arabic"
    ) {

        return spectraIslamicObservance(
            date
        );
    }


    if (
        kind ===
        "bangla"
    ) {

        const labels =
            [
                spectraBanglaObservance(
                    date
                ),

                date.getFullYear() === 2026
                    ? SPECTRA_HINDU_EVENTS_2026[
                        key
                    ]
                    : "",
            ]
            .filter(
                Boolean
            );


        return Array.from(
            new Set(
                labels
            )
        ).join(
            " / "
        );
    }


    const englishLabels:
        string[] =
        [];


    if (
        date.getFullYear()
        ===
        2026
    ) {

        const known =
            SPECTRA_ENGLISH_EVENTS_2026[
                key
            ];

        if (known) {
            englishLabels.push(
                known
            );
        }
    }
    else {

        const islamic =
            spectraIslamicObservance(
                date
            );

        if (islamic) {
            englishLabels.push(
                islamic
            );
        }
    }


    const bangla =
        spectraBanglaObservance(
            date
        );


    if (bangla) {
        englishLabels.push(
            bangla
        );
    }


    return Array.from(
        new Set(
            englishLabels
        )
    ).join(
        " / "
    );
}


/* ============================================================
   CATEGORY CALENDAR CARD
============================================================ */

function CalendarCard(
    props: {
        title: string;
        month?: string;
        monthTitle?: string;
        cells: CalendarCell[];
        icon?: ReactNode;
    }
) {

    const title =
        props.title;

    const month =
        props.month
        ??
        props.monthTitle
        ??
        "";

    const cells =
        props.cells;

    const weekdays =
        [
            "Su",
            "Mo",
            "Tu",
            "We",
            "Th",
            "Fr",
            "Sa",
        ];


    return (

        <Box className="spectra-calendar-category-card">


            <Box className="spectra-calendar-category-header">

                <Typography className="spectra-calendar-category-title">
                    {title}
                </Typography>

            </Box>


            <Typography className="spectra-calendar-category-month">
                {month}
            </Typography>


            <Box className="spectra-calendar-category-weekdays">

                {
                    weekdays.map(
                        (
                            weekday
                        ) => (

                            <Box
                                key={
                                    weekday
                                }
                                component="span"
                                className={
                                    weekday ===
                                    "Fr"
                                        ? "friday"
                                        : ""
                                }
                            >
                                {weekday}
                            </Box>
                        )
                    )
                }

            </Box>


            <Box className="spectra-calendar-category-grid">

                {
                    cells.map(
                        (
                            cell,
                            index
                        ) => {

                            if (!cell) {

                                return (
                                    <Box
                                        key={
                                            `empty-${index}`
                                        }
                                        component="span"
                                        className="spectra-calendar-category-day empty"
                                    />
                                );
                            }


                            const calendarCell:
                                any =
                                cell;


                            const cellDate:
                                Date | undefined =
                                calendarCell.date;


                            const isToday =
                                Boolean(
                                    calendarCell.today
                                    ??
                                    calendarCell.isToday
                                );


                            if (!cellDate) {

                                return (
                                    <Box
                                        key={
                                            index
                                        }
                                        component="span"
                                        className={
                                            isToday
                                                ? "spectra-calendar-category-day today"
                                                : "spectra-calendar-category-day"
                                        }
                                    >
                                        {
                                            String(
                                                calendarCell.day
                                            )
                                        }
                                    </Box>
                                );
                            }


                            const eventLabel =
                                spectraCalendarEvent(
                                    title,
                                    cellDate
                                );


                            const isFriday =
                                cellDate.getDay()
                                ===
                                5;


                            const classNames =
                                [
                                    "spectra-calendar-category-day",

                                    isToday
                                        ? "today"
                                        : "",

                                    isFriday
                                        ? "friday"
                                        : "",

                                    eventLabel
                                        ? "event"
                                        : "",
                                ]
                                .filter(
                                    Boolean
                                )
                                .join(
                                    " "
                                );


                            const tooltipParts =
                                [
                                    eventLabel,

                                    isFriday
                                        ? "Weekly Holiday (Friday)"
                                        : "",
                                ]
                                .filter(
                                    Boolean
                                );


                            return (

                                <Box
                                    key={
                                        index
                                    }
                                    component="span"
                                    className={
                                        classNames
                                    }
                                    title={
                                        tooltipParts.length
                                            ? tooltipParts.join(
                                                " / "
                                            )
                                            : undefined
                                    }
                                >

                                    {
                                        String(
                                            calendarCell.day
                                        )
                                    }

                                </Box>
                            );
                        }
                    )
                }

            </Box>


        </Box>
    );
}


/* SPECTRA_CALENDAR_CATEGORY_V2_END */


export default function ExecutiveDateTimePanel() {

    const [
        now,
        setNow,
    ] =
        useState(
            () =>
                new Date()
        );


    const [
        prayerData,
        setPrayerData,
    ] =
        useState<PrayerResponse | null>(
            null
        );


    const [
        prayerError,
        setPrayerError,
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


            return () =>
                window.clearInterval(
                    timer
                );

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


                        if (
                            !api?.today
                        ) {

                            throw new Error(
                                "Prayer service unavailable."
                            );
                        }


                        const result =
                            await api.today();


                        if (
                            mounted
                        ) {

                            setPrayerData(
                                result
                            );

                            setPrayerError(
                                ""
                            );
                        }

                    }
                    catch (
                        error:
                            any
                    ) {

                        console.error(
                            "PRAYER TIME LOAD ERROR",
                            error
                        );


                        if (
                            mounted
                        ) {

                            setPrayerError(
                                error?.message
                                ||
                                "Prayer times unavailable."
                            );
                        }
                    }
                };


            void load();


            const timer =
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
                    timer
                );
            };

        },
        []
    );


    const nextPrayer =
        useMemo(
            () => {

                if (
                    !prayerData
                ) {

                    return null;
                }


                for (
                    const prayer
                    of PRAYERS
                ) {

                    const target =
                        toPrayerDate(
                            prayerData.date,
                            prayerData.timings[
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
                    toPrayerDate(
                        prayerData.date,
                        prayerData.timings.Fajr
                    );


                target.setDate(
                    target.getDate()
                    +
                    1
                );


                return {

                    ...PRAYERS[0],

                    target,
                };

            },
            [
                prayerData,
                now,
            ]
        );


    const hands =
        useMemo(
            () => {

                const hour =
                    now.getHours()
                    %
                    12;


                const minute =
                    now.getMinutes();


                const second =
                    now.getSeconds();


                return {

                    hour:
                        hour * 30
                        +
                        minute * .5
                        +
                        second / 120,

                    minute:
                        minute * 6
                        +
                        second * .1,

                    second:
                        second * 6,
                };

            },
            [
                now,
            ]
        );


    const clockNumbers =
        useMemo(
            () =>

                Array.from(
                    {
                        length:
                            12,
                    },
                    (
                        _,
                        index
                    ) => {

                        const number =
                            index + 1;


                        const angle =
                            (
                                number * 30
                                -
                                90
                            )
                            *
                            Math.PI
                            /
                            180;


                        return {

                            number,

                            left:
                                50
                                +
                                Math.cos(
                                    angle
                                )
                                *
                                39,

                            top:
                                50
                                +
                                Math.sin(
                                    angle
                                )
                                *
                                39,
                        };
                    }
                ),
            []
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


    const timeParts =
        formattedTime
            .split(
                " "
            );


    const dateKey =
        `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;


    const english =
        useMemo(
            () =>
                buildEnglishCalendar(
                    now
                ),
            [
                dateKey,
            ]
        );


    const bangla =
        useMemo(
            () =>
                buildBanglaCalendar(
                    now
                ),
            [
                dateKey,
            ]
        );


    const hijri =
        useMemo(
            () =>
                buildHijriCalendar(
                    now
                ),
            [
                dateKey,
            ]
        );


    return (

        <Box
            sx={{
                mt:
                    1.05,

                p:
                    1,

                display:
                    "grid",

                gridTemplateColumns:
                    {
                        xs:
                            "1fr",

                        md:
                            "minmax(300px,1.15fr) minmax(220px,.85fr)",

                        xl:
                            "minmax(310px,1.2fr) minmax(210px,.78fr) repeat(3,minmax(190px,1fr))",
                    },

                gap:
                    1,

                alignItems:
                    "stretch",

                border:
                    "1px solid rgba(255,122,26,.24)",

                borderRadius:
                    "17px",

                background:
                    "linear-gradient(145deg,rgba(10,18,28,.995),rgba(5,11,18,.998))",

                boxShadow:
                    "0 18px 44px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.025)",
            }}
        >


            {/* ================================================
                PRAYER TIMES
            ================================================ */}

            <Box className="spectra-prayer-premium"
                sx={{
                    ...cardStyle,
                }}
            >

                <Box
                    sx={{
                        display:
                            "flex",

                        alignItems:
                            "flex-start",

                        justifyContent:
                            "space-between",

                        gap:
                            1,

                        mb:
                            1,
                    }}
                >

                    <Box>

                        <Typography
                            sx={{
                                color:
                                    "#FFFFFF",

                                fontSize:
                                    15,

                                fontWeight:
                                    900,

                                lineHeight:
                                    1.15,
                            }}
                        >
                            Prayer Times
                        </Typography>


                        <Typography
                            sx={{
                                mt:
                                    .35,

                                color:
                                    "#8A9BAD",

                                fontSize:
                                    9.7,

                                fontWeight:
                                    650,
                            }}
                        >
                            {
                                prayerData
                                    ? `${prayerData.city}, ${prayerData.country}`
                                    : "Dhaka, Bangladesh"
                            }
                        </Typography>

                    </Box>


                    {nextPrayer && (

                        <Box
                            sx={{
                                minWidth:
                                    84,

                                px:
                                    .9,

                                py:
                                    .65,

                                borderRadius:
                                    "9px",

                                border:
                                    "1px solid rgba(255,122,26,.32)",

                                background:
                                    "rgba(255,122,26,.055)",

                                textAlign:
                                    "right",
                            }}
                        >

                            <Typography
                                sx={{
                                    color:
                                        "#FF9A52",

                                    fontSize:
                                        8.5,

                                    fontWeight:
                                        900,
                                }}
                            >
                                Next {nextPrayer.label}
                            </Typography>


                            <Typography
                                sx={{
                                    mt:
                                        .15,

                                    color:
                                        "#FFFFFF",

                                    fontSize:
                                        12,

                                    fontWeight:
                                        900,

                                    fontVariantNumeric:
                                        "tabular-nums",
                                }}
                            >
                                {
                                    countdown(
                                        nextPrayer
                                            .target
                                            .getTime()
                                        -
                                        now.getTime()
                                    )
                                }
                            </Typography>

                        </Box>

                    )}

                </Box>


                <Box
                    sx={{
                        display:
                            "grid",

                        gap:
                            .6,
                    }}
                >

                    {prayerData
                        ? PRAYERS.map(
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
                                            minHeight:
                                                39,

                                            px:
                                                .8,

                                            py:
                                                .55,

                                            display:
                                                "grid",

                                            gridTemplateColumns:
                                                "31px 1fr auto",

                                            alignItems:
                                                "center",

                                            gap:
                                                .8,

                                            borderRadius:
                                                "9px",

                                            border:
                                                active
                                                    ? "1px solid rgba(255,122,26,.48)"
                                                    : "1px solid rgba(148,163,184,.09)",

                                            background:
                                                active
                                                    ? "linear-gradient(90deg,rgba(255,122,26,.09),rgba(255,122,26,.02))"
                                                    : "rgba(255,255,255,.016)",
                                        }}
                                    >

                                        <Box className={active ? "spectra-prayer-icon spectra-prayer-icon-active" : "spectra-prayer-icon"}
                                            sx={{
                                                width:
                                                    31,

                                                height:
                                                    31,

                                                borderRadius:
                                                    "8px",

                                                display:
                                                    "grid",

                                                placeItems:
                                                    "center",

                                                color:
                                                    "#FF8A38",

                                                background:
                                                    "rgba(255,122,26,.08)",

                                                "& svg":
                                                    {
                                                        fontSize:
                                                            18,
                                                    },
                                            }}
                                        >
                                            {prayer.icon}
                                        </Box>


                                        <Typography className={active ? "spectra-prayer-name spectra-prayer-name-active" : "spectra-prayer-name"}
                                            sx={{
                                                color:
                                                    "#EEF3F7",

                                                fontSize:
                                                    11,

                                                fontWeight:
                                                    850,
                                            }}
                                        >
                                            {prayer.label}
                                        </Typography>


                                        <Typography className={active ? "spectra-prayer-time spectra-prayer-time-active" : "spectra-prayer-time"}
                                            sx={{
                                                color:
                                                    active
                                                        ? "#FF9A52"
                                                        : "#FFFFFF",

                                                fontSize:
                                                    11.2,

                                                fontWeight:
                                                    900,

                                                whiteSpace:
                                                    "nowrap",

                                                fontVariantNumeric:
                                                    "tabular-nums",
                                            }}
                                        >
                                            {
                                                formatPrayerTime(
                                                    prayerData.date,
                                                    prayerData.timings[
                                                        prayer.key
                                                    ]
                                                )
                                            }
                                        </Typography>

                                    </Box>
                                );
                            }
                        )
                        : (

                            <Box
                                sx={{
                                    minHeight:
                                        200,

                                    display:
                                        "grid",

                                    placeItems:
                                        "center",

                                    color:
                                        "#8A9BAD",

                                    fontSize:
                                        10.5,

                                    fontWeight:
                                        700,
                                }}
                            >
                                {
                                    prayerError
                                    ||
                                    "Loading prayer times..."
                                }
                            </Box>

                        )
                    }

                </Box>

            </Box>


            {/* ================================================
                PREMIUM LIVE CLOCK
            ================================================ */}

            <Box
                sx={{
                    ...cardStyle,

                    display:
                        "flex",

                    flexDirection:
                        "column",

                    alignItems:
                        "center",

                    justifyContent:
                        "center",
                }}
            >



                <Box className="spectra-clock-final-shell"
                    sx={{
                        width:
                            172,

                        height:
                            172,

                        p:
                            "4px",

                        boxSizing:
                            "border-box",

                        borderRadius:
                            "50%",

                        background:
                            "conic-gradient(from 215deg,rgba(255,122,26,.18),#FF7A1A 23%,rgba(255,255,255,.11) 46%,rgba(255,122,26,.08) 74%,#FF7A1A)",

                        boxShadow:
                            "0 16px 38px rgba(0,0,0,.48),0 0 20px rgba(255,122,26,.10)",
                    }}
                >

                    <Box
                        sx={{
                            position:
                                "relative",

                            width:
                                "100%",

                            height:
                                "100%",

                            borderRadius:
                                "50%",

                            background:
                                "radial-gradient(circle at 48% 40%,rgba(255,255,255,.045),transparent 35%),radial-gradient(circle,#111A24,#050A10 78%)",

                            boxShadow:
                                "inset 0 0 0 1px rgba(255,255,255,.08),inset 0 0 30px rgba(0,0,0,.72)",
                        }}
                    >

                        {clockNumbers.map(
                            (
                                item
                            ) => (

                                <Box
                                    component="span"
                                    key={
                                        item.number
                                    }
                                    sx={{
                                        position:
                                            "absolute",

                                        left:
                                            `${item.left}%`,

                                        top:
                                            `${item.top}%`,

                                        width:
                                            22,

                                        height:
                                            22,

                                        ml:
                                            "-11px",

                                        mt:
                                            "-11px",

                                        display:
                                            "grid",

                                        placeItems:
                                            "center",

                                        color:
                                            "#F4F7FA",

                                        fontSize:
                                            11,

                                        fontWeight:
                                            900,

                                        zIndex:
                                            3,
                                    }}
                                >
                                    {item.number}
                                </Box>

                            )
                        )}


                        <Box
                            sx={{
                                position:
                                    "absolute",

                                left:
                                    "50%",

                                bottom:
                                    "50%",

                                width:
                                    4,

                                height:
                                    44,

                                borderRadius:
                                    "999px",

                                transformOrigin:
                                    "50% 100%",

                                background:
                                    "#F5F7F9",

                                transform:
                                    `translateX(-50%) rotate(${hands.hour}deg)`,

                                zIndex:
                                    5,
                            }}
                        />


                        <Box
                            sx={{
                                position:
                                    "absolute",

                                left:
                                    "50%",

                                bottom:
                                    "50%",

                                width:
                                    3,

                                height:
                                    59,

                                borderRadius:
                                    "999px",

                                transformOrigin:
                                    "50% 100%",

                                background:
                                    "#FFFFFF",

                                transform:
                                    `translateX(-50%) rotate(${hands.minute}deg)`,

                                zIndex:
                                    6,
                            }}
                        />


                        <Box
                            sx={{
                                position:
                                    "absolute",

                                left:
                                    "50%",

                                bottom:
                                    "50%",

                                width:
                                    2,

                                height:
                                    65,

                                borderRadius:
                                    "999px",

                                transformOrigin:
                                    "50% 100%",

                                background:
                                    "#FF6A00",

                                boxShadow:
                                    "0 0 8px rgba(255,106,0,.68)",

                                transform:
                                    `translateX(-50%) rotate(${hands.second}deg)`,

                                zIndex:
                                    7,
                            }}
                        />


                        <Box
                            sx={{
                                position:
                                    "absolute",

                                left:
                                    "50%",

                                top:
                                    "50%",

                                width:
                                    12,

                                height:
                                    12,

                                transform:
                                    "translate(-50%,-50%)",

                                border:
                                    "3px solid #FF7A1A",

                                borderRadius:
                                    "50%",

                                background:
                                    "#081019",

                                boxShadow:
                                    "0 0 0 2px rgba(255,255,255,.72),0 0 12px rgba(255,122,26,.40)",

                                zIndex:
                                    9,
                            }}
                        />

                    </Box>

                </Box>


                <Box
                    sx={{
                        mt:
                            .85,

                        display:
                            "flex",

                        alignItems:
                            "baseline",

                        gap:
                            .5,
                    }}
                >

                    <Typography className="spectra-clock-final-time"
                        sx={{
                            color:
                                "#FFFFFF",

                            fontSize:
                                19,

                            lineHeight:
                                1,

                            fontWeight:
                                900,

                            fontVariantNumeric:
                                "tabular-nums",
                        }}
                    >
                        {timeParts[0]}
                    </Typography>


                    <Typography className="spectra-clock-final-period"
                        sx={{
                            color:
                                "#FF8A38",

                            fontSize:
                                10,

                            fontWeight:
                                900,
                        }}
                    >
                        {timeParts[1]}
                    </Typography>

                </Box>


                <Typography className="spectra-clock-final-date"
                    sx={{
                        mt:
                            .55,

                        color:
                            "#8798A9",

                        fontSize:
                            9,

                        fontWeight:
                            700,

                        textAlign:
                            "center",
                    }}
                >
                    {
                        now.toLocaleDateString(
                            "en-US",
                            {
                                weekday:
                                    "long",

                                day:
                                    "2-digit",

                                month:
                                    "long",

                                year:
                                    "numeric",
                            }
                        )
                    }
                </Typography>

            </Box>


            {/* ================================================
                CALENDARS
            ================================================ */}

            <CalendarCard
                title="English Calendar"
                month={
                    english.title
                }
                cells={
                    english.cells
                }
                icon={
                    <CalendarMonthRounded />
                }
            />


            <CalendarCard
                title="Bangla Calendar"
                month={
                    bangla.title
                }
                cells={
                    bangla.cells
                }
                icon={
                    <TranslateRounded />
                }
            />


            <CalendarCard
                title="Arabic Calendar"
                month={
                    hijri.title
                }
                cells={
                    hijri.cells
                }
                icon={
                    <DarkModeRounded />
                }
            />

        </Box>
    );
}







