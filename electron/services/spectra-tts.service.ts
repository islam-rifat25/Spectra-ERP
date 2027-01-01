/* ============================================================
   SPECTRA NOVA V7.4.6
   ONLINE BANGLA NEURAL TTS WITH LOCAL FALLBACK
============================================================ */

import {
    randomUUID,
} from "crypto";

import {
    promises as fs,
} from "fs";

import {
    tmpdir,
} from "os";

import path
    from "path";


type EdgeTTSInstance = {
    ttsPromise: (
        text: string,
        outputPath: string
    ) => Promise<void>;
};


type EdgeTTSConstructor = new (
    options: {
        voice: string;
        lang: string;
        outputFormat: string;
        pitch: string;
        rate: string;
        volume: string;
        timeout: number;
    }
) => EdgeTTSInstance;


const {
    EdgeTTS,
} = require(
    "node-edge-tts"
) as {
    EdgeTTS: EdgeTTSConstructor;
};


function safeSpeechText(
    value: unknown
): string {

    return String(
        value
        ??
        ""
    )
        .replace(
            /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
            " "
        )
        .replace(
            /\s+/g,
            " "
        )
        .trim()
        .slice(
            0,
            1600
        )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        );
}


export class SpectraTTSService {

    static async synthesizeBangla(
        input: any
    ) {

        const text =
            safeSpeechText(
                input?.text
            );


        if (!text) {
            throw new Error(
                "Speech text is required."
            );
        }


        const filePath =
            path.join(
                tmpdir(),
                `spectra-nova-bangla-${randomUUID()}.mp3`
            );


        const tts =
            new EdgeTTS({
                voice:
                    "bn-BD-NabanitaNeural",

                lang:
                    "bn-BD",

                outputFormat:
                    "audio-24khz-96kbitrate-mono-mp3",

                pitch:
                    "+12Hz",

                rate:
                    "-2%",

                volume:
                    "+0%",

                timeout:
                    18000,
            });


        try {
            await tts.ttsPromise(
                text,
                filePath
            );


            const audio =
                await fs.readFile(
                    filePath
                );


            if (!audio.length) {
                throw new Error(
                    "Bangla TTS returned empty audio."
                );
            }


            return {
                success:
                    true,

                mime:
                    "audio/mpeg",

                audio_base64:
                    audio.toString(
                        "base64"
                    ),

                locale:
                    "bn-BD",

                voice:
                    "bn-BD-NabanitaNeural",

                online:
                    true,
            };
        }
        finally {
            await fs.unlink(
                filePath
            ).catch(
                () => undefined
            );
        }
    }
}
