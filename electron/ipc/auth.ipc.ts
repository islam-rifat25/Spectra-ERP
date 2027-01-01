import {
    ipcMain,
} from "electron";

import {
    AuthService,
} from "../services/auth.service";


let authService:
    AuthService | null = null;


export function getAuthServiceInstance():
    AuthService {

    if (!authService) {

        authService =
            new AuthService();
    }


    return authService;
}


export function registerAuthIPC():
    void {

    const service =
        getAuthServiceInstance();


    ipcMain.handle(
        "auth:login",
        async (
            _event,
            credentials
        ) => {

            return service
                .login(credentials);
        }
    );


    ipcMain.handle(
        "auth:signup",
        async (
            _event,
            payload
        ) => {

            return service
                .signup(payload);
        }
    );



    /* SPECTRA_LOGIN_QURAN_MEDIA_AUTH_V1_START */

    /*
     * Safe pre-login Quran media endpoint.
     *
     * It accepts only:
     * - a validated Quran ayah number, OR
     * - Bangla text with strict length limits.
     *
     * No arbitrary URL or filesystem path is accepted.
     */
    ipcMain.handle(
        "auth:quranMedia",
        async (
            _event,
            input:
                any
        ) => {

            const mode =
                String(
                    input?.mode
                    ??
                    ""
                )
                    .trim()
                    .toLowerCase();


            /* =================================================
               ARABIC QURAN RECITATION
            ================================================= */

            if (
                mode ===
                "arabic"
            ) {

                const globalAyahNumber =
                    Math.trunc(
                        Number(
                            input
                                ?.globalAyahNumber
                        )
                    );


                const surahNumber =
                    Math.trunc(
                        Number(
                            input
                                ?.surah
                        )
                    );


                const ayahNumber =
                    Math.trunc(
                        Number(
                            input
                                ?.ayah
                        )
                    );


                if (
                    !Number.isFinite(
                        globalAyahNumber
                    )
                    ||
                    globalAyahNumber <
                        1
                    ||
                    globalAyahNumber >
                        6236
                ) {

                    throw new Error(
                        "Invalid Quran ayah number."
                    );
                }


                const sources:
                    string[] =
                        [];


                /*
                 * Al Quran Cloud global-ayath source.
                 */
                sources.push(
                    "https://cdn.islamic.network/quran/audio/128/ar.alafasy/"
                    +
                    globalAyahNumber
                    +
                    ".mp3"
                );


                /*
                 * EveryAyah fallback.
                 */
                if (
                    surahNumber >=
                        1
                    &&
                    surahNumber <=
                        114
                    &&
                    ayahNumber >=
                        1
                    &&
                    ayahNumber <=
                        286
                ) {

                    const surahCode =
                        String(
                            surahNumber
                        )
                            .padStart(
                                3,
                                "0"
                            );


                    const ayahCode =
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
                        surahCode
                        +
                        ayahCode
                        +
                        ".mp3"
                    );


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
                }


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
                            15000
                        );


                    try {

                        console.log(
                            "[LOGIN QURAN MEDIA] Arabic try:",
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
                                response
                                    .headers
                                    .get(
                                        "content-type"
                                    )
                                ??
                                ""
                            )
                                .toLowerCase();


                        if (
                            contentType
                                .includes(
                                    "text/html"
                                )
                        ) {

                            throw new Error(
                                "Audio source returned HTML."
                            );
                        }


                        const buffer =
                            Buffer.from(
                                await response
                                    .arrayBuffer()
                            );


                        if (
                            buffer.length <
                                512
                        ) {

                            throw new Error(
                                "Arabic audio response was empty."
                            );
                        }


                        if (
                            buffer.length >
                                15 *
                                1024 *
                                1024
                        ) {

                            throw new Error(
                                "Arabic audio response was too large."
                            );
                        }


                        console.log(
                            "[LOGIN QURAN MEDIA] Arabic success:",
                            buffer.length,
                            "bytes"
                        );


                        return {
                            ok:
                                true,

                            mode:
                                "arabic",

                            mime:
                                contentType
                                ||
                                "audio/mpeg",

                            base64:
                                buffer
                                    .toString(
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
                            "[LOGIN QURAN MEDIA] Arabic source failed:",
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
                    "Arabic Quran audio failed from all sources. "
                    +
                    String(
                        lastError
                        ??
                        ""
                    )
                );
            }


            /* =================================================
               BANGLA MEANING
               Microsoft neural Bangla voice
            ================================================= */

            if (
                mode ===
                "bangla"
            ) {

                const text =
                    String(
                        input?.text
                        ??
                        ""
                    )
                        .replace(
                            /\s+/g,
                            " "
                        )
                        .trim();


                if (
                    text.length <
                        2
                    ||
                    text.length >
                        1200
                ) {

                    throw new Error(
                        "Invalid Bangla speech text."
                    );
                }


                if (
                    !/[\u0980-\u09FF]/
                        .test(
                            text
                        )
                ) {

                    throw new Error(
                        "Bangla text was expected."
                    );
                }


                const edgeModule:
                    any =
                        await import(
                            "node-edge-tts"
                        );


                const fsModule =
                    await import(
                        "node:fs/promises"
                    );


                const osModule =
                    await import(
                        "node:os"
                    );


                const pathModule =
                    await import(
                        "node:path"
                    );


                const EdgeTTSClass:
                    any =
                        edgeModule
                            .EdgeTTS;


                if (
                    typeof EdgeTTSClass !==
                    "function"
                ) {

                    throw new Error(
                        "node-edge-tts EdgeTTS class unavailable."
                    );
                }


                const outputPath =
                    pathModule.join(
                        osModule.tmpdir(),
                        "spectra-login-quran-bn-"
                        +
                        Date.now()
                        +
                        "-"
                        +
                        Math.random()
                            .toString(
                                36
                            )
                            .slice(
                                2
                            )
                        +
                        ".mp3"
                    );


                try {

                    const tts =
                        new EdgeTTSClass({
                            voice:
                                "bn-BD-NabanitaNeural",

                            lang:
                                "bn-BD",

                            outputFormat:
                                "audio-24khz-48kbitrate-mono-mp3",

                            timeout:
                                18000,
                        });


                    console.log(
                        "[LOGIN QURAN MEDIA] Bangla TTS start"
                    );


                    await tts
                        .ttsPromise(
                            text,
                            outputPath
                        );


                    const audio =
                        await fsModule
                            .readFile(
                                outputPath
                            );


                    if (
                        audio.length <
                        512
                    ) {

                        throw new Error(
                            "Bangla TTS returned empty audio."
                        );
                    }


                    if (
                        audio.length >
                        15 *
                        1024 *
                        1024
                    ) {

                        throw new Error(
                            "Bangla TTS audio was too large."
                        );
                    }


                    console.log(
                        "[LOGIN QURAN MEDIA] Bangla TTS success:",
                        audio.length,
                        "bytes"
                    );


                    return {
                        ok:
                            true,

                        mode:
                            "bangla",

                        mime:
                            "audio/mpeg",

                        base64:
                            audio
                                .toString(
                                    "base64"
                                ),
                    };

                }
                finally {

                    try {

                        await fsModule
                            .unlink(
                                outputPath
                            );

                    }
                    catch {

                        // Temporary file may already be absent.
                    }
                }
            }


            throw new Error(
                "Unsupported Quran media mode."
            );
        }
    );

    /* SPECTRA_LOGIN_QURAN_MEDIA_AUTH_V1_END */

    ipcMain.handle(
        "auth:logout",
        async () => {

            return service
                .logout();
        }
    );


    ipcMain.handle(
        "auth:currentUser",
        async () => {

            return service
                .currentUser();
        }
    );


    ipcMain.handle(
        "auth:verifySession",
        async () => {

            return service
                .verifySession();
        }
    );


    ipcMain.handle(
        "auth:pendingSignups",
        async () => {

            return service
                .pendingSignups();
        }
    );


    ipcMain.handle(
        "auth:approvalCount",
        async () => {

            return service
                .approvalCount();
        }
    );


    ipcMain.handle(
        "auth:assignableRoles",
        async () => {

            return service
                .assignableRoles();
        }
    );


    ipcMain.handle(
        "auth:approveSignup",
        async (
            _event,
            payload
        ) => {

            return service
                .approveSignup(
                    payload
                );
        }
    );


    ipcMain.handle(
        "auth:rejectSignup",
        async (
            _event,
            payload
        ) => {

            return service
                .rejectSignup(
                    payload
                );
        }
    );


    ipcMain.handle(
        "auth:changePassword",
        async (
            _event,
            payload
        ) => {

            return service
                .changePassword(
                    payload
                );
        }
    );
}

/*
 * SPECTRA PRAYER DUTY AUTH ACCESSOR
 */
export function getCurrentAuthenticatedUser():
    any | null {

    return authService
        ?.currentUser()
        ??
        null;
}


/* ===========================================================
   SHARED AUTHENTICATED USER ACCESS

   Allows other main-process IPC modules to use the SAME
   AuthService instance instead of trusting renderer user IDs.
=========================================================== */

export function getAuthenticatedUser() {

    return authService
        ?.currentUser()
        ??
        null;
}

