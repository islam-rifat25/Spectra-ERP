import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Box,
    Typography,
} from "@mui/material";

import "../../../styles/dashboard-daily-quran.css";


type DailyAyah = {
    globalNumber: number;
    reference: string;
    arabic: string;
    bn: string;
    en: string;
};


type QuranApiAyah = {
    number: number;
    text: string;
    numberInSurah: number;

    surah: {
        number: number;
        englishName: string;
    };
};


type QuranApiResponse = {
    code: number;
    status: string;
    data: QuranApiAyah;
};


const TOTAL_QURAN_AYAHS =
    6236;


/*
 * Returns one deterministic ayah for each local calendar day.
 *
 * 7919 and 6236 are coprime, therefore this sequence can
 * traverse all 6236 global ayah numbers before repeating.
 */
function getDailyGlobalAyahNumber(
    date: Date
): number {

    const daySerial =
        Math.floor(
            Date.UTC(
                date.getFullYear(),
                date.getMonth(),
                date.getDate()
            )
            /
            86400000
        );

    const zeroBased =
        (
            (
                daySerial * 7919
                +
                104729
            )
            %
            TOTAL_QURAN_AYAHS
            +
            TOTAL_QURAN_AYAHS
        )
        %
        TOTAL_QURAN_AYAHS;

    return zeroBased + 1;
}


async function fetchEdition(
    globalNumber: number,
    edition: string,
    signal: AbortSignal
): Promise<QuranApiAyah> {

    const response =
        await fetch(
            `https://api.alquran.cloud/v1/ayah/${globalNumber}/${edition}`,
            {
                signal,
                cache:
                    "force-cache",
            }
        );

    if (!response.ok) {

        throw new Error(
            `Quran API failed: ${edition}`
        );
    }

    const payload =
        (await response.json()) as QuranApiResponse;

    if (
        !payload?.data?.text
    ) {

        throw new Error(
            `Missing Quran text: ${edition}`
        );
    }

    return payload.data;
}


type QuranAudioRef = {
    current: HTMLAudioElement | null;
};


function waitForSpeechVoices(): Promise<SpeechSynthesisVoice[]> {

    return new Promise(
        (resolve) => {

            if (
                !(
                    "speechSynthesis"
                    in
                    window
                )
            ) {

                resolve([]);
                return;
            }


            const synth =
                window.speechSynthesis;


            const existing =
                synth.getVoices();


            if (
                existing.length > 0
            ) {

                resolve(
                    existing
                );

                return;
            }


            let finished =
                false;


            const finish =
                () => {

                    if (finished) {
                        return;
                    }


                    finished =
                        true;


                    try {

                        synth.removeEventListener(
                            "voiceschanged",
                            finish
                        );

                    }
                    catch {

                        // No-op.
                    }


                    resolve(
                        synth.getVoices()
                    );
                };


            synth.addEventListener(
                "voiceschanged",
                finish
            );


            window.setTimeout(
                finish,
                900
            );
        }
    );
}


