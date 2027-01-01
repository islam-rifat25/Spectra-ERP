/* SPECTRA DAILY FULL QURAN ROTATION V6_1 */

import {
    useEffect,
    useState,
} from "react";

import {
    Box,
    Typography,
} from "@mui/material";


const TOTAL_AYAT =
    6236;


const BANGLA_EDITION =
    "bn.bengali";


const ENGLISH_EDITION =
    "en.sahih";


const ROTATION_START =
    Date.UTC(
        2026,
        7,
        18
    );


const DAY_MS =
    86_400_000;


type QuranApiRow = {

    number:
        number;

    numberInSurah:
        number;

    text:
        string;

    surah: {

        number:
            number;

        name:
            string;

        englishName:
            string;
    };

    edition: {

        identifier:
            string;
    };
};


type DailyVerse = {

    arabic:
        string;

    bangla:
        string;

    english:
        string;

    surahNumber:
        number;

    ayahNumber:
        number;

    surahArabic:
        string;

    surahEnglish:
        string;
};


/* SPECTRA DAILY RANDOM QURAN ROTATION V6_2 */


function createDailyRandomOrder() {

    const order =
        Array.from(
            {
                length:
                    TOTAL_AYAT,
            },
            (
                _,
                index
            ) =>
                index + 1
        );


    /*
     * Deterministic seeded pseudo-random generator.
     *
     * The fixed seed means every app installation follows
     * the same stable shuffled Quran rotation.
     */

    let seed =
        20260818 >>> 0;


    const random =
        () => {

            seed +=
                0x6D2B79F5;


            let value =
                seed;


            value =
                Math.imul(
                    value ^
                    (
                        value >>>
                        15
                    ),
                    value |
                    1
                );


            value ^=
                value +
                Math.imul(
                    value ^
                    (
                        value >>>
                        7
                    ),
                    value |
                    61
                );


            return (
                (
                    value ^
                    (
                        value >>>
                        14
                    )
                )
                >>>
                0
            )
            /
            4294967296;
        };


    /*
     * Fisher-Yates shuffle.
     *
     * Every numbered Ayah occurs exactly once in this
     * 6236-day cycle.
     */

    for (
        let i =
            order.length - 1;

        i >
            0;

        i -=
            1
    ) {

        const j =
            Math.floor(
                random() *
                (
                    i +
                    1
                )
            );


        const temp =
            order[i];


        order[i] =
            order[j];


        order[j] =
            temp;
    }


    return order;
}


const DAILY_RANDOM_QURAN_ORDER =
    createDailyRandomOrder();


function dailyGlobalAyahNumber() {

    const now =
        new Date();


    const localDay =
        Date.UTC(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );


    const elapsedDays =
        Math.floor(
            (
                localDay -
                ROTATION_START
            )
            /
            DAY_MS
        );


    /*
     * Normalize negative and positive day offsets.
     */

    const dayIndex =
        (
            (
                elapsedDays %
                TOTAL_AYAT
            )
            +
            TOTAL_AYAT
        )
        %
        TOTAL_AYAT;


    return (
        DAILY_RANDOM_QURAN_ORDER[
            dayIndex
        ]
    );
}

function todayLabel() {

    return new Date()
        .toLocaleDateString(
            "en-GB",
            {
                day:
                    "2-digit",

                month:
                    "short",

                year:
                    "numeric",
            }
        );
}


