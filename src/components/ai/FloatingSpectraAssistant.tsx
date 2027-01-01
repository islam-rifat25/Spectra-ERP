"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import { useAuth } from "../../auth/AuthContext";
import "../../styles/spectra-ai-floating.css";
import "../../styles/spectra-ai-modes.css";

export const SPECTRA_NOVA_SYSTEM_PROMPT = `
তোমার নাম Spectra Nova। তুমি friendly, intelligent, fast and dependable
dual-mode AI assistant।

Spectra ERP mode-এ শুধু authenticated, permission-appropriate এবং verified
read-only ERP data ব্যবহার করবে। Global mode-এ কোনো ERP snapshot না নিয়ে
সাধারণ জ্ঞান, লেখা, শেখা, পরিকল্পনা, coding, business ও দৈনন্দিন প্রশ্নের
উত্তর দেবে। সাধারণভাবে বাংলায় উত্তর দেবে; সর্বশেষ প্রশ্ন স্পষ্টভাবে English
হলে English-এ উত্তর দেবে। কোনো তথ্য, source, record বা action কল্পনা করবে না।
`.trim();

type AssistantState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "success"
  | "error";

type AssistantMode = "erp" | "global";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

type PrayerSchedule = {
  date: string;
  city: string;
  country: string;
  timings: Record<PrayerName, string>;
  adhan_enabled?: boolean;
  warning?: string;
};

type DatabaseBirthday = {
  id: number;
  name: string;
  source: "Employee" | "Partner";
  is_current_user: boolean;
};

type DatabaseBirthdayResponse = {
  success: boolean;
  date: string;
  birthdays: DatabaseBirthday[];
};

type HolidayEvent = {
  name: string;
  greeting: string;
  flagDay?: boolean;
  respectful?: boolean;
};

type RecognitionResultLike = {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
};

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionResultLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type RecognitionConstructor = new () => RecognitionLike;

const PRAYER_NAMES_BN: Record<PrayerName, string> = {
  Fajr: "ফজর",
  Dhuhr: "যোহর",
  Asr: "আসর",
  Maghrib: "মাগরিব",
  Isha: "এশা",
};

const HOLIDAYS_2026: Record<string, HolidayEvent> = {
  "2026-02-04": {
    name: "Shab-e-Barat",
    greeting: "পবিত্র শবে বরাতের শুভেচ্ছা। আল্লাহ আমাদের ক্ষমা ও কল্যাণ দান করুন।",
    respectful: true,
  },
  "2026-02-21": {
    name: "Language Martyrs' Day",
    greeting: "মহান শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবসে ভাষাশহীদদের প্রতি গভীর শ্রদ্ধা।",
    flagDay: true,
    respectful: true,
  },
  "2026-03-17": {
    name: "Shab-e-Qadr",
    greeting: "পবিত্র শবে কদরের শুভেচ্ছা। আপনার ইবাদত ও দোয়া কবুল হোক।",
    respectful: true,
  },
  "2026-03-20": {
    name: "Jumatul Bida",
    greeting: "পবিত্র জুমাতুল বিদার শুভেচ্ছা।",
    respectful: true,
  },
  "2026-03-21": {
    name: "Eid-ul-Fitr",
    greeting: "ঈদ মোবারক! আপনার ও আপনার পরিবারের জীবন আনন্দ, শান্তি ও সমৃদ্ধিতে ভরে উঠুক।",
  },
  "2026-03-26": {
    name: "Independence and National Day",
    greeting: "মহান স্বাধীনতা ও জাতীয় দিবসের শুভেচ্ছা। মুক্তিযুদ্ধের শহীদদের প্রতি গভীর শ্রদ্ধা।",
    flagDay: true,
  },
  "2026-04-14": {
    name: "Bangla New Year",
    greeting: "শুভ নববর্ষ! নতুন বাংলা বছর আপনার ব্যবসা ও জীবনে সাফল্য বয়ে আনুক।",
  },
  "2026-05-01": {
    name: "May Day and Buddha Purnima",
    greeting: "মহান মে দিবস ও বুদ্ধ পূর্ণিমার আন্তরিক শুভেচ্ছা।",
  },
  "2026-05-28": {
    name: "Eid-ul-Adha",
    greeting: "ঈদুল আজহার শুভেচ্ছা—ঈদ মোবারক! ত্যাগের মহিমায় জীবন সুন্দর হোক।",
  },
  "2026-06-26": {
    name: "Ashura",
    greeting: "পবিত্র আশুরার শিক্ষা আমাদের সত্য, ন্যায় ও ধৈর্যের পথে পরিচালিত করুক।",
    respectful: true,
  },
  "2026-08-05": {
    name: "July Mass Uprising Day",
    greeting: "জুলাই গণঅভ্যুত্থান দিবসে শহীদ ও সংগ্রামীদের প্রতি গভীর শ্রদ্ধা।",
    flagDay: true,
    respectful: true,
  },
  "2026-08-26": {
    name: "Eid-e-Miladunnabi",
    greeting: "পবিত্র ঈদে মিলাদুন্নবী উপলক্ষে আন্তরিক শুভেচ্ছা।",
    respectful: true,
  },
  "2026-09-04": {
    name: "Janmashtami",
    greeting: "শুভ জন্মাষ্টমী! আনন্দ, শান্তি ও সম্প্রীতির শুভেচ্ছা।",
  },
  "2026-10-20": {
    name: "Durga Puja Mahanabami",
    greeting: "শারদীয় দুর্গাপূজার মহানবমীর আন্তরিক শুভেচ্ছা।",
  },
  "2026-10-21": {
    name: "Durga Puja Bijoya Dashami",
    greeting: "শুভ বিজয়া দশমী! আনন্দ, শান্তি ও সম্প্রীতির শুভেচ্ছা।",
  },
  "2026-12-16": {
    name: "Victory Day",
    greeting: "মহান বিজয় দিবসের শুভেচ্ছা। বীর মুক্তিযোদ্ধা ও শহীদদের প্রতি গভীর শ্রদ্ধা।",
    flagDay: true,
  },
  "2026-12-25": {
    name: "Christmas Day",
    greeting: "শুভ বড়দিন! আনন্দ, ভালোবাসা ও শান্তির শুভেচ্ছা।",
  },
};

const RECURRING_EVENTS: Record<string, HolidayEvent> = {
  "02-21": HOLIDAYS_2026["2026-02-21"],
  "03-26": HOLIDAYS_2026["2026-03-26"],
  "04-14": HOLIDAYS_2026["2026-04-14"],
  "05-01": {
    name: "May Day",
    greeting: "মহান মে দিবসের শুভেচ্ছা। সকল শ্রমজীবী মানুষের প্রতি সম্মান।",
  },
  "08-05": HOLIDAYS_2026["2026-08-05"],
  "12-16": HOLIDAYS_2026["2026-12-16"],
  "12-25": HOLIDAYS_2026["2026-12-25"],
};

const pad = (value: number) => String(value).padStart(2, "0");

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const monthDayKey = (date: Date) =>
  `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const getHoliday = (date: Date): HolidayEvent | null =>
  HOLIDAYS_2026[dateKey(date)] ?? RECURRING_EVENTS[monthDayKey(date)] ?? null;

const createMessage = (
  role: ChatMessage["role"],
  content: string,
): ChatMessage => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  role,
  content,
});

const readBoolean = (key: string, fallback: boolean): boolean => {
  if (typeof window === "undefined") return fallback;
  const value = window.localStorage.getItem(key);
  return value === null ? fallback : value === "1";
};

const readAssistantMode = (): AssistantMode => {
  if (typeof window === "undefined") return "erp";
  return window.localStorage.getItem("spectra-nova-mode") === "global"
    ? "global"
    : "erp";
};

const timeGreeting = (date: Date): string => {
  const hour = date.getHours();
  if (hour < 5) return "শুভ রাত্রি";
  if (hour < 12) return "সুপ্রভাত";
  if (hour < 17) return "শুভ অপরাহ্ণ";
  if (hour < 21) return "শুভ সন্ধ্যা";
  return "শুভ রাত্রি";
};

/* SPECTRA_NOVA_NATURAL_TIME_AND_ERP_SPEECH_V1 */
const toBanglaDigits = (value: number): string =>
  String(value).replace(/\d/g, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)]);

const formatBanglaNaturalHour = (date: Date): string => {
  const hour24 = date.getHours();
  const hour12 = hour24 % 12 || 12;
  const period =
    hour24 >= 4 && hour24 < 6
      ? "ভোর"
      : hour24 >= 6 && hour24 < 12
        ? "সকাল"
        : hour24 >= 12 && hour24 < 16
          ? "দুপুর"
          : hour24 >= 16 && hour24 < 18
            ? "বিকেল"
            : hour24 >= 18 && hour24 < 20
              ? "সন্ধ্যা"
              : "রাত";

  return `এখন সময় ${period} ${toBanglaDigits(hour12)}টা।`;
};

const normalizeSpeechForVoice = (
  text: string,
  language: "bn-BD" | "en-US",
): string =>
  text.replace(
    /Spectra\s+ERP/gi,
    language === "bn-BD" ? "Spectra ই, আর, পি" : "Spectra E, R, P",
  );

const shouldReplyInEnglish = (text: string): boolean => {
  const englishLetters = text.match(/[A-Za-z]/g)?.length ?? 0;
  const banglaLetters = text.match(/[\u0980-\u09ff]/g)?.length ?? 0;

  return englishLetters >= 2 && englishLetters > banglaLetters;
};

const selectFemaleVoice = (
  language: "bn-BD" | "en-US",
  availableVoices: SpeechSynthesisVoice[],
) => {
  const prefix = language.slice(0, 2).toLowerCase();
  const voices = availableVoices.filter((voice) => {
    const locale = voice.lang.toLowerCase();
    const name = voice.name.toLowerCase();

    return (
      locale.startsWith(prefix) ||
      (prefix === "bn" && /bangla|bengali|nabanita|tanishaa/.test(name))
    );
  });

  if (!voices.length) return undefined;

  const femaleHints = [
    "female",
    "nabanita",
    "tanishaa",
    "basanti",
    "aria",
    "jenny",
    "zira",
    "samantha",
    "ava",
    "sonia",
    "natasha",
    "hazel",
    "susan",
    "victoria",
    "karen",
    "moira",
    "fiona",
  ];

  const maleHints = [
    "male",
    "pradeep",
    "ravi",
    "david",
    "mark",
    "guy",
  ];

  const score = (voice: SpeechSynthesisVoice) => {
    const name = voice.name.toLowerCase();
    const locale = voice.lang.toLowerCase();
    let value = locale === language.toLowerCase() ? 120 : 70;

    if (femaleHints.some((hint) => name.includes(hint))) value += 100;
    if (/natural|neural|online/.test(name)) value += 24;
    if (maleHints.some((hint) => name.includes(hint))) value -= 120;
    if (voice.localService) value += 4;

    return value;
  };

  return [...voices].sort((left, right) => score(right) - score(left))[0];
};

const waitForSpeechVoices = (timeoutMs = 1800) =>
  new Promise<SpeechSynthesisVoice[]>((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve([]);
      return;
    }

    const synth = window.speechSynthesis;
    const existing = synth.getVoices();
    if (existing.length) {
      resolve(existing);
      return;
    }

    let finished = false;
    let timer = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      synth.removeEventListener("voiceschanged", finish);
      window.clearTimeout(timer);
      resolve(synth.getVoices());
    };

    synth.addEventListener("voiceschanged", finish, { once: true });
    timer = window.setTimeout(finish, timeoutMs);
  });

export function FloatingSpectraAssistant() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantState, setAssistantState] =
    useState<AssistantState>("idle");
  const [assistantMode, setAssistantMode] =
    useState<AssistantMode>(readAssistantMode);
  const [input, setInput] = useState("");
  const [voiceEnabled, setVoiceEnabled] = useState(() =>
    readBoolean("spectra-nova-voice", true),
  );
  const [prayerEnabled, setPrayerEnabled] = useState(() =>
    readBoolean("spectra-nova-prayer-reminders", true),
  );
  const [hourlyEnabled, setHourlyEnabled] = useState(() =>
    readBoolean("spectra-nova-hourly-time", true),
  );
  const [clock, setClock] = useState(() => new Date());
  const [prayerSchedule, setPrayerSchedule] =
    useState<PrayerSchedule | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    createMessage(
      "assistant",
      "আমি Spectra Nova—Spectra ERP ও Global, দুই mode-এ আপনার AI assistant।",
    ),
  ]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const messageEndRef = useRef<HTMLDivElement | null>(null);
  const announcedRef = useRef<Set<string>>(new Set());
  const welcomedUserRef = useRef<number | string | null>(null);
  const onlineAudioRef = useRef<HTMLAudioElement | null>(null);
  const speechRequestRef = useRef(0);
  const voiceWarningRef = useRef(false);

  const currentDateKey = dateKey(clock);
  const todayEvent = useMemo(() => getHoliday(clock), [currentDateKey]);
  const displayName =
    user?.full_name?.trim() || user?.username?.trim() || "ব্যবহারকারী";

  const speak = useCallback(
    (text: string) => {
      if (
        !voiceEnabled ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        setAssistantState("idle");
        return;
      }

      const requestId = ++speechRequestRef.current;
      window.speechSynthesis.cancel();
      onlineAudioRef.current?.pause();
      onlineAudioRef.current = null;

      const language = /[\u0980-\u09ff]/.test(text) ? "bn-BD" : "en-US";
      const speechText = normalizeSpeechForVoice(text, language);
      setAssistantState("speaking");

      const playLocalVoice = async () => {
        const voices = await waitForSpeechVoices();
        if (speechRequestRef.current !== requestId) return;

        const preferredVoice = selectFemaleVoice(language, voices);

        if (language === "bn-BD" && !preferredVoice) {
          if (!voiceWarningRef.current) {
            voiceWarningRef.current = true;
            setMessages((current) => [
              ...current,
              createMessage(
                "assistant",
                "বাংলা neural voice চালু করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন—আমি English voice দিয়ে বাংলা ভুলভাবে পড়ব না।",
              ),
            ]);
            setIsOpen(true);
          }
          setAssistantState("idle");
          return;
        }

        const utterance = new SpeechSynthesisUtterance(speechText);
        utterance.lang = language;
        if (preferredVoice) utterance.voice = preferredVoice;
        utterance.rate = 0.95;
        utterance.pitch = 1.18;
        utterance.onend = () => {
          if (speechRequestRef.current === requestId) setAssistantState("idle");
        };
        utterance.onerror = () => {
          if (speechRequestRef.current === requestId) setAssistantState("idle");
        };

        window.speechSynthesis.speak(utterance);
      };

      const play = async () => {
        if (language === "bn-BD") {
          try {
            const api = (window as any).api?.ai;
            if (api?.synthesizeBangla) {
              const result = await api.synthesizeBangla({ text: speechText });
              if (speechRequestRef.current !== requestId) return;

              const audioBase64 = String(result?.audio_base64 ?? "");
              if (result?.success && audioBase64) {
                const mime = String(result?.mime || "audio/mpeg");
                const audio = new Audio(`data:${mime};base64,${audioBase64}`);
                onlineAudioRef.current = audio;
                voiceWarningRef.current = false;

                audio.onended = () => {
                  if (speechRequestRef.current === requestId) {
                    onlineAudioRef.current = null;
                    setAssistantState("idle");
                  }
                };
                audio.onerror = () => {
                  if (speechRequestRef.current === requestId) {
                    onlineAudioRef.current = null;
                    void playLocalVoice();
                  }
                };

                await audio.play();
                return;
              }
            }
          } catch (error) {
            console.error("Spectra Nova online Bangla voice error:", error);
          }
        }

        await playLocalVoice();
      };

      void play();
    },
    [voiceEnabled],
  );

  const announce = useCallback(
    (
      content: string,
      options: { openPanel?: boolean; notify?: boolean; delay?: number } = {},
    ) => {
      setMessages((current) => [...current, createMessage("assistant", content)]);
      setAssistantState("success");

      if (options.openPanel) setIsOpen(true);

      if (
        options.notify &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        new Notification("Spectra Nova", { body: content });
      }

      window.setTimeout(() => speak(content), options.delay ?? 180);
    },
    [speak],
  );

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, assistantState]);

  useEffect(() => {
    window.localStorage.setItem("spectra-nova-voice", voiceEnabled ? "1" : "0");
  }, [voiceEnabled]);

  useEffect(() => {
    window.localStorage.setItem("spectra-nova-mode", assistantMode);
  }, [assistantMode]);

  useEffect(() => {
    window.localStorage.setItem(
      "spectra-nova-prayer-reminders",
      prayerEnabled ? "1" : "0",
    );
  }, [prayerEnabled]);

  useEffect(() => {
    window.localStorage.setItem(
      "spectra-nova-hourly-time",
      hourlyEnabled ? "1" : "0",
    );
  }, [hourlyEnabled]);

  useEffect(() => {
    if (!user) return;

    const welcomeKey = "spectra-nova-welcome:" + user.id;

    if (window.sessionStorage.getItem(welcomeKey)) return;

    window.sessionStorage.setItem(welcomeKey, "1");
    welcomedUserRef.current = user.id;
    const greeting = `${timeGreeting(new Date())}, ${displayName}! Spectra ERP-তে আপনাকে স্বাগতম। আজ কীভাবে সাহায্য করতে পারি?`;
    announce(greeting, { delay: 450 });
  }, [user?.id]);

  useEffect(() => {
    if (!user || !todayEvent) return;

    const key = `spectra-nova-holiday:${user.id}:${currentDateKey}`;
    if (window.sessionStorage.getItem(key)) return;

    window.sessionStorage.setItem(key, "1");
    announce(todayEvent.greeting, { notify: true, delay: 2600 });
  }, [user?.id, currentDateKey, todayEvent?.name]);

  useEffect(() => {
    if (!user) return;

    let active = true;

    const loadDatabaseBirthdays = async () => {
      try {
        const api = (window as any).api?.ai;
        if (!api?.birthdays) return;

        const result = (await api.birthdays()) as DatabaseBirthdayResponse;
        const birthdays = Array.isArray(result?.birthdays)
          ? result.birthdays
          : [];

        if (!active || !result?.success || !birthdays.length) return;

        const key = `spectra-nova-database-birthdays:${user.id}:${currentDateKey}`;
        if (window.sessionStorage.getItem(key)) return;
        window.sessionStorage.setItem(key, "1");

        const currentUserBirthday = birthdays.find(
          (person) => person.is_current_user,
        );
        const colleagues = birthdays.filter(
          (person) => !person.is_current_user,
        );

        const parts: string[] = [];

        if (currentUserBirthday) {
          parts.push(
            `শুভ জন্মদিন, ${currentUserBirthday.name}! আপনার জীবন আনন্দ, সুস্বাস্থ্য ও সাফল্যে ভরে উঠুক।`,
          );
        }

        if (colleagues.length) {
          const names = colleagues
            .map((person) => `${person.name} (${person.source})`)
            .join(", ");
          parts.push(`আজ ${names}-এর জন্মদিন। Spectra পরিবারের পক্ষ থেকে অনেক শুভেচ্ছা!`);
        }

        announce(parts.join("\n\n"), {
          notify: true,
          delay: todayEvent ? 5200 : 2600,
        });
      } catch (error) {
        console.error("Spectra Nova database birthday error:", error);
      }
    };

    void loadDatabaseBirthdays();

    return () => {
      active = false;
    };
  }, [user?.id, currentDateKey]);

  useEffect(() => {
    if (!prayerEnabled) {
      setPrayerSchedule(null);
      return;
    }

    let active = true;

    const loadPrayerSchedule = async () => {
      try {
        const api = (window as any).api?.prayerDuty;
        if (!api?.today) return;
        const result = (await api.today()) as PrayerSchedule;
        if (active && result?.date && result?.timings) {
          setPrayerSchedule(result);
        }
      } catch (error) {
        console.error("Spectra Nova prayer schedule error:", error);
      }
    };

    void loadPrayerSchedule();
    const timer = window.setInterval(() => void loadPrayerSchedule(), 600000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [prayerEnabled, currentDateKey]);

  useEffect(() => {
    if (
      !prayerEnabled ||
      !prayerSchedule ||
      prayerSchedule.adhan_enabled === false ||
      prayerSchedule.date !== currentDateKey
    ) {
      return;
    }

    const entries = Object.entries(prayerSchedule.timings) as Array<
      [PrayerName, string]
    >;

    for (const [prayer, prayerTime] of entries) {
      const match = prayerTime.match(/^(\d{1,2}):(\d{2})/);
      if (!match) continue;

      const target = new Date(clock);
      target.setHours(Number(match[1]), Number(match[2]), 0, 0);
      const difference = Math.floor((clock.getTime() - target.getTime()) / 60000);

      if (![0, 5, 10].includes(difference)) continue;

      const key = `${currentDateKey}:prayer:${prayer}:${difference}`;
      if (announcedRef.current.has(key)) continue;
      announcedRef.current.add(key);

      const prayerName = PRAYER_NAMES_BN[prayer];
      const content =
        difference === 0
          ? `${prayerName} নামাজের সময় হয়েছে। অনুগ্রহ করে নামাজের প্রস্তুতি নিন।`
          : `${prayerName} নামাজের সময় হয়েছে ${difference} মিনিট আগে—এটি গুরুত্বপূর্ণ রিমাইন্ডার।`;

      announce(content, {
        openPanel: true,
        notify: true,
        delay: 240,
      });
      break;
    }
  }, [clock, prayerSchedule, prayerEnabled, currentDateKey]);

  useEffect(() => {
    if (!hourlyEnabled || clock.getMinutes() !== 0) {
      return;
    }

    const key = `${currentDateKey}:hour:${clock.getHours()}`;
    if (announcedRef.current.has(key)) return;

    const nearPrayer = prayerSchedule
      ? Object.values(prayerSchedule.timings).some((time) => {
          const match = time.match(/^(\d{1,2}):(\d{2})/);
          if (!match) return false;
          const target = new Date(clock);
          target.setHours(Number(match[1]), Number(match[2]), 0, 0);
          return Math.abs(clock.getTime() - target.getTime()) < 12 * 60000;
        })
      : false;

    if (nearPrayer) return;

    announcedRef.current.add(key);
    announce(formatBanglaNaturalHour(clock), { notify: false });
  }, [clock, hourlyEnabled, prayerSchedule, currentDateKey]);

  useEffect(() => {
    if (isHidden) return;

    const root = rootRef.current;
    const launcher =
      root?.querySelector<HTMLButtonElement>(".spectra-nova__launcher");
    if (!root || !launcher) return;

    const storageKey = "spectra-nova-position-v2-left";
    const edgeGap = 7;

    const applyPosition = (requestedX: number, requestedY: number, persist = false) => {
      const launcherRect = launcher.getBoundingClientRect();
      const width = launcherRect.width || 94;
      const height = launcherRect.height || 94;
      const x = Math.min(
        Math.max(edgeGap, requestedX),
        Math.max(edgeGap, window.innerWidth - width - edgeGap),
      );
      const y = Math.min(
        Math.max(edgeGap, requestedY),
        Math.max(edgeGap, window.innerHeight - height - edgeGap),
      );

      root.style.left = `${x}px`;
      root.style.top = `${y}px`;
      root.style.right = "auto";
      root.style.bottom = "auto";

      const dockLeft = x + width / 2 < window.innerWidth / 2;
      const dockTop = y + height / 2 < window.innerHeight / 2;
      root.classList.toggle("spectra-nova--dock-left", dockLeft);
      root.classList.toggle("spectra-nova--dock-right", !dockLeft);
      root.classList.toggle("spectra-nova--dock-top", dockTop);
      root.classList.toggle("spectra-nova--dock-bottom", !dockTop);

      if (persist) {
        window.localStorage.setItem(storageKey, JSON.stringify({ x, y }));
      }
    };

    window.requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null") as
          | { x?: number; y?: number }
          | null;
        if (typeof saved?.x === "number" && typeof saved?.y === "number") {
          applyPosition(saved.x, saved.y);
          return;
        }
      } catch {
        // Use current CSS position.
      }
      const rect = root.getBoundingClientRect();
      applyPosition(rect.left, rect.top);
    });

    let dragging = false;
    let moved = false;
    let suppressClick = false;
    let pointerId = -1;
    let startPointerX = 0;
    let startPointerY = 0;
    let startRootX = 0;
    let startRootY = 0;
    let latestX = 0;
    let latestY = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const rect = root.getBoundingClientRect();
      dragging = true;
      moved = false;
      pointerId = event.pointerId;
      startPointerX = event.clientX;
      startPointerY = event.clientY;
      startRootX = rect.left;
      startRootY = rect.top;
      latestX = rect.left;
      latestY = rect.top;
      root.classList.add("spectra-nova--dragging");
      try {
        launcher.setPointerCapture(pointerId);
      } catch {
        // Pointer capture is optional.
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const deltaX = event.clientX - startPointerX;
      const deltaY = event.clientY - startPointerY;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 5) moved = true;
      if (!moved) return;
      latestX = startRootX + deltaX;
      latestY = startRootY + deltaY;
      applyPosition(latestX, latestY);
      event.preventDefault();
    };

    const finishDrag = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      root.classList.remove("spectra-nova--dragging");
      try {
        launcher.releasePointerCapture(pointerId);
      } catch {
        // Pointer may already be released.
      }
      if (moved) {
        suppressClick = true;
        applyPosition(latestX, latestY, true);
      }
    };

    const onClickCapture = (event: MouseEvent) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClick = false;
    };

    const onContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      setIsOpen(false);
      setIsHidden(true);
    };

    const onResize = () => {
      const rect = root.getBoundingClientRect();
      applyPosition(rect.left, rect.top, true);
    };

    launcher.addEventListener("pointerdown", onPointerDown);
    launcher.addEventListener("pointermove", onPointerMove);
    launcher.addEventListener("pointerup", finishDrag);
    launcher.addEventListener("pointercancel", finishDrag);
    launcher.addEventListener("click", onClickCapture, true);
    launcher.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("resize", onResize);

    return () => {
      launcher.removeEventListener("pointerdown", onPointerDown);
      launcher.removeEventListener("pointermove", onPointerMove);
      launcher.removeEventListener("pointerup", finishDrag);
      launcher.removeEventListener("pointercancel", finishDrag);
      launcher.removeEventListener("click", onClickCapture, true);
      launcher.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("resize", onResize);
    };
  }, [isHidden]);

  const selectAssistantMode = (mode: AssistantMode) => {
    if (mode === assistantMode) return;

    recognitionRef.current?.stop();
    speechRequestRef.current += 1;
    window.speechSynthesis?.cancel();
    onlineAudioRef.current?.pause();
    onlineAudioRef.current = null;
    setAssistantMode(mode);
    setAssistantState("idle");
    setInput("");
    setMessages([
      createMessage(
        "assistant",
        mode === "global"
          ? "Global mode চালু হয়েছে। এখন সাধারণ জ্ঞান, লেখা, শেখা, coding, planning বা যেকোনো বিষয়ে প্রশ্ন করুন।"
          : "Spectra ERP mode চালু হয়েছে। এখন আমি verified read-only ERP data ব্যবহার করে উত্তর দেব।",
      ),
    ]);
  };

  const sendMessage = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || assistantState === "thinking") return;

    const userMessage = createMessage("user", text);
    const conversation = [...messages, userMessage];
    setMessages(conversation);
    setInput("");
    setAssistantState("thinking");

    try {
      const api = (window as any).api?.ai;
      if (!api?.ask) throw new Error("Authenticated Spectra AI IPC is unavailable.");

      const history = conversation
        .slice(-10)
        .map(({ role, content }) => ({ role, content }));
      const result = await api.ask({
        question: text,
        history,
        mode: assistantMode,
      });

      if (!result?.success) {
        throw new Error(result?.message || "Spectra AI could not answer.");
      }

      const reply = String(result?.answer ?? "").trim();
      if (!reply) throw new Error("Spectra AI returned an empty answer.");

      setMessages([...conversation, createMessage("assistant", reply)]);
      setAssistantState("success");
      window.setTimeout(() => speak(reply), 220);
    } catch (error) {
      console.error("Spectra Nova request failed:", error);
      const failureMessage = shouldReplyInEnglish(text)
        ? assistantMode === "global"
          ? "Sorry, Global AI is unavailable right now. Please check the provider configuration and try again."
          : "Sorry, the verified ERP AI service is unavailable. I will not invent an answer."
        : assistantMode === "global"
          ? "দুঃখিত, Global AI এখন উত্তর দিতে পারছে না। Provider configuration পরীক্ষা করে আবার চেষ্টা করুন।"
          : "দুঃখিত, verified ERP AI service এখন উত্তর দিতে পারছে না। কোনো তথ্য অনুমান করে বলছি না।";
      setMessages([...conversation, createMessage("assistant", failureMessage)]);
      setAssistantState("error");
      window.setTimeout(() => setAssistantState("idle"), 1800);
    }
  };

  const startListening = () => {
    const speechWindow = window as typeof window & {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Recognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      announce("এই browser-এ speech recognition পাওয়া যায়নি। লিখে প্রশ্ন করুন।");
      return;
    }

    recognitionRef.current?.stop();
    const recognition = new Recognition();
    recognition.lang = shouldReplyInEnglish(input) ? "en-US" : "bn-BD";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      setInput(event.results[0]?.[0]?.transcript ?? "");
    };
    recognition.onerror = () => setAssistantState("error");
    recognition.onend = () =>
      setAssistantState((current) => (current === "listening" ? "idle" : current));
    recognitionRef.current = recognition;
    setAssistantState("listening");
    recognition.start();
  };

  const closeAssistant = () => {
    recognitionRef.current?.stop();
    speechRequestRef.current += 1;
    window.speechSynthesis?.cancel();
    onlineAudioRef.current?.pause();
    onlineAudioRef.current = null;
    setAssistantState("idle");
    setSettingsOpen(false);
    setIsOpen(false);
  };

  if (isHidden) {
    return (
      <button
        type="button"
        className="spectra-nova__restore-tab"
        aria-label="Show Spectra Nova"
        title="Show Spectra Nova"
        onClick={() => setIsHidden(false)}
      >
        <span>✦</span>
        <small>Nova</small>
      </button>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`spectra-nova spectra-nova--${assistantState}${
        todayEvent?.flagDay ? " spectra-nova--national-day" : ""
      }`}
      data-state={assistantState}
    >
      {isOpen && (
        <section
          className={`spectra-nova__panel${
            settingsOpen ? " spectra-nova__panel--settings" : ""
          }`}
          role="dialog"
          aria-label="Spectra Nova dual-mode AI assistant"
          data-mode={assistantMode}
        >
          <header className="spectra-nova__header">
            <div className="spectra-nova__identity">
              <NovaAvatar compact nationalDay={Boolean(todayEvent?.flagDay)} />
              <div>
                <strong>Spectra Nova</strong>
                <span>
                  <i aria-hidden="true" />
                  {assistantState === "listening"
                    ? "শুনছি…"
                    : assistantState === "thinking"
                      ? assistantMode === "global"
                        ? "ভাবছি…"
                        : "যাচাই করা ERP তথ্য দেখছি…"
                      : assistantState === "speaking"
                        ? "বাংলায় বলছি…"
                        : `${assistantMode === "global" ? "Global" : "ERP"} • হ্যালো, ${displayName}`}
                </span>
              </div>
            </div>

            <div className="spectra-nova__header-actions">
              <button
                type="button"
                className="spectra-nova__icon-button"
                aria-label="Nova settings"
                title="Nova settings"
                onClick={() => setSettingsOpen((current) => !current)}
              >
                ⚙
              </button>
              <button
                type="button"
                className="spectra-nova__icon-button"
                aria-label="Hide Spectra Nova"
                title="Hide Spectra Nova"
                onClick={() => {
                  setIsOpen(false);
                  setIsHidden(true);
                }}
              >
                ◐
              </button>
              <button
                type="button"
                className="spectra-nova__icon-button"
                aria-label={voiceEnabled ? "Disable voice" : "Enable voice"}
                title={voiceEnabled ? "Disable voice" : "Enable voice"}
                onClick={() => {
                  setVoiceEnabled((current) => !current);
                  speechRequestRef.current += 1;
                  window.speechSynthesis?.cancel();
                  onlineAudioRef.current?.pause();
                  onlineAudioRef.current = null;
                  setAssistantState("idle");
                }}
              >
                {voiceEnabled ? "\u{1F50A}" : "\u{1F507}"}
              </button>
              <button
                type="button"
                className="spectra-nova__icon-button"
                aria-label="Close Spectra Nova"
                onClick={closeAssistant}
              >
                {"\u00D7"}
              </button>
            </div>
          </header>

          {settingsOpen && (
            <div className="spectra-nova__settings">
              <div className="spectra-nova__mode-title">
                <strong>Assistant mode</strong>
                <span>
                  {assistantMode === "erp" ? "Verified ERP" : "General AI"}
                </span>
              </div>
              <div
                className="spectra-nova__mode-switch"
                role="radiogroup"
                aria-label="Select assistant mode"
              >
                <label
                  className={`spectra-nova__mode-option${
                    assistantMode === "erp" ? " is-active" : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={assistantMode === "erp"}
                    onChange={() => selectAssistantMode("erp")}
                  />
                  <span>
                    <strong>Spectra ERP</strong>
                    <small>Verified read-only business data</small>
                  </span>
                </label>
                <label
                  className={`spectra-nova__mode-option${
                    assistantMode === "global" ? " is-active" : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={assistantMode === "global"}
                    onChange={() => selectAssistantMode("global")}
                  />
                  <span>
                    <strong>Global</strong>
                    <small>যেকোনো সাধারণ বিষয়ে AI সহায়তা</small>
                  </span>
                </label>
              </div>
              <label className="spectra-nova__toggle-row">
                <input
                  type="checkbox"
                  checked={prayerEnabled}
                  onChange={(event) => setPrayerEnabled(event.target.checked)}
                />
                <span>{"\u09A8\u09BE\u09AE\u09BE\u099C\u09C7\u09B0 \u09B8\u09AE\u09DF, \u09EB \u0993 \u09E7\u09E6 \u09AE\u09BF\u09A8\u09BF\u099F\u09C7 voice + message"}</span>
              </label>
              <label className="spectra-nova__toggle-row">
                <input
                  type="checkbox"
                  checked={hourlyEnabled}
                  onChange={(event) => setHourlyEnabled(event.target.checked)}
                />
                <span>{"\u09AA\u09CD\u09B0\u09A4\u09BF \u0998\u09A3\u09CD\u099F\u09BE\u09DF \u09B8\u09AE\u09DF \u0998\u09CB\u09B7\u09A3\u09BE"}</span>
              </label>
              <small>
                {"\u{1F382} Birthday Employee \u0993 Partner database \u09A5\u09C7\u0995\u09C7 \u0986\u09B8\u09C7\u0964 \u09A8\u09BE\u09AE\u09BE\u099C\u09C7\u09B0 \u09B8\u09AE\u09DF ERP prayer settings \u0993 daily cache \u09A5\u09C7\u0995\u09C7 \u0986\u09B8\u09C7\u0964"}
                <br />{"\u{1F50A} \u09AC\u09BE\u0982\u09B2\u09BE \u0995\u09A3\u09CD\u09A0: Nabanita Neural (online); \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5 \u09B9\u09B2\u09C7 \u09B6\u09C1\u09A7\u09C1 local Bengali voice \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u09B9\u09AC\u09C7\u0964"}
              </small>
            </div>
          )}

          <div className="spectra-nova__messages" aria-live="polite">
            {messages.map((message) => (
              <article
                key={message.id}
                className={`spectra-nova__message spectra-nova__message--${message.role}`}
              >
                {message.content}
              </article>
            ))}
            {assistantState === "thinking" && (
              <div className="spectra-nova__thinking" aria-label="Thinking">
                <span />
                <span />
                <span />
              </div>
            )}
            <div ref={messageEndRef} />
          </div>

          <form className="spectra-nova__composer" onSubmit={sendMessage}>
            <button
              type="button"
              className="spectra-nova__mic"
              aria-label="Speak your question"
              title="Speak your question"
              onClick={startListening}
            >
              {assistantState === "listening" ? "◉" : "🎙"}
            </button>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                assistantMode === "global"
                  ? "যেকোনো বিষয়ে প্রশ্ন করুন…"
                  : "Verified ERP data সম্পর্কে জিজ্ঞেস করুন…"
              }
              aria-label="Message Spectra Nova"
              disabled={assistantState === "thinking"}
            />
            <button
              type="submit"
              className="spectra-nova__send"
              disabled={!input.trim() || assistantState === "thinking"}
              aria-label="Send message"
            >
              ➤
            </button>
          </form>

          <footer className="spectra-nova__footer">
            {assistantMode === "global"
              ? "Global AI • No ERP data attached • Verify critical information"
              : "Authenticated • Verified ERP data • Read-only"}
          </footer>
        </section>
      )}

      <button
        type="button"
        className="spectra-nova__launcher"
        aria-label={isOpen ? "Close Spectra Nova" : "Open Spectra Nova"}
        aria-expanded={isOpen}
        title="Click to open · Drag to move · Right-click to hide"
        onClick={() => (isOpen ? closeAssistant() : setIsOpen(true))}
      >
        <NovaAvatar nationalDay={Boolean(todayEvent?.flagDay)} />
      </button>
    </div>
  );
}

function NovaAvatar({
  compact = false,
  nationalDay = false,
}: {
  compact?: boolean;
  nationalDay?: boolean;
}) {
  return (
    <span
      className={`nova-avatar${compact ? " nova-avatar--compact" : ""}`}
      aria-hidden="true"
    >
      <span className="nova-avatar__antenna">
        <i />
      </span>
      <span className="nova-avatar__head">
        <span className="nova-avatar__face">
          <i className="nova-avatar__eye nova-avatar__eye--left" />
          <i className="nova-avatar__eye nova-avatar__eye--right" />
          <i className="nova-avatar__mouth" />
        </span>
      </span>
      <span className="nova-avatar__hand nova-avatar__hand--left">
        <i className="nova-avatar__palm" />
        <i className="nova-avatar__thumb" />
      </span>
      <span className="nova-avatar__hand nova-avatar__hand--right">
        <i className="nova-avatar__palm" />
        <i className="nova-avatar__thumb" />
      </span>
      {nationalDay && (
        <span className="nova-avatar__flag">
          <i className="nova-avatar__flag-pole" />
          <i className="nova-avatar__flag-cloth">
            <b />
          </i>
        </span>
      )}
    </span>
  );
}

export default FloatingSpectraAssistant;