async function speakText(
    text: string,
    languages: string[],
    rate: number
): Promise<boolean> {

    if (
        !(
            "speechSynthesis"
            in
            window
        )
    ) {

        console.warn(
            "Speech synthesis unavailable."
        );

        return false;
    }


    const synth =
        window.speechSynthesis;


    const voices =
        await waitForSpeechVoices();


    let selectedVoice:
        SpeechSynthesisVoice | undefined;


    for (
        const requestedLanguage
        of
        languages
    ) {

        const normalized =
            requestedLanguage
                .toLowerCase();


        selectedVoice =
            voices.find(
                (
                    voice
                ) =>
                    voice.lang
                        .toLowerCase()
                        ===
                        normalized
            );


        if (selectedVoice) {
            break;
        }


        const languagePrefix =
            normalized
                .split("-")[0];


        selectedVoice =
            voices.find(
                (
                    voice
                ) =>
                    voice.lang
                        .toLowerCase()
                        .startsWith(
                            languagePrefix
                        )
            );


        if (selectedVoice) {
            break;
        }
    }


    return await new Promise<boolean>(
        (resolve) => {

            const utterance =
                new SpeechSynthesisUtterance(
                    text
                );


            utterance.lang =
                selectedVoice?.lang
                ||
                languages[0]
                ||
                "en-US";


            if (selectedVoice) {

                utterance.voice =
                    selectedVoice;
            }


            utterance.rate =
                rate;

            utterance.pitch =
                1;

            utterance.volume =
                1;


            let finished =
                false;


            const finish =
                (
                    success: boolean
                ) => {

                    if (finished) {
                        return;
                    }


                    finished =
                        true;


                    resolve(
                        success
                    );
                };


            utterance.onend =
                () =>
                    finish(
                        true
                    );


            utterance.onerror =
                (
                    event
                ) => {

                    console.warn(
                        "QURAN TTS ERROR:",
                        event.error
                    );


                    finish(
                        false
                    );
                };


            try {

                synth.cancel();
                synth.resume();


                window.setTimeout(
                    () => {

                        try {

                            synth.resume();

                            synth.speak(
                                utterance
                            );

                        }
                        catch (
                            error
                        ) {

                            console.warn(
                                "QURAN TTS SPEAK ERROR:",
                                error
                            );


                            finish(
                                false
                            );
                        }

                    },
                    70
                );

            }
            catch (
                error
            ) {

                console.warn(
                    "QURAN TTS START ERROR:",
                    error
                );


                finish(
                    false
                );
            }
        }
    );
}


function playAudioUrl(
    url: string,
    audioRef: QuranAudioRef
): Promise<void> {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            const audio =
                new Audio();


            audioRef.current =
                audio;


            audio.preload =
                "auto";

            audio.volume =
                1;

            audio.src =
                url;


            let settled =
                false;

            let started =
                false;


            const startTimeout =
                window.setTimeout(
                    () => {

                        if (
                            !started
                            &&
                            !settled
                        ) {

                            fail(
                                new Error(
                                    "Quran audio start timeout."
                                )
                            );
                        }

                    },
                    12000
                );


            const cleanup =
                () => {

                    window.clearTimeout(
                        startTimeout
                    );


                    audio.onplaying =
                        null;

                    audio.onended =
                        null;

                    audio.onerror =
                        null;
                };


            const success =
                () => {

                    if (settled) {
                        return;
                    }


                    settled =
                        true;

                    cleanup();


                    if (
                        audioRef.current
                        ===
                        audio
                    ) {

                        audioRef.current =
                            null;
                    }


                    resolve();
                };


            function fail(
                error: unknown
            ) {

                if (settled) {
                    return;
                }


                settled =
                    true;

                cleanup();


                try {

                    audio.pause();

                }
                catch {

                    // No-op.
                }


                if (
                    audioRef.current
                    ===
                    audio
                ) {

                    audioRef.current =
                        null;
                }


                reject(
                    error
                );
            }


            audio.onplaying =
                () => {

                    started =
                        true;


                    window.clearTimeout(
                        startTimeout
                    );
                };


            audio.onended =
                success;


            audio.onerror =
                () => {

                    fail(
                        new Error(
                            `Unable to play Quran audio: ${url}`
                        )
                    );
                };


            try {

                audio.load();


                const playPromise =
                    audio.play();


                if (playPromise) {

                    playPromise.catch(
                        fail
                    );
                }

            }
            catch (
                error
            ) {

                fail(
                    error
                );
            }
        }
    );
}