export default function QuoteCard() {

    const globalAyah =
        dailyGlobalAyahNumber();


    const [
        verse,
        setVerse,
    ] =
        useState<DailyVerse | null>(
            null
        );


    const [
        loading,
        setLoading,
    ] =
        useState<boolean>(
            true
        );


    const [
        failed,
        setFailed,
    ] =
        useState<boolean>(
            false
        );


    useEffect(
        () => {

            let active =
                true;


            const controller =
                new AbortController();


            const cacheKey =
                [
                    "spectra-quran-daily",
                    globalAyah,
                    BANGLA_EDITION,
                    ENGLISH_EDITION,
                ].join(
                    "-"
                );


            let hadCache =
                false;


            /*
             * First use today's cached verse if available.
             */

            try {

                const cached =
                    window.localStorage
                        .getItem(
                            cacheKey
                        );


                if (cached) {

                    const parsed =
                        JSON.parse(
                            cached
                        ) as DailyVerse;


                    setVerse(
                        parsed
                    );


                    setLoading(
                        false
                    );


                    hadCache =
                        true;
                }
            }
            catch {

                /*
                 * Ignore corrupted or unavailable cache.
                 */
            }


            const load =
                async () => {

                    try {

                        const url =
                            `https://api.alquran.cloud/v1/ayah/${globalAyah}/editions/quran-uthmani,${BANGLA_EDITION},${ENGLISH_EDITION}`;


                        const response =
                            await fetch(
                                url,
                                {
                                    signal:
                                        controller.signal,
                                }
                            );


                        if (!response.ok) {

                            throw new Error(
                                `Quran API HTTP ${response.status}`
                            );
                        }


                        const payload =
                            await response.json();


                        const rows:
                            QuranApiRow[] =
                            Array.isArray(
                                payload?.data
                            )
                                ? payload.data
                                : [];


                        const arabic =
                            rows.find(
                                (
                                    row
                                ) =>
                                    row.edition
                                        ?.identifier ===
                                    "quran-uthmani"
                            );


                        const bangla =
                            rows.find(
                                (
                                    row
                                ) =>
                                    row.edition
                                        ?.identifier ===
                                    BANGLA_EDITION
                            );


                        const english =
                            rows.find(
                                (
                                    row
                                ) =>
                                    row.edition
                                        ?.identifier ===
                                    ENGLISH_EDITION
                            );


                        if (
                            !arabic
                            ||
                            !bangla
                            ||
                            !english
                        ) {

                            throw new Error(
                                "One or more Quran editions are missing."
                            );
                        }


                        const nextVerse:
                            DailyVerse = {

                            arabic:
                                arabic.text,

                            bangla:
                                bangla.text,

                            english:
                                english.text,

                            surahNumber:
                                arabic.surah.number,

                            ayahNumber:
                                arabic.numberInSurah,

                            surahArabic:
                                arabic.surah.name,

                            surahEnglish:
                                arabic.surah.englishName,
                        };


                        if (!active) {

                            return;
                        }


                        setVerse(
                            nextVerse
                        );


                        setLoading(
                            false
                        );


                        setFailed(
                            false
                        );


                        try {

                            window.localStorage
                                .setItem(
                                    cacheKey,
                                    JSON.stringify(
                                        nextVerse
                                    )
                                );
                        }
                        catch {

                            /*
                             * Cache is optional.
                             */
                        }

                    }
                    catch (
                        error
                    ) {

                        if (
                            controller.signal
                                .aborted
                        ) {

                            return;
                        }


                        if (!active) {

                            return;
                        }


                        if (!hadCache) {

                            setLoading(
                                false
                            );


                            setFailed(
                                true
                            );
                        }
                    }
                };


            void load();


            return () => {

                active =
                    false;


                controller.abort();
            };

        },
        [
            globalAyah,
        ]
    );


    return (

        <Box className="spectra-quote-card spectra-full-quran-card-v6-1">

            <Box className="spectra-full-quran-header-v6-1">

                <Typography className="spectra-full-quran-label-v6-1">

                    DAILY QUR'AN AYAH

                    {" • "}

                    {globalAyah}

                    /6236

                </Typography>


                <Typography className="spectra-full-quran-date-v6-1">
                    {todayLabel()}
                </Typography>

            </Box>


            <Box className="spectra-quote-accent" />


            {
                loading
                    ? (

                        <Box className="spectra-full-quran-status-v6-1">

                            <Typography>
                                Loading today's Ayah...
                            </Typography>

                        </Box>

                    )
                    : failed
                        ? (

                            <Box className="spectra-full-quran-status-v6-1">

                                <Typography>
                                    Today's Ayah could not be loaded.
                                </Typography>

                                <Typography className="spectra-full-quran-status-small-v6-1">
                                    Connect to the internet and reload once.
                                </Typography>

                            </Box>

                        )
                        : verse
                            ? (

                                <>

                                    <Box className="spectra-full-quran-scroll-v6-1">

                                        <Typography
                                            className="spectra-quote-arabic spectra-full-quran-arabic-v6-1"
                                            dir="rtl"
                                            lang="ar"
                                        >
                                            {verse.arabic?.replace(/\u06DE/g, "")}
                                        </Typography>


                                        <Typography
                                            className="spectra-quote-bangla spectra-full-quran-bangla-v6-1"
                                            lang="bn"
                                        >
                                            {verse.bangla?.replace(/\u06DE/g, "")}
                                        </Typography>


                                        <Typography className="spectra-quote-english spectra-full-quran-english-v6-1">
                                            {verse.english}
                                        </Typography>

                                    </Box>


                                    <Typography className="spectra-quote-reference spectra-full-quran-reference-v6-1">

                                        সূরা {verse.surahEnglish}

                                        {" • "}

                                        {verse.surahNumber}:{verse.ayahNumber}

                                    </Typography>

                                </>

                            )
                            : null
            }

        </Box>
    );
}


