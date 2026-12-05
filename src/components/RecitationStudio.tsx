import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Home,
  Info,
  List,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { ALL_LESSONS, getArabic, stripArabicHarakat } from "../data/lessons";
import {
  getMp3UrlSync,
  invalidateMp3Cache,
  resolveMp3Url,
} from "../hooks/useLessonAudio";
import type { Lesson } from "../types/lesson";
import type { AppView } from "./TopBar";

interface RecitationStudioProps {
  lesson: Lesson;
  initialSentenceIndex?: number;
  showHarakat: boolean;
  showBm: boolean;
  onToggleHarakat: () => void;
  onSelectLesson: (lessonId: number) => void;
  onNavigate: (view: AppView) => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Gagal membaca fail audio."));
    reader.readAsDataURL(blob);
  });
}

export function RecitationStudio({
  lesson,
  initialSentenceIndex = 0,
  showHarakat,
  showBm,
  onToggleHarakat,
  onSelectLesson,
  onNavigate,
}: RecitationStudioProps) {
  const [selectedIdx, setSelectedIdx] = useState(
    Math.min(initialSentenceIndex, Math.max(0, lesson.examples.length - 1))
  );
  const [freeMode, setFreeMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcript, setTranscript] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isPlayingModel, setIsPlayingModel] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setSelectedIdx(
      Math.min(initialSentenceIndex, Math.max(0, lesson.examples.length - 1))
    );
    setTranscript("");
    setError(null);
  }, [lesson.id, initialSentenceIndex, lesson.examples.length]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioElRef.current?.pause();
    };
  }, []);

  const currentExample = lesson.examples[selectedIdx] ?? lesson.examples[0];

  const comparison = useMemo(() => {
    if (!transcript || freeMode || !currentExample) return null;
    const expectedWords = stripArabicHarakat(currentExample.arabic.plain)
      .split(" ")
      .filter(Boolean);
    const spokenWords = stripArabicHarakat(transcript)
      .split(" ")
      .filter(Boolean);

    const displayWords = getArabic(currentExample.arabic, showHarakat)
      .split(/\s+/)
      .filter((w) => w !== "—");

    const wordResults = expectedWords.map((normWord, i) => {
      const matched = spokenWords.some(
        (sw) => sw === normWord || sw.includes(normWord) || normWord.includes(sw)
      );
      return {
        display: displayWords[i] ?? normWord,
        matched,
      };
    });

    const matchedCount = wordResults.filter((w) => w.matched).length;
    const accuracy =
      wordResults.length > 0
        ? Math.round((matchedCount / wordResults.length) * 100)
        : 0;

    return { wordResults, matchedCount, total: wordResults.length, accuracy };
  }, [transcript, freeMode, currentExample, showHarakat]);

  const playModelAudio = () => {
    if (!currentExample || isPlayingModel) return;
    setIsPlayingModel(true);
    setError(null);

    const phrase = currentExample.arabic.withHarakat;

    const startAudio = (mp3Url: string, onLoadFail?: () => void) => {
      let failed = false;
      const handleFail = (msg: string) => {
        if (failed) return;
        failed = true;
        if (onLoadFail) {
          onLoadFail();
          return;
        }
        setIsPlayingModel(false);
        setError(msg);
      };

      const audio = new Audio();
      audioElRef.current = audio;
      audio.onended = () => setIsPlayingModel(false);
      audio.onerror = () => handleFail("Gagal memainkan fail audio MP3.");
      audio.src = mp3Url;
      audio.load();
      audio.play().catch((err) => {
        handleFail(
          err instanceof Error ? err.message : "Gagal memainkan audio contoh."
        );
      });
    };

    const generateRemote = () => {
      invalidateMp3Cache(phrase);
      void resolveMp3Url(phrase, true)
        .then((url) => startAudio(url))
        .catch((err) => {
          setIsPlayingModel(false);
          setError(
            err instanceof Error ? err.message : "Gagal memainkan audio contoh."
          );
        });
    };

    const syncUrl = getMp3UrlSync(phrase);
    if (syncUrl) {
      startAudio(syncUrl, generateRemote);
      return;
    }

    generateRemote();
  };

  const startRecording = async () => {
    setError(null);
    setTranscript("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setIsRecording(false);

        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });

        if (audioBlob.size < 200) {
          setError("Rakaman terlalu pendek. Sila cuba baca semula dengan jelas.");
          return;
        }

        setIsTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64,
              mimeType: recorder.mimeType || "audio/webm",
              expectedArabic: freeMode
                ? undefined
                : currentExample?.arabic.withHarakat,
            }),
          });

          const data = (await res.json()) as {
            transcript?: string;
            error?: string;
          };
          if (!res.ok) {
            throw new Error(data.error || "Gagal mentranskripsi audio.");
          }

          setTranscript(data.transcript || "");
          if (!data.transcript) {
            setError("Tiada suara dikesan dalam rakaman. Sila cuba lagi.");
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Ralat semasa memproses transkripsi audio."
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      recorder.start();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        "Akses mikrofon diperlukan untuk merakam bacaan anda. Sila benarkan mikrofon di pelayar."
      );
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const ribbonLinks: { id: AppView; label: string }[] = [
    { id: "home", label: "Utama" },
    { id: "map", label: "Kandungan" },
    { id: "lesson", label: "Pelajaran" },
    { id: "recite", label: "Bacaan" },
    { id: "progress", label: "Kemajuan" },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-clip pb-28 bg-[#CBEBFF] select-none">
      {/* Fixed Sky-Blue Mosque & Garden Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <img
          src="./src/assets/images/kandungan_garden_bg_1795980112248.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#9AD8FF]/25 via-transparent to-transparent" />
      </div>

      {/* Shared Top Header */}
      <header className="relative z-30 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4 space-y-2.5">
        <div className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Top-Left: Unmodified Transparent Official YIK Logo */}
          <button
            type="button"
            onClick={() => onNavigate("home")}
            title="Kembali ke Halaman Utama"
            className="flex items-center gap-2.5 sm:gap-3 text-left group cursor-pointer justify-self-start"
          >
            <img
              src="./src/assets/images/yik_logo_transparent.png"
              alt="Logo Rasmi Yayasan Islam Kelantan"
              className="h-12 sm:h-14 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col">
              <span
                dir="rtl"
                className="font-arabic-display text-sm sm:text-lg font-bold text-[#0F2438] leading-snug drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]"
              >
                المؤسسة الإسلامية بكلنتان
              </span>
              <div className="h-[1.5px] w-full bg-[#1C3A57]/80 my-0.5 rounded-full" />
              <span className="text-[9px] sm:text-[10px] font-extrabold tracking-[0.06em] text-[#0F2438] uppercase">
                YAYASAN ISLAM KELANTAN
              </span>
            </div>
          </button>

          {/* Top-Center: Deep-Emerald Gold-Trimmed Plaque + Golden Subtitle Pill */}
          <div className="hidden md:flex flex-col items-center justify-center">
            <div className="relative px-8 py-1.5 rounded-full bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[3px] border-[#F5B82E] shadow-[0_6px_14px_rgba(7,68,48,0.28)] flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#FDE047]" aria-hidden="true" />
              <span
                dir="rtl"
                className="font-arabic-display text-lg lg:text-xl font-bold text-white drop-shadow-[0_1px_0_rgba(3,48,24,0.8)] whitespace-nowrap"
              >
                التَّيْسِيرُ فِي النَّحْوِ (لِلسَّنَةِ الْأُولَى)
              </span>
              <span className="w-2 h-2 rounded-full bg-[#FDE047]" aria-hidden="true" />
            </div>
            <span className="-mt-1.5 z-10 px-4 py-0.5 rounded-full bg-gradient-to-b from-[#FFE680] to-[#F5B21E] border border-[#B46906] text-[11px] font-extrabold text-[#3B1E04] shadow-xs whitespace-nowrap">
              At-Taysir fi An-Nahwi – Tingkatan 1
            </span>
          </div>

          {/* Top-Right: 3 Glossy Circular Icon Buttons */}
          <div className="flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              aria-label="Halaman Utama"
              title="Halaman Utama"
              className="w-10 h-10 rounded-full bg-gradient-to-b from-[#2B82D8] to-[#114E9E] border-2 border-white shadow-[0_4px_10px_rgba(17,78,158,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Home className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              aria-label="Maklumat Studio Bacaan"
              title="Maklumat Studio Bacaan"
              className="w-10 h-10 rounded-full bg-gradient-to-b from-[#1D6CC8] to-[#0B3C82] border-2 border-white shadow-[0_4px_10px_rgba(11,60,130,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Info className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("map")}
              aria-label="Kembali ke Kandungan"
              title="Senarai 12 Kandungan"
              className="w-10 h-10 rounded-full bg-gradient-to-b from-[#EE4336] to-[#B91C1C] border-2 border-white shadow-[0_4px_10px_rgba(185,28,28,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <List className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Golden-Cream 5-Link Navigation Ribbon */}
        <nav
          aria-label="Navigasi halaman utama"
          className="mx-auto w-fit max-w-full rounded-full bg-gradient-to-b from-[#FFFDF2] via-[#FFF6D6] to-[#FCE4A3] border-[2.5px] border-[#EAB308] shadow-[0_6px_16px_rgba(146,84,12,0.18)] px-2 py-1 flex items-center gap-1 sm:gap-2 overflow-x-auto"
        >
          {ribbonLinks.map((item) => {
            const isActive = item.id === "recite";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] text-white border border-[#FDE047] shadow-sm"
                    : "text-[#14253B] hover:bg-white/75"
                }`}
              >
                {item.id === "home" && (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path d="M3 11 L12 4 L21 11 V20 H15 V14 H9 V20 H3 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                )}
                {item.id === "map" && (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path d="M3 6 C7 4 10 5 12 8 C14 5 17 4 21 6 V19 C17 17 14 18 12 21 C10 18 7 17 3 19 Z" fill="#C084FC" stroke="#581C87" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                )}
                {item.id === "lesson" && (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path d="M3 6 C7 4 10 5 12 8 C14 5 17 4 21 6 V19 C17 17 14 18 12 21 C10 18 7 17 3 19 Z" fill="#FB923C" stroke="#9A3412" strokeWidth="1.6" strokeLinejoin="round" />
                  </svg>
                )}
                {item.id === "recite" && (
                  <Volume2 className="w-4 h-4 text-[#FDE047] shrink-0" />
                )}
                {item.id === "progress" && (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <rect x="3" y="14" width="4" height="7" rx="1" fill="#22C55E" />
                    <rect x="10" y="9" width="4" height="12" rx="1" fill="#16A34A" />
                    <rect x="17" y="4" width="4" height="17" rx="1" fill="#15803D" />
                  </svg>
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Golden-Arched Studio Canvas */}
      <main className="relative z-20 max-w-6xl mx-auto px-3 sm:px-6 pt-3">
        <div className="rounded-[30px] border-[4px] border-[#F5B82E] bg-gradient-to-b from-[#E6F6FF]/92 via-[#F2FBF5]/95 to-white/95 shadow-[0_16px_40px_rgba(12,56,92,0.2)] overflow-hidden">
          {/* Hero Studio Banner */}
          <div className="relative px-4 sm:px-7 pt-5 pb-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Left: Cartoon Ustazah Fatimah + Cute Microphone Speech Bubble */}
            <div className="hidden lg:flex lg:col-span-3 items-end justify-center relative pointer-events-none">
              <img
                src="./src/assets/images/kandungan_ustazah_pointing.png"
                alt="Ustazah Fatimah membimbing latihan sebutan mikrofon"
                referrerPolicy="no-referrer"
                className="w-44 h-auto object-contain drop-shadow-[0_8px_14px_rgba(12,56,92,0.2)]"
              />
              {/* Microphone Sound-Wave Speech Bubble */}
              <div className="absolute top-3 -right-2 w-15 h-15 rounded-full bg-white border-2 border-[#74BCEE] shadow-md flex items-center justify-center">
                <svg viewBox="0 0 44 44" className="w-10 h-10" aria-hidden="true">
                  <rect x="18" y="9" width="8" height="15" rx="4" fill="#1E293B" />
                  <path d="M13 21 C13 26 17 29 22 29 C27 29 31 26 31 21" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="22" y1="29" x2="22" y2="35" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="17" y1="35" x2="27" y2="35" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="7" y1="18" x2="7" y2="24" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="11" y1="15" x2="11" y2="27" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="33" y1="15" x2="33" y2="27" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="37" y1="18" x2="37" y2="24" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Center: Tag + Emerald Scalloped Title Banner + Instructions + Golden Control Bar */}
            <div className="lg:col-span-6 flex flex-col items-center text-center space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/95 border border-[#CBD5E1] text-xs font-extrabold text-[#14253B] shadow-xs">
                <Mic className="w-3.5 h-3.5 text-[#D97706]" />
                <span>Transkripsi Audio Mikrofon · Pelajaran {lesson.id}</span>
              </span>

              <div className="inline-flex items-center gap-2.5 px-6 sm:px-8 py-2 rounded-full bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[3px] border-[#F5B82E] shadow-[0_6px_16px_rgba(7,68,48,0.28)]">
                <Volume2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#FDE047] shrink-0" />
                <h1 className="text-lg sm:text-2xl font-black text-white drop-shadow-[0_2px_0_rgba(3,48,24,0.8)]">
                  Semak Bacaan & Sebutan Arab
                </h1>
              </div>

              <p className="text-xs sm:text-sm font-semibold text-[#334155] max-w-xl leading-snug">
                Rakam suara anda membaca ayat daripada buku teks, dan lihat
                transkripsi tepat serta padanan perkataan secara serta-merta.
              </p>

              {/* Golden Lesson & Harakat Control Strip */}
              <div className="w-full rounded-full bg-gradient-to-b from-[#FFFDF2] via-[#FFF4CE] to-[#FCE39E] border-2 border-[#E5A93B] shadow-sm px-3.5 py-2 flex flex-wrap items-center justify-center gap-2.5">
                <label
                  htmlFor="recite-lesson-select"
                  className="text-xs font-extrabold text-[#3B1E04] whitespace-nowrap"
                >
                  Pilih Pelajaran :
                </label>
                <select
                  id="recite-lesson-select"
                  value={lesson.id}
                  onChange={(e) => onSelectLesson(Number(e.target.value))}
                  className="h-8.5 px-3 rounded-full border border-[#CBD5E1] bg-white text-xs font-bold text-[#14253B] focus:outline-none focus:border-[#0B6E4F] cursor-pointer max-w-[240px] sm:max-w-[290px] truncate"
                >
                  {ALL_LESSONS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.id}. {l.titleBm}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onToggleHarakat}
                  className={`h-8.5 px-4 rounded-full border-2 text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                    showHarakat
                      ? "bg-gradient-to-b from-[#16A34A] to-[#086934] border-white text-white shadow-xs"
                      : "bg-white border-[#CBD5E1] text-[#475569]"
                  }`}
                >
                  Harakat: {showHarakat ? "Aktif" : "Tutup"}
                </button>
              </div>
            </div>

            {/* Right: Books & Glowing Golden Islamic Lantern Decoration */}
            <div className="hidden lg:flex lg:col-span-3 items-end justify-center gap-1 pointer-events-none">
              <img
                src="./src/assets/images/home_books_quill.png"
                alt=""
                referrerPolicy="no-referrer"
                className="w-32 h-auto object-contain drop-shadow-[0_6px_10px_rgba(12,56,92,0.18)] -mr-6"
              />
              <div className="relative w-20">
                <div className="absolute inset-2 rounded-full bg-[#FDE047]/45 blur-lg" />
                <img
                  src="./src/assets/images/home_gold_lantern.png"
                  alt=""
                  referrerPolicy="no-referrer"
                  className="relative w-full h-auto object-contain drop-shadow-[0_6px_12px_rgba(12,56,92,0.22)]"
                />
              </div>
            </div>
          </div>

          {/* 2 Mode Tabs + White Recording Workspace Card */}
          <div className="px-4 sm:px-7 pb-6">
            {/* Mode Switcher Tabs Flush on Top of Workspace Card */}
            <div className="flex items-end gap-1.5 pl-2">
              <button
                type="button"
                onClick={() => {
                  setFreeMode(false);
                  setTranscript("");
                  setError(null);
                }}
                className={`px-4 sm:px-5 py-2.5 rounded-t-2xl border-2 border-b-0 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  !freeMode
                    ? "bg-gradient-to-b from-[#0E8845] to-[#065F33] border-[#065F33] text-white shadow-xs"
                    : "bg-[#F1F5F9] border-[#CBD5E1] text-[#334155] hover:bg-white"
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Bacaan Ayat Buku Teks</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFreeMode(true);
                  setTranscript("");
                  setError(null);
                }}
                className={`px-4 sm:px-5 py-2.5 rounded-t-2xl border-2 border-b-0 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  freeMode
                    ? "bg-gradient-to-b from-[#0E8845] to-[#065F33] border-[#065F33] text-white shadow-xs"
                    : "bg-[#F1F5F9] border-[#CBD5E1] text-[#334155] hover:bg-white"
                }`}
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>Transkripsi Bebas (Mikrofon)</span>
              </button>
            </div>

            {/* Main White Workspace Card */}
            <div className="rounded-b-3xl rounded-tr-3xl bg-white border-2 border-[#BCE3CE] shadow-[0_8px_24px_rgba(12,56,92,0.08)] p-4 sm:p-6 space-y-5">
              {/* Target Sentence Selector & Split Arabic/BM Cards (Textbook Mode) */}
              {!freeMode && currentExample && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {lesson.examples.map((ex, i) => (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => {
                            setSelectedIdx(i);
                            setTranscript("");
                            setError(null);
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold tabular-nums transition-all cursor-pointer ${
                            i === selectedIdx
                              ? "bg-gradient-to-b from-[#16A34A] to-[#086934] text-white shadow-xs"
                              : "bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]"
                          }`}
                        >
                          Ayat {i + 1}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={playModelAudio}
                      disabled={isPlayingModel}
                      className="px-4 py-1.5 rounded-full border-2 border-[#CBD5E1] bg-white hover:border-[#0B6E4F] hover:bg-[#ECFDF5] text-xs font-extrabold text-[#14253B] inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      {isPlayingModel ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#0B6E4F]" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#0B6E4F]" />
                      )}
                      <span>Dengar Contoh Sebutan</span>
                    </button>
                  </div>

                  {/* Side-by-Side Soft Mint Maksud Ayat + Warm Cream Vocalized Arabic Sentence */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                    {showBm && (
                      <div className="md:col-span-5 rounded-2xl bg-[#EEF8F2] border border-[#CDE9D8] p-4 flex flex-col justify-center space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B6E4F]">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>Maksud Ayat</span>
                        </div>
                        <p className="text-sm font-bold text-[#14253B] leading-relaxed">
                          {currentExample.bm}
                        </p>
                      </div>
                    )}

                    <div
                      className={`${
                        showBm ? "md:col-span-7" : "md:col-span-12"
                      } rounded-2xl bg-gradient-to-b from-[#FFFDF4] to-[#FEF5DC] border-2 border-[#F0D594] px-5 py-4 flex items-center justify-end`}
                    >
                      <p
                        dir="rtl"
                        className="font-arabic text-3xl sm:text-4xl font-bold text-[#14253B] leading-loose text-right"
                      >
                        {getArabic(currentExample.arabic, showHarakat)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Pastel-Lavender Microphone Recorder Console */}
              <div className="rounded-[24px] bg-gradient-to-b from-[#F5F0FF] via-[#EFE7FF] to-[#E9DCFF] border-2 border-[#D2BEF8] px-5 py-6 flex flex-col items-center text-center space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center justify-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-white border border-[#C4B5FD] shadow-xs flex items-center justify-center text-[#6D28D9]">
                      <Mic className="w-4 h-4" />
                    </span>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#3B1775]">
                      {isRecording
                        ? "Sedang Merakam Suara Anda..."
                        : isTranscribing
                          ? "Mentranskripsi Audio Arab..."
                          : freeMode
                            ? "Sebut Mana-Mana Perkataan atau Ayat Bahasa Arab"
                            : "Tekan Mikrofon dan Bacakan Ayat Di Atas"}
                    </h2>
                  </div>
                  <p className="text-xs font-semibold text-[#5B3D8F]">
                    {isRecording
                      ? `Tempoh rakaman: 0:${String(recordingSeconds).padStart(2, "0")}`
                      : "Tekan sekali untuk mula merakam, dan tekan berhenti apabila selesai."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={isTranscribing}
                      onClick={startRecording}
                      className="px-7 py-3 rounded-full bg-gradient-to-b from-[#22C55E] via-[#15803D] to-[#065F33] border-[3px] border-white shadow-[0_8px_20px_rgba(6,95,51,0.34)] text-white text-sm sm:text-base font-extrabold hover:scale-[1.03] active:scale-[0.98] disabled:opacity-50 inline-flex items-center gap-2.5 transition-all cursor-pointer"
                    >
                      {isTranscribing ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Mic className="w-5 h-5" />
                      )}
                      <span>
                        {isTranscribing
                          ? "Memproses Transkripsi..."
                          : "Mula Rakam Bacaan"}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-7 py-3 rounded-full bg-gradient-to-b from-[#F43F5E] to-[#BE123C] border-[3px] border-white shadow-[0_8px_20px_rgba(190,18,60,0.38)] text-white text-sm sm:text-base font-extrabold inline-flex items-center gap-2.5 transition-all cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" />
                      <span className="font-mono tabular-nums">
                        Berhenti (0:{String(recordingSeconds).padStart(2, "0")})
                      </span>
                    </button>
                  )}

                  {transcript && !isRecording && !isTranscribing && (
                    <button
                      type="button"
                      onClick={() => {
                        setTranscript("");
                        setError(null);
                      }}
                      className="px-4 py-3 rounded-full border-2 border-white bg-white/95 text-xs sm:text-sm font-bold text-[#475569] hover:bg-white inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Padam</span>
                    </button>
                  )}
                </div>

                {error && (
                  <div className="w-full max-w-xl rounded-2xl bg-[#FFF1F2] border-2 border-[#FECDD3] px-4 py-3 text-xs font-semibold text-[#9F1239] flex items-center gap-2 text-left">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              {/* Transcription Result & Word-by-Word Comparison */}
              {transcript && (
                <div className="rounded-2xl bg-[#FAFDFF] border-2 border-[#BAE6FD] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E0F2FE]">
                    <div>
                      <p className="text-xs font-bold text-[#0369A1]">
                        Hasil Transkripsi Suara Anda
                      </p>
                      {comparison && (
                        <p className="text-sm sm:text-base font-black text-[#0B6E4F] tabular-nums mt-0.5">
                          Ketepatan Padanan: {comparison.accuracy}% (
                          {comparison.matchedCount}/{comparison.total} perkataan)
                        </p>
                      )}
                    </div>
                    <CheckCircle2 className="w-6 h-6 text-[#0B6E4F] shrink-0" />
                  </div>

                  <div className="rounded-xl bg-white border border-[#E2E8F0] p-4 text-right">
                    <p
                      dir="rtl"
                      className="font-arabic text-3xl font-bold text-[#14253B] leading-loose"
                    >
                      {transcript}
                    </p>
                  </div>

                  {comparison && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#475569]">
                        Semakan Perkataan Demi Perkataan:
                      </p>
                      <div dir="rtl" className="flex flex-wrap gap-2">
                        {comparison.wordResults.map((w, i) => (
                          <div
                            key={i}
                            className={`px-3.5 py-2 rounded-xl border-2 text-right ${
                              w.matched
                                ? "bg-[#DCFCE7] border-[#16A34A] text-[#14532D]"
                                : "bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]"
                            }`}
                          >
                            <span className="font-arabic text-xl font-bold block leading-snug">
                              {w.display}
                            </span>
                            <span className="text-[11px] font-sans font-bold block">
                              {w.matched ? "Tepat ✓" : "Ulang sebut"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Info Modal */}
      {showInfoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recite-info-title"
          className="fixed inset-0 z-50 bg-[#0F2438]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowInfoModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border-2 border-[#C9E5FA] shadow-[0_24px_60px_rgba(12,56,92,0.28)] p-6 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p dir="rtl" className="font-arabic-display text-2xl font-bold text-[#0B6E4F]">
                  الْقِرَاءَةُ وَالنُّطْقُ
                </p>
                <h2 id="recite-info-title" className="text-base font-bold text-[#18221F]">
                  Studio Semak Bacaan & Sebutan Arab
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                aria-label="Tutup maklumat"
                className="w-8 h-8 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#475569] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#4B5853] leading-relaxed">
              Dengar contoh sebutan rasmi terlebih dahulu, kemudian tekan{" "}
              <strong className="text-[#18221F]">Mula Rakam Bacaan</strong> untuk
              menguji ketepatan bacaan ayat Arab anda perkataan demi perkataan.
            </p>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="px-5 py-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