async function getAlafasyAudioUrl(
    globalNumber: number
): Promise<string> {

    const response =
        await fetch(
            `https://api.alquran.cloud/v1/ayah/${globalNumber}/ar.alafasy`,
            {
                cache:
                    "force-cache",
            }
        );


    if (
        !response.ok
    ) {

        throw new Error(
            "Alafasy API audio request failed."
        );
    }


    const payload: any =
        await response.json();


    const audioUrl =
        payload?.data?.audio
        ||
        payload?.data?.audioSecondary?.[0]
        ||
        "";


    if (!audioUrl) {

        throw new Error(
            "Alafasy API returned no audio."
        );
    }


    return String(
        audioUrl
    );
}


async function playArabicRecitation(
    globalNumber: number,
    arabicText: string,
    audioRef: QuranAudioRef
): Promise<void> {

    /*
     * Stop any older HTMLAudio instance left by the
     * previous implementation.
     */
    if (
        audioRef.current
    ) {

        try {

            audioRef.current.pause();

        }
        catch {

            // no-op
        }


        audioRef.current =
            null;
    }


    const rootApi:
        any =
            (window as any)
                .api;


    let quranAudio:
        any =
            undefined;


    /*
     * quranAudio is inserted beside synthesizeBangla in preload.
     * Find it without depending on the parent API object's name.
     */
    if (
        rootApi
        &&
        typeof rootApi.quranAudio ===
            "function"
    ) {

        quranAudio =
            rootApi.quranAudio;
    }


    if (
        !quranAudio
        &&
        rootApi
    ) {

        for (
            const candidate
            of Object.values(
                rootApi
            )
        ) {

            const possible =
                (candidate as any)
                    ?.quranAudio;


            if (
                typeof possible ===
                "function"
            ) {

                quranAudio =
                    possible;

                break;
            }
        }
    }


    if (
        typeof quranAudio !==
        "function"
    ) {

        return Promise.reject(
            new Error(
                "Quran audio IPC bridge is unavailable."
            )
        );
    }


    const AudioContextClass:
        any =
            (window as any)
                .AudioContext
            ??
            (window as any)
                .webkitAudioContext;


    if (
        !AudioContextClass
    ) {

        return Promise.reject(
            new Error(
                "Web Audio API is unavailable."
            )
        );
    }


    /*
     * Create AudioContext immediately while still inside
     * the user's speaker-button gesture.
     */
    const audioContext:
        any =
            new AudioContextClass();


    return new Promise<void>(
        (
            resolve,
            reject
        ) => {

            let settled =
                false;


            const finish =
                (
                    error?:
                        unknown
                ) => {

                    if (
                        settled
                    ) {

                        return;
                    }


                    settled =
                        true;


                    const complete =
                        () => {

                            if (
                                error
                            ) {

                                reject(
                                    error
                                );

                                return;
                            }


                            resolve();
                        };


                    try {

                        if (
                            audioContext.state !==
                            "closed"
                        ) {

                            Promise
                                .resolve(
                                    audioContext
                                        .close()
                                )
                                .then(
                                    complete,
                                    complete
                                );

                            return;
                        }

                    }
                    catch {

                        // no-op
                    }


                    complete();
                };


            void (
                async () => {

                    try {

                        await audioContext
                            .resume();


                        console.info(
                            "[QURAN SPEAKER] requesting Arabic recitation:",
                            globalNumber
                        );


                        const result:
                            any =
                                await quranAudio({
                                    globalAyahNumber:
                                        globalNumber,
                                });


                        if (
                            !result?.ok
                            ||
                            typeof result
                                ?.base64 !==
                                "string"
                            ||
                            !result.base64
                        ) {

                            throw new Error(
                                result?.error
                                ??
                                "Quran audio data was not returned."
                            );
                        }


                        const binary =
                            window.atob(
                                result.base64
                            );


                        const bytes =
                            new Uint8Array(
                                binary.length
                            );


                        for (
                            let index = 0;
                            index <
                                binary.length;
                            index++
                        ) {

                            bytes[index] =
                                binary.charCodeAt(
                                    index
                                );
                        }


                        const decoded =
                            await audioContext
                                .decodeAudioData(
                                    bytes.buffer
                                        .slice(
                                            0
                                        )
                                );


                        const source =
                            audioContext
                                .createBufferSource();


                        source.buffer =
                            decoded;


                        source.connect(
                            audioContext
                                .destination
                        );


                        let guard =
                            0;


                        source.onended =
                            () => {

                                if (
                                    guard
                                ) {

                                    window.clearTimeout(
                                        guard
                                    );
                                }


                                console.info(
                                    "[QURAN SPEAKER] Arabic recitation completed."
                                );


                                finish();
                            };


                        guard =
                            window.setTimeout(
                                () => {

                                    try {

                                        source.stop();

                                    }
                                    catch {

                                        // no-op
                                    }


                                    finish(
                                        new Error(
                                            "Arabic recitation timed out."
                                        )
                                    );

                                },
                                Math.min(
                                    120000,
                                    Math.max(
                                        15000,
                                        (
                                            Number(
                                                decoded.duration
                                            )
                                            +
                                            8
                                        )
                                        *
                                        1000
                                    )
                                )
                            );


                        source.start(
                            0
                        );


                        console.info(
                            "[QURAN SPEAKER] Arabic recitation started.",
                            result?.source
                            ??
                            ""
                        );

                    }
                    catch (
                        error
                    ) {

                        console.error(
                            "[QURAN SPEAKER] Arabic audio error:",
                            error
                        );


                        finish(
                            error
                        );
                    }
                }
            )();
        }
    );
}

