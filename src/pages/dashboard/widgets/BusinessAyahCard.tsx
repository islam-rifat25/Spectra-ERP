/* SPECTRA BUSINESS DAILY RANDOM QURAN V7 */

import {
    useEffect,
    useState,
} from "react";

import {
    Box,
    Paper,
    Typography,
} from "@mui/material";

import "../../../styles/dashboard-business-ayah.css";


const TOTAL_AYAT =
    6236;


const BANGLA_EDITION =
    "bn.bengali";


const ENGLISH_EDITION =
    "en.sahih";


const DAY_MS =
    86_400_000;


/*
 * Business Dashboard uses its own shuffled Quran sequence.
 * It is intentionally different from the Login Ayah sequence.
 */
const ROTATION_START =
    Date.UTC(
        2026,
        7,
        18
    );


const DECORATION =
    "\u2726";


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


type BusinessVerse = {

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

    surahEnglish:
        string;
};


/*
 * Fallback is the existing verified Business Ayah.
 * It is shown only if today's random Ayah cannot be
 * downloaded and has never been cached before.
 */
const FALLBACK_VERSE:
    BusinessVerse = {

    arabic:
        "\u064A\u064E\u0627 \u0623\u064E\u064A\u064F\u0651\u0647\u064E\u0627 \u0627\u0644\u064E\u0651\u0630\u0650\u064A\u0646\u064E \u0622\u0645\u064E\u0646\u064F\u0648\u0627 \u0644\u064E\u0627 \u062A\u064E\u0623\u0652\u0643\u064F\u0644\u064F\u0648\u0627 \u0623\u064E\u0645\u0652\u0648\u064E\u0627\u0644\u064E\u0643\u064F\u0645 \u0628\u064E\u064A\u0652\u0646\u064E\u0643\u064F\u0645 \u0628\u0650\u0627\u0644\u0652\u0628\u064E\u0627\u0637\u0650\u0644\u0650 \u0625\u0650\u0644\u064E\u0651\u0627 \u0623\u064E\u0646 \u062A\u064E\u0643\u064F\u0648\u0646\u064E \u062A\u0650\u062C\u064E\u0627\u0631\u064E\u0629\u064B \u0639\u064E\u0646 \u062A\u064E\u0631\u064E\u0627\u0636\u064D \u0645\u0650\u0646\u0643\u064F\u0645\u0652",

    bangla:
        "\u09B9\u09C7 \u09AE\u09C1\u09AE\u09BF\u09A8\u0997\u09A3, \u09A4\u09CB\u09AE\u09B0\u09BE \u098F\u0995\u09C7 \u0985\u09AA\u09B0\u09C7\u09B0 \u09B8\u09AE\u09CD\u09AA\u09A6 \u0985\u09A8\u09CD\u09AF\u09BE\u09DF\u09AD\u09BE\u09AC\u09C7 \u09AD\u0995\u09CD\u09B7\u09A3 \u0995\u09B0\u09CB \u09A8\u09BE; \u09A4\u09AC\u09C7 \u09A4\u09CB\u09AE\u09BE\u09A6\u09C7\u09B0 \u09AA\u09BE\u09B0\u09B8\u09CD\u09AA\u09B0\u09BF\u0995 \u09B8\u09AE\u09CD\u09AE\u09A4\u09BF\u09A4\u09C7 \u09AC\u09CD\u09AF\u09AC\u09B8\u09BE-\u09AC\u09BE\u09A3\u09BF\u099C\u09CD\u09AF\u09C7\u09B0 \u09AE\u09BE\u09A7\u09CD\u09AF\u09AE\u09C7 \u09B9\u09B2\u09C7 \u09A4\u09BE \u09AC\u09C8\u09A7\u0964",

    english:
        "O you who believe, do not consume one another's wealth unjustly, but conduct trade by mutual consent.",

    surahNumber:
        4,

    ayahNumber:
        29,

    surahEnglish:
        "An-Nisa",
};


/* ============================================================
   STABLE RANDOM ORDER
   6236 Ayat -> no repeat during one full cycle
============================================================ */

function createBusinessRandomOrder() {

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
     * Different seed from Login random rotation.
     */

    let seed =
        0x51B1A202;


    const random =
        () => {

            seed =
                (
                    seed +
                    0x6D2B79F5
                )
                >>>
                0;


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


const BUSINESS_RANDOM_ORDER =
    createBusinessRandomOrder();


function dailyBusinessGlobalAyah() {

    const now =
        new Date();


    /*
     * Stable throughout the current LOCAL calendar day.
     */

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
        BUSINESS_RANDOM_ORDER[
            dayIndex
        ]
    );
}


export default function BusinessAyahCard() {

    const globalAyah =
        dailyBusinessGlobalAyah();


    const [
        verse,
        setVerse,
    ] =
        useState<BusinessVerse>(
            FALLBACK_VERSE
        );


    useEffect(
        () => {

            let active =
                true;


            const controller =
                new AbortController();


            const cacheKey =
                [
                    "spectra-business-daily-quran",
                    globalAyah,
                    BANGLA_EDITION,
                    ENGLISH_EDITION,
                ].join(
                    "-"
                );


            /*
             * Use cache first.
             */

            try {

                const cached =
                    window.localStorage
                        .getItem(
                            cacheKey
                        );


                if (cached) {

                    setVerse(
                        JSON.parse(
                            cached
                        ) as BusinessVerse
                    );
                }

            }
            catch {

                /*
                 * Cache is optional.
                 */
            }


            const loadVerse =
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
                                "Quran editions missing."
                            );
                        }


                        const nextVerse:
                            BusinessVerse = {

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

                            surahEnglish:
                                arabic.surah.englishName,
                        };


                        if (!active) {

                            return;
                        }


                        setVerse(
                            nextVerse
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
                             * Cache failure does not affect UI.
                             */
                        }

                    }
                    catch {

                        /*
                         * Cached / fallback verse remains visible.
                         */

                    }
                };


            void loadVerse();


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


    const reference =
        `সূরা ${verse.surahEnglish} \u2022 ${verse.surahNumber}:${verse.ayahNumber}`;


    return (

        <Paper
            elevation={0}
            className="spectra-business-ayah-card"
        >

            <Box className="spectra-ayah-decoration">

                <span />

                <strong>
                    {DECORATION}
                </strong>

                <span />

            </Box>


            <Typography
                className="spectra-ayah-arabic"
                dir="rtl"
                lang="ar"
            >
                {verse.arabic}
            </Typography>


            <Typography
                className="spectra-ayah-bangla"
                lang="bn"
            >
                {verse.bangla}
            </Typography>


            <Typography className="spectra-ayah-english">
                {verse.english}
            </Typography>


            <Typography className="spectra-ayah-reference">
                {reference}
            </Typography>

        </Paper>
    );
}