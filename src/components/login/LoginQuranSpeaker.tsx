import React, { useRef, useState } from "react";

interface LoginQuranSpeakerProps {
  globalAyah?: number;
  banglaMeaning?: string;
}

const LoginQuranSpeaker: React.FC<LoginQuranSpeakerProps> = ({
  globalAyah = 1,
  banglaMeaning = "",
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [status, setStatus] = useState<
    "PLAY" | "LOADING" | "ARABIC" | "বাংলা" | "ERROR"
  >("PLAY");

  const stopAll = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    window.speechSynthesis.cancel();
    setStatus("PLAY");
  };


  const speakBangla = () => {
    if (!banglaMeaning) {
      setStatus("PLAY");
      return;
    }

    const speech = new SpeechSynthesisUtterance(banglaMeaning);
    speech.lang = "bn-BD";
    speech.rate = 0.9;

    speech.onend = () => {
      setStatus("PLAY");
    };

    speech.onerror = () => {
      setStatus("PLAY");
    };

    window.speechSynthesis.speak(speech);
  };


  const playArabic = async () => {

    setStatus("LOADING");

    const sources = [
      `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalAyah}.mp3`,
      `https://everyayah.com/data/Alafasy_128kbps/${globalAyah}.mp3`,
      `https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/${globalAyah}.mp3`
    ];


    for (const url of sources) {

      try {

        const audio = new Audio(url);

        audioRef.current = audio;

        await audio.play();

        setStatus("ARABIC");


        audio.onended = () => {
          setStatus("বাংলা");
          speakBangla();
        };


        return;

      } catch (error) {

        console.log("Audio failed:", url, error);

      }
    }


    // Arabic fallback TTS

    try {

      const speech =
        new SpeechSynthesisUtterance("بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ");

      speech.lang = "ar-SA";

      speech.onend = () => {
        setStatus("বাংলা");
        speakBangla();
      };

      window.speechSynthesis.speak(speech);


    } catch (error) {

      setStatus("ERROR");

    }

  };


  const handleClick = () => {

    if (
      status === "ARABIC" ||
      status === "বাংলা"
    ) {
      stopAll();
      return;
    }

    playArabic();

  };


  return (
    <button
      onClick={handleClick}
      className="login-quran-audio-button"
    >
      {status === "ERROR"
        ? "Audio Error"
        : status}
    </button>
  );
};


export default LoginQuranSpeaker;