export default function DailyQuranVerseCard() {

    const [
        currentDate,
        setCurrentDate,
    ] =
        useState(
            () =>
                new Date()
        );


    const [
        ayah,
        setAyah,
    ] =
        useState<
            DailyAyah | null
        >(
            null
        );


    const [
        loading,
        setLoading,
    ] =
        useState(
            true
        );


    const [
        error,
        setError,
    ] =
        useState(
            ""
        );


    const [
        isSpeaking,
        setIsSpeaking,
    ] =
        useState(
            false
        );


    const audioRef =
        useRef<
            HTMLAudioElement | null
        >(
            null
        );


    const globalNumber =
        useMemo(
            () =>
                getDailyGlobalAyahNumber(
                    currentDate
                ),
            [
                currentDate,
            ]
        );


    /*
     * Re-check date every minute so the ayah automatically
     * changes after midnight without restarting the app.
     */
    useEffect(
        () => {

            const timer =
                window.setInterval(
                    () => {

                        setCurrentDate(
                            new Date()
                        );

                    },
                    60000
                );


            return () => {

                window.clearInterval(
                    timer
                );
            };
        },
        []
    );


    /*
     * Load today's ayah from the COMPLETE Quran,
     * not from a small hardcoded list.
     */
    useEffect(
        () => {

            const controller =
                new AbortController();


            const load =
                async () => {

                    setLoading(
                        true
                    );

                    setError(
                        ""
                    );


                    const cacheKey =
                        `spectra:quran:ayah:${globalNumber}:v2`;


                    try {

                        const [
                            arabic,
                            bangla,
                            english,
                        ] =
                            await Promise.all(
                                [
                                    fetchEdition(
                                        globalNumber,
                                        "quran-uthmani-quran-academy",
                                        controller.signal
                                    ),

                                    fetchEdition(
                                        globalNumber,
                                        "bn.bengali",
                                        controller.signal
                                    ),

                                    fetchEdition(
                                        globalNumber,
                                        "en.sahih",
                                        controller.signal
                                    ),
                                ]
                            );


                        const loadedAyah:
                            DailyAyah =
                            {
                                globalNumber,

                                reference:
                                    `Surah ${arabic.surah.englishName} ${arabic.surah.number}:${arabic.numberInSurah}`,

                                arabic:
                                    arabic.text,

                                bn:
                                    bangla.text,

                                en:
                                    english.text,
                            };


                        if (
                            controller
                                .signal
                                .aborted
                        ) {

                            return;
                        }


                        setAyah(
                            loadedAyah
                        );


                        try {

                            window.localStorage
                                .setItem(
                                    cacheKey,
                                    JSON.stringify(
                                        loadedAyah
                                    )
                                );

                        }
                        catch {

                            // Cache is optional.
                        }

                    }
                    catch (
                        loadError
                    ) {

                        if (
                            controller
                                .signal
                                .aborted
                        ) {

                            return;
                        }


                        /*
                         * Offline fallback:
                         * if this exact ayah was previously loaded,
                         * render its cached copy.
                         */
                        try {

                            const cached =
                                window.localStorage
                                    .getItem(
                                        cacheKey
                                    );


                            if (cached) {

                                setAyah(
                                    JSON.parse(
                                        cached
                                    )
                                );

                                setError(
                                    ""
                                );

                                return;
                            }

                        }
                        catch {

                            // Ignore invalid cache.
                        }


                        console.error(
                            "DAILY QURAN LOAD ERROR:",
                            loadError
                        );


                        setError(
                            "Today's ayah could not be loaded. Internet connection is required the first time."
                        );
                    }
                    finally {

                        if (
                            !controller
                                .signal
                                .aborted
                        ) {

                            setLoading(
                                false
                            );
                        }
                    }
                };


            void load();


            return () => {

                controller.abort();
            };

        },
        [
            globalNumber,
        ]
    );


    useEffect(
        () => {

            return () => {

                if (
                    audioRef.current
                ) {

                    audioRef.current
                        .pause();

                    audioRef.current =
                        null;
                }


                if (
                    "speechSynthesis"
                    in
                    window
                ) {

                    window
                        .speechSynthesis
                        .cancel();
                }
            };
        },
        []
    );


        const playAyah =
        async () => {

            const currentAyah =
                ayah;


            if (
                !currentAyah
                ||
                isSpeaking
            ) {

                return;
            }


            setIsSpeaking(
                true
            );


            const speakWithSystemVoice =
                (
                    text:
                        string,

                    languages:
                        string[],

                    rate:
                        number
                ) => {

                    return new Promise<void>(
                        (
                            resolve
                        ) => {

                            if (
                                !(
                                    "speechSynthesis"
                                    in window
                                )
                            ) {

                                console.warn(
                                    "Speech synthesis is unavailable."
                                );

                                resolve();

                                return;
                            }


                            const synth =
                                window
                                    .speechSynthesis;


                            const voices =
                                synth
                                    .getVoices();


                            let selectedVoice:
                                SpeechSynthesisVoice |
                                undefined;


                            for (
                                const language
                                of languages
                            ) {

                                const target =
                                    language
                                        .toLowerCase();


                                selectedVoice =
                                    voices.find(
                                        (
                                            voice
                                        ) =>
                                            voice.lang
                                                .toLowerCase()
                                                ===
                                                target
                                    );


                                if (
                                    selectedVoice
                                ) {

                                    break;
                                }


                                const prefix =
                                    target
                                        .split(
                                            "-"
                                        )[0];


                                selectedVoice =
                                    voices.find(
                                        (
                                            voice
                                        ) =>
                                            voice.lang
                                                .toLowerCase()
                                                .startsWith(
                                                    prefix
                                                )
                                    );


                                if (
                                    selectedVoice
                                ) {

                                    break;
                                }
                            }


                            /*
                             * If Arabic/Bangla voice is not installed,
                             * use any available Windows voice so the
                             * speaker does not remain completely silent.
                             */
                            if (
                                !selectedVoice
                                &&
                                voices.length > 0
                            ) {

                                selectedVoice =
                                    voices[0];
                            }


                            const utterance =
                                new SpeechSynthesisUtterance(
                                    text
                                );


                            if (
                                selectedVoice
                            ) {

                                utterance.voice =
                                    selectedVoice;

                                utterance.lang =
                                    selectedVoice.lang;
                            }
                            else {

                                utterance.lang =
                                    languages[0];
                            }


                            utterance.rate =
                                rate;

                            utterance.pitch =
                                1;

                            utterance.volume =
                                1;


                            let complete =
                                false;


                            const finish =
                                () => {

                                    if (
                                        complete
                                    ) {

                                        return;
                                    }


                                    complete =
                                        true;


                                    window.clearTimeout(
                                        safetyTimer
                                    );


                                    resolve();
                                };


                            const safetyTimer =
                                window.setTimeout(
                                    () => {

                                        try {

                                            synth.cancel();

                                        }
                                        catch {

                                            // no-op
                                        }


                                        finish();

                                    },
                                    Math.min(
                                        45000,
                                        Math.max(
                                            12000,
                                            text.length
                                                *
                                                150
                                        )
                                    )
                                );


                            utterance.onend =
                                finish;


                            utterance.onerror =
                                (
                                    event
                                ) => {

                                    console.warn(
                                        "QURAN TTS ERROR:",
                                        event.error
                                    );


                                    finish();
                                };


                            try {

                                synth.cancel();

                                synth.resume();

                                /*
                                 * IMPORTANT:
                                 * speak() is called immediately.
                                 * No voice-loading await before it.
                                 */
                                synth.speak(
                                    utterance
                                );


                                window.setTimeout(
                                    () => {

                                        try {

                                            synth.resume();

                                        }
                                        catch {

                                            // no-op
                                        }

                                    },
                                    120
                                );

                            }
                            catch (
                                error
                            ) {

                                console.error(
                                    "QURAN TTS START ERROR:",
                                    error
                                );


                                finish();
                            }
                        }
                    );
                };


            const playRealArabic =
                () => {

                    return new Promise<void>(
                        (
                            resolve,
                            reject
                        ) => {

                            const globalNumber =
                                getDailyGlobalAyahNumber(
                                    new Date()
                                );


                            const url =
                                `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalNumber}.mp3`;


                            const audio =
                                new Audio(
                                    url
                                );


                            audio.preload =
                                "auto";


                            let completed =
                                false;


                            const finish =
                                () => {

                                    if (
                                        completed
                                    ) {

                                        return;
                                    }


                                    completed =
                                        true;


                                    window.clearTimeout(
                                        startupTimer
                                    );


                                    resolve();
                                };


                            const fail =
                                (
                                    reason:
                                        unknown
                                ) => {

                                    if (
                                        completed
                                    ) {

                                        return;
                                    }


                                    completed =
                                        true;


                                    window.clearTimeout(
                                        startupTimer
                                    );


                                    try {

                                        audio.pause();

                                    }
                                    catch {

                                        // no-op
                                    }


                                    reject(
                                        reason
                                    );
                                };


                            /*
                             * If CDN / CSP / internet blocks playback,
                             * fallback to Windows Arabic voice quickly.
                             */
                            const startupTimer =
                                window.setTimeout(
                                    () => {

                                        fail(
                                            new Error(
                                                "Arabic recitation startup timeout."
                                            )
                                        );

                                    },
                                    6500
                                );


                            audio.onplaying =
                                () => {

                                    window.clearTimeout(
                                        startupTimer
                                    );
                                };


                            audio.onended =
                                finish;


                            audio.onerror =
                                () => {

                                    fail(
                                        new Error(
                                            "Arabic recitation audio failed."
                                        )
                                    );
                                };


                            try {

                                const result =
                                    audio.play();


                                if (
                                    result
                                    &&
                                    typeof result.catch ===
                                        "function"
                                ) {

                                    result.catch(
                                        fail
                                    );
                                }

                            }
                            catch (
                                error
                            ) {

                                fail(
                                    error
                                );
                            }
                        }
                    );
                };


            try {

                let realArabicPlayed =
                    false;


                try {

                    await playRealArabic();

                    realArabicPlayed =
                        true;

                }
                catch (
                    error
                ) {

                    console.warn(
                        "REAL ARABIC RECITATION FALLBACK:",
                        error
                    );
                }


                if (
                    !realArabicPlayed
                ) {

                    /*
                     * Arabic system-voice fallback.
                     */
                    await speakWithSystemVoice(
                        currentAyah.arabic?.replace(/\u06DE/g, ""),
                        [
                            "ar-SA",
                            "ar-EG",
                            "ar-AE",
                            "ar",
                        ],
                        0.72
                    );
                }


                await new Promise<void>(
                    (
                        resolve
                    ) => {

                        window.setTimeout(
                            resolve,
                            250
                        );
                    }
                );


                /*
                 * Bangla meaning.
                 * English is intentionally NOT spoken.
                 */
                await speakWithSystemVoice(
                    `বাংলা অর্থ: ${currentAyah.bn?.replace(/\u06DE/g, "")}`,
                    [
                        "bn-BD",
                        "bn-IN",
                        "bn",
                    ],
                    0.84
                );

            }
            catch (
                error
            ) {

                console.error(
                    "QURAN SPEAKER ERROR:",
                    error
                );

            }
            finally {

                setIsSpeaking(
                    false
                );
            }
        };


    return (

        <Box
            className="spectra-daily-quran-card"
        >

            <Box
                className="spectra-daily-quran-glow"
            />


            <Box
                className="spectra-daily-quran-header"
            >

                <Box>

                    <Typography
                        className="spectra-daily-quran-kicker"
                    >
                        AYAH OF THE DAY
                    </Typography>


                    <Typography
                        className="spectra-daily-quran-reference"
                    >
                        {
                            loading
                                ? "Loading today's ayah..."
                                : ayah?.reference
                                ||
                                "Quran"
                        }
                    </Typography>

                </Box>


                <button
                    type="button"
                    className="spectra-daily-quran-speaker"
                    onClick={() => { void playAyah(); }}
                    disabled={!ayah}
                    aria-label="Play Arabic ayah and Bangla meaning"
                    title={
                        isSpeaking
                            ? "Playing Arabic and Bangla..."
                            : "Play Arabic recitation and Bangla meaning"
                    }
                >

                    <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >

                        <path
                            d="M4 9.5v5h4l5 4v-13l-5 4H4Z"
                        />

                        <path
                            d="M16 9c1.25 1.7 1.25 4.3 0 6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                        />

                        <path
                            d="M18.7 6.7c3 3 3 7.6 0 10.6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                        />

                    </svg>

                </button>

            </Box>


            {
                error
                    ? (
                        <Typography
                            className="spectra-daily-quran-error"
                        >
                            {error}
                        </Typography>
                    )
                    : null
            }


            <Typography
                component="div"
                dir="rtl"
                lang="ar"
                className="spectra-daily-quran-arabic"
            >
                {
                    loading
                        ? "..."
                        : ayah?.arabic
                        ||
                        ""
                }
            </Typography>


            <Box
                className="spectra-daily-quran-meanings"
            >

                <Box
                    className="spectra-daily-quran-meaning"
                >

                    <Typography
                        className="spectra-daily-quran-language"
                    >
                        বাংলা অর্থ
                    </Typography>


                    <Typography
                        className="spectra-daily-quran-bangla"
                    >
                        {
                            loading
                                ? "লোড হচ্ছে..."
                                : ayah?.bn
                                ||
                                "—"
                        }
                    </Typography>

                </Box>


                <Box
                    className="spectra-daily-quran-meaning"
                >

                    <Typography
                        className="spectra-daily-quran-language"
                    >
                        English Meaning
                    </Typography>


                    <Typography
                        className="spectra-daily-quran-english"
                    >
                        {
                            loading
                                ? "Loading..."
                                : ayah?.en
                                ||
                                "—"
                        }
                    </Typography>

                </Box>

            </Box>


            

        </Box>
    );
}




