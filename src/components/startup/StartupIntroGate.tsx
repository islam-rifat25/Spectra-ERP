import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from "react";

import startupVideo
    from "../../assets/video/spectra-startup-intro.mp4";

import "../../styles/startup-intro.css";


interface StartupIntroGateProps {
    children: ReactNode;
}


/*
 * SPECTRA STARTUP INTRO VIDEO V1
 *
 * Module-level completion state prevents the intro from
 * unexpectedly replaying during normal React re-renders.
 */
let startupIntroCompleted = false;


export default function StartupIntroGate({
    children,
}: StartupIntroGateProps) {

    const videoRef =
        useRef<HTMLVideoElement | null>(
            null
        );


    const [
        introComplete,
        setIntroComplete,
    ] = useState<boolean>(
        startupIntroCompleted
    );


    const finishIntro =
        useCallback(
            () => {

                startupIntroCompleted =
                    true;

                setIntroComplete(
                    true
                );
            },
            []
        );


    useEffect(
        () => {

            if (introComplete) {
                return;
            }


            const video =
                videoRef.current;


            if (video) {

                video.currentTime = 0;

                const playAttempt =
                    video.play();


                if (
                    playAttempt &&
                    typeof playAttempt.catch ===
                        "function"
                ) {

                    void playAttempt.catch(
                        () => {

                            /*
                             * Muted autoplay is the most
                             * reliable Chromium / Electron
                             * startup behavior.
                             */

                            video.muted =
                                true;

                            void video
                                .play()
                                .catch(
                                    () => {

                                        /*
                                         * If playback is
                                         * impossible, do not
                                         * trap the user.
                                         */

                                        finishIntro();
                                    }
                                );
                        }
                    );
                }
            }


            /*
             * Safety fallback only.
             * Normal transition happens from onEnded.
             */
            const safetyTimer =
                window.setTimeout(
                    () => {

                        finishIntro();
                    },
                    30000
                );


            return () => {

                window.clearTimeout(
                    safetyTimer
                );
            };

        },
        [
            finishIntro,
            introComplete,
        ]
    );


    if (introComplete) {

        return (
            <>
                {children}
            </>
        );
    }


    return (

        <div
            className="spectra-startup-intro"
            aria-label="Spectra ERP startup intro"
        >

            <video
                ref={videoRef}
                className="spectra-startup-intro-video"
                src={startupVideo}
                autoPlay
                muted
                playsInline
                preload="auto"
                controls={false}
                disablePictureInPicture
                onEnded={finishIntro}
                onError={finishIntro}
            />

        </div>
    );
}