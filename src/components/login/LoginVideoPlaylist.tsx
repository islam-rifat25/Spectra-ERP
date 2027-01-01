/* SPECTRA LOGIN VIDEO AUDIO CONTROL V4 */

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
} from "react";

import {
    createPortal,
} from "react-dom";

import loginVideo01 from "../../assets/login-videos/login-bg-01.mp4";
import loginVideo02 from "../../assets/login-videos/login-bg-02.mp4";
import loginVideo03 from "../../assets/login-videos/login-bg-03.mp4";
import loginVideo04 from "../../assets/login-videos/login-bg-04.mp4";
import loginVideo05 from "../../assets/login-videos/login-bg-05.mp4";
import loginVideo06 from "../../assets/login-videos/login-bg-06.mp4";
import loginVideo07 from "../../assets/login-videos/login-bg-07.mp4";
import loginVideo08 from "../../assets/login-videos/login-bg-08.mp4";



const loginVideos = [
    loginVideo01,
    loginVideo02,
    loginVideo03,
    loginVideo04,
    loginVideo05,
    loginVideo06,
    loginVideo07,
    loginVideo08,

];


const CROSS_FADE_MS =
    850;


const DEFAULT_VOLUME =
    0.35;


export default function LoginVideoPlaylist() {

    const videoARef =
        useRef<HTMLVideoElement | null>(
            null
        );


    const videoBRef =
        useRef<HTMLVideoElement | null>(
            null
        );


    const currentIndexRef =
        useRef<number>(
            0
        );


    const activeLayerRef =
        useRef<0 | 1>(
            0
        );


    const switchingRef =
        useRef<boolean>(
            false
        );


    const soundEnabledRef =
        useRef<boolean>(
            false
        );


    const volumeRef =
        useRef<number>(
            DEFAULT_VOLUME
        );


    const [
        activeLayer,
        setActiveLayer,
    ] =
        useState<0 | 1>(
            0
        );


    const [
        soundEnabled,
        setSoundEnabled,
    ] =
        useState<boolean>(
            false
        );


    const [
        volume,
        setVolume,
    ] =
        useState<number>(
            DEFAULT_VOLUME
        );


    const applyAudio =
        useCallback(
            (
                video:
                    HTMLVideoElement | null
            ) => {

                if (!video) {

                    return;
                }


                if (
                    soundEnabledRef.current
                ) {

                    video.muted =
                        false;

                    video.volume =
                        Math.max(
                            0,
                            Math.min(
                                1,
                                volumeRef.current
                            )
                        );
                }
                else {

                    video.muted =
                        true;

                    video.volume =
                        0;
                }

            },
            []
        );


    const syncAudioToAllVideos =
        useCallback(
            () => {

                applyAudio(
                    videoARef.current
                );

                applyAudio(
                    videoBRef.current
                );

            },
            [
                applyAudio,
            ]
        );


    const startVideo =
        useCallback(
            async (
                video:
                    HTMLVideoElement,

                source:
                    string,

                startSilent:
                    boolean = false
            ) => {

                video.src =
                    source;

                video.currentTime =
                    0;


                if (
                    soundEnabledRef.current
                ) {

                    video.muted =
                        false;

                    video.volume =
                        startSilent
                            ? 0
                            : volumeRef.current;
                }
                else {

                    video.muted =
                        true;

                    video.volume =
                        0;
                }


                video.load();


                try {

                    await video.play();

                }
                catch {

                    /*
                     * Login remains fully usable if a media
                     * playback request is rejected.
                     */
                }

            },
            []
        );


    const advance =
        useCallback(
            async () => {

                if (
                    switchingRef.current
                    ||
                    loginVideos.length <
                        2
                ) {

                    return;
                }


                switchingRef.current =
                    true;


                const outgoingLayer =
                    activeLayerRef.current;


                const incomingLayer:
                    0 | 1 =
                    outgoingLayer ===
                    0
                        ? 1
                        : 0;


                const outgoing =
                    outgoingLayer ===
                    0
                        ? videoARef.current
                        : videoBRef.current;


                const incoming =
                    incomingLayer ===
                    0
                        ? videoARef.current
                        : videoBRef.current;


                if (!incoming) {

                    switchingRef.current =
                        false;

                    return;
                }


                const nextIndex =
                    (
                        currentIndexRef.current +
                        1
                    )
                    %
                    loginVideos.length;


                await startVideo(
                    incoming,
                    loginVideos[
                        nextIndex
                    ],
                    soundEnabledRef.current
                );


                currentIndexRef.current =
                    nextIndex;


                activeLayerRef.current =
                    incomingLayer;


                setActiveLayer(
                    incomingLayer
                );


                if (
                    soundEnabledRef.current
                ) {

                    const targetVolume =
                        volumeRef.current;


                    if (outgoing) {

                        outgoing.muted =
                            false;

                        outgoing.volume =
                            targetVolume;
                    }


                    incoming.muted =
                        false;

                    incoming.volume =
                        0;


                    const fadeStart =
                        performance.now();


                    const fadeAudio =
                        (
                            now:
                                number
                        ) => {

                            const progress =
                                Math.min(
                                    1,
                                    (
                                        now -
                                        fadeStart
                                    )
                                    /
                                    CROSS_FADE_MS
                                );


                            incoming.volume =
                                targetVolume *
                                progress;


                            if (outgoing) {

                                outgoing.volume =
                                    targetVolume *
                                    (
                                        1 -
                                        progress
                                    );
                            }


                            if (
                                progress <
                                1
                            ) {

                                window.requestAnimationFrame(
                                    fadeAudio
                                );
                            }
                        };


                    window.requestAnimationFrame(
                        fadeAudio
                    );
                }


                window.setTimeout(
                    () => {

                        if (outgoing) {

                            outgoing.pause();

                            outgoing.volume =
                                0;
                        }


                        applyAudio(
                            incoming
                        );


                        switchingRef.current =
                            false;

                    },
                    CROSS_FADE_MS
                );

            },
            [
                applyAudio,
                startVideo,
            ]
        );


    const toggleSound =
        useCallback(
            () => {

                const next =
                    !soundEnabledRef.current;


                soundEnabledRef.current =
                    next;


                setSoundEnabled(
                    next
                );


                syncAudioToAllVideos();


                if (next) {

                    const activeVideo =
                        activeLayerRef.current ===
                        0
                            ? videoARef.current
                            : videoBRef.current;


                    if (activeVideo) {

                        activeVideo.muted =
                            false;

                        activeVideo.volume =
                            volumeRef.current;


                        void activeVideo
                            .play()
                            .catch(
                                () => {

                                    soundEnabledRef.current =
                                        false;

                                    setSoundEnabled(
                                        false
                                    );

                                    syncAudioToAllVideos();
                                }
                            );
                    }
                }

            },
            [
                syncAudioToAllVideos,
            ]
        );


    const handleVolumeChange =
        useCallback(
            (
                event:
                    ChangeEvent<HTMLInputElement>
            ) => {

                const next =
                    Math.max(
                        0,
                        Math.min(
                            1,
                            Number(
                                event.target.value
                            )
                            /
                            100
                        )
                    );


                volumeRef.current =
                    next;


                setVolume(
                    next
                );


                if (
                    next ===
                    0
                ) {

                    soundEnabledRef.current =
                        false;

                    setSoundEnabled(
                        false
                    );
                }
                else if (
                    !soundEnabledRef.current
                ) {

                    soundEnabledRef.current =
                        true;

                    setSoundEnabled(
                        true
                    );
                }


                syncAudioToAllVideos();

            },
            [
                syncAudioToAllVideos,
            ]
        );


    useEffect(
        () => {

            const first =
                videoARef.current;


            if (!first) {

                return;
            }


            /*
             * Disable the old V2 single-video player if it
             * is still present in LoginLayout.
             */

            const legacyVideos =
                document.querySelectorAll<HTMLVideoElement>(
                    ".spectra-login-background-video-v2"
                );


            legacyVideos.forEach(
                (
                    legacyVideo
                ) => {

                    legacyVideo.muted =
                        true;

                    legacyVideo.volume =
                        0;

                    legacyVideo.pause();
                }
            );


            soundEnabledRef.current =
                false;


            volumeRef.current =
                DEFAULT_VOLUME;


            void startVideo(
                first,
                loginVideos[0],
                true
            );


            return () => {

                videoARef.current
                    ?.pause();

                videoBRef.current
                    ?.pause();
            };

        },
        [
            startVideo,
        ]
    );


    const audioControl = (

        <div
            className="spectra-login-audio-control-v4"
        >

            <button
                type="button"
                className={
                    soundEnabled
                        ? "spectra-login-audio-button-v4 spectra-login-audio-button-on-v4"
                        : "spectra-login-audio-button-v4"
                }
                onClick={
                    toggleSound
                }
                aria-pressed={
                    soundEnabled
                }
                aria-label={
                    soundEnabled
                        ? "Mute login background audio"
                        : "Enable login background audio"
                }
            >

                <span
                    className="spectra-login-audio-icon-v4"
                    aria-hidden="true"
                >
                    {
                        soundEnabled
                            ? (
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path
                                        d="M4 9V15H8L13 19V5L8 9H4Z"
                                        fill="currentColor"
                                    />
                                    <path
                                        d="M16 8.5C17.5 10.2 17.5 13.8 16 15.5"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                    />
                                    <path
                                        d="M18.5 6.5C21 9.5 21 14.5 18.5 17.5"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            )
                            : (
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <path
                                        d="M4 9V15H8L13 19V5L8 9H4Z"
                                        fill="currentColor"
                                    />
                                    <path
                                        d="M16.5 9L21 15"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                    />
                                    <path
                                        d="M21 9L16.5 15"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            )
                    }
                </span>

                <span>
                    {
                        soundEnabled
                            ? "AUDIO"
                            : "MUTED"
                    }
                </span>

            </button>


            <div className="spectra-login-volume-wrap-v4">

                <input
                    className="spectra-login-volume-v4"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={soundEnabled ? Math.round(volume * 100) : 0}
                    onChange={
                        handleVolumeChange
                    }
                    aria-label="Login background video volume"
                />

                <span className="spectra-login-volume-value-v4">
                    {
                        soundEnabled
                            ? Math.round(
                                volume *
                                100
                            ) + "%"
                            : "0%"
                    }
                </span>

            </div>

        </div>
    );


    return (

        <>

            <div
                className="spectra-login-video-playlist-v4"
            >

                <video
                    ref={videoARef}
                    className={
                        activeLayer ===
                        0
                            ? "spectra-login-playlist-video-v4 spectra-login-playlist-video-active-v4"
                            : "spectra-login-playlist-video-v4"
                    }
                    muted={
                        !soundEnabled
                    }
                    playsInline
                    preload="auto"
                    controls={false}
                    disablePictureInPicture
                    onEnded={
                        advance
                    }
                    aria-hidden="true"
                />


                <video
                    ref={videoBRef}
                    className={
                        activeLayer ===
                        1
                            ? "spectra-login-playlist-video-v4 spectra-login-playlist-video-active-v4"
                            : "spectra-login-playlist-video-v4"
                    }
                    muted={
                        !soundEnabled
                    }
                    playsInline
                    preload="auto"
                    controls={false}
                    disablePictureInPicture
                    onEnded={
                        advance
                    }
                    aria-hidden="true"
                />


                <div
                    className="spectra-login-playlist-overlay-v4"
                    aria-hidden="true"
                />

            </div>


            {
                createPortal(
                    audioControl,
                    document.body
                )
            }

        </>
    );
}