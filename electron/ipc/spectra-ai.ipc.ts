/* ============================================================
   SPECTRA AI PHASE 1A
   AUTHENTICATED READ-ONLY IPC
============================================================ */

import {
    ipcMain,
} from "electron";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

import {
    SpectraAIService,
} from "../services/spectra-ai.service";

import {
    SpectraNovaBirthdayService,
} from "../services/spectra-nova-birthday.service";

import {
    SpectraTTSService,
} from "../services/spectra-tts.service";


export function registerSpectraAIIPC():
    void {

    SpectraNovaBirthdayService
        .ensureSchema();

    const requireUser =
        () => {

            const user =
                getAuthServiceInstance()
                    .currentUser();


            if (
                !user ||
                !Number(
                    user.id
                )
            ) {

                throw new Error(
                    "Authenticated user required."
                );
            }


            return user;
        };


    ipcMain.handle(
        "spectra-ai:status",
        async () => {

            requireUser();


            return SpectraAIService
                .status();
        }
    );


    ipcMain.handle(
        "spectra-ai:ask",
        async (
            _event,
            input
        ) => {

            requireUser();


            return await SpectraAIService
                .ask(
                    input ??
                    {}
                );
        }
    );


    ipcMain.handle(
        "spectra-ai:birthdays",
        async () => {

            const user =
                requireUser();


            return SpectraNovaBirthdayService
                .today(
                    user
                );
        }
    );


    /* SPECTRA_QURAN_AUDIO_IPC_R2_START */

    ipcMain.handle(
        "spectra-ai:quran-audio",
        async (
            _event,
            input
        ) => {

            /*
             * Authentication remains mandatory.
             */
            requireUser();


            const globalAyahNumber =
                Math.trunc(
                    Number(
                        input?.globalAyahNumber
                    )
                );


            if (
                !Number.isFinite(
                    globalAyahNumber
                )
                ||
                globalAyahNumber < 1
                ||
                globalAyahNumber > 6236
            ) {

                throw new Error(
                    "Invalid Quran global ayah number."
                );
            }


            let surahNumber =
                0;

            let ayahNumber =
                0;


            /*
             * Resolve global number -> Surah / Ayah
             * from the same Quran API used by the card.
             */
            try {

                const controller =
                    new AbortController();


                const timeout =
                    setTimeout(
                        () => {

                            controller.abort();

                        },
                        8000
                    );


                try {

                    const response =
                        await fetch(
                            "https://api.alquran.cloud/v1/ayah/"
                            +
                            globalAyahNumber,
                            {
                                signal:
                                    controller.signal,
                            }
                        );


                    if (
                        response.ok
                    ) {

                        const payload:
                            any =
                                await response
                                    .json();


                        surahNumber =
                            Math.trunc(
                                Number(
                                    payload?.data
                                        ?.surah
                                        ?.number
                                )
                            );


                        ayahNumber =
                            Math.trunc(
                                Number(
                                    payload?.data
                                        ?.numberInSurah
                                )
                            );
                    }

                }
                finally {

                    clearTimeout(
                        timeout
                    );
                }

            }
            catch (
                error
            ) {

                console.warn(
                    "[QURAN AUDIO] mapping fallback:",
                    error
                );
            }


            const sources:
                string[] =
                    [];


            /*
             * Primary verse-level Mishary Alafasy source.
             */
            if (
                surahNumber >= 1
                &&
                surahNumber <= 114
                &&
                ayahNumber >= 1
            ) {

                sources.push(
                    "https://the-quran-project.github.io/Quran-Audio/Data/1/"
                    +
                    surahNumber
                    +
                    "_"
                    +
                    ayahNumber
                    +
                    ".mp3"
                );


                const paddedSurah =
                    String(
                        surahNumber
                    )
                        .padStart(
                            3,
                            "0"
                        );


                const paddedAyah =
                    String(
                        ayahNumber
                    )
                        .padStart(
                            3,
                            "0"
                        );


                sources.push(
                    "https://everyayah.com/data/Alafasy_128kbps/"
                    +
                    paddedSurah
                    +
                    paddedAyah
                    +
                    ".mp3"
                );
            }


            /*
             * Global-number CDN fallback.
             */
            sources.push(
                "https://cdn.islamic.network/quran/audio/128/ar.alafasy/"
                +
                globalAyahNumber
                +
                ".mp3"
            );


            let lastError:
                unknown =
                    null;


            for (
                const url
                of sources
            ) {

                const controller =
                    new AbortController();


                const timeout =
                    setTimeout(
                        () => {

                            controller.abort();

                        },
                        12000
                    );


                try {

                    console.log(
                        "[QURAN AUDIO] TRY:",
                        url
                    );


                    const response =
                        await fetch(
                            url,
                            {
                                signal:
                                    controller.signal,
                            }
                        );


                    if (
                        !response.ok
                    ) {

                        throw new Error(
                            "HTTP "
                            +
                            response.status
                        );
                    }


                    const contentType =
                        String(
                            response.headers
                                .get(
                                    "content-type"
                                )
                            ??
                            ""
                        )
                            .toLowerCase();


                    if (
                        contentType.includes(
                            "text/html"
                        )
                    ) {

                        throw new Error(
                            "Audio source returned HTML."
                        );
                    }


                    const arrayBuffer =
                        await response
                            .arrayBuffer();


                    const audio =
                        Buffer.from(
                            arrayBuffer
                        );


                    if (
                        audio.length <
                        512
                    ) {

                        throw new Error(
                            "Audio response was empty."
                        );
                    }


                    if (
                        audio.length >
                        15 * 1024 * 1024
                    ) {

                        throw new Error(
                            "Audio response was unexpectedly large."
                        );
                    }


                    console.log(
                        "[QURAN AUDIO] SUCCESS:",
                        "ayah="
                        +
                        globalAyahNumber,
                        "bytes="
                        +
                        audio.length,
                        "source="
                        +
                        url
                    );


                    return {

                        ok:
                            true,

                        globalAyahNumber,

                        surahNumber,

                        ayahNumber,

                        mime:
                            contentType
                            ||
                            "audio/mpeg",

                        base64:
                            audio.toString(
                                "base64"
                            ),

                        source:
                            url,
                    };

                }
                catch (
                    error
                ) {

                    lastError =
                        error;


                    console.warn(
                        "[QURAN AUDIO] SOURCE FAILED:",
                        url,
                        error
                    );

                }
                finally {

                    clearTimeout(
                        timeout
                    );
                }
            }


            throw new Error(
                "Quran recitation download failed from all sources. "
                +
                String(
                    lastError
                    ??
                    ""
                )
            );
        }
    );

    /* SPECTRA_QURAN_AUDIO_IPC_R2_END */

    ipcMain.handle(
        "spectra-ai:synthesize-bangla",
        async (
            _event,
            input
        ) => {

            requireUser();


            return await SpectraTTSService
                .synthesizeBangla(
                    input
                    ??
                    {}
                );
        }
    );
}
