import { useState, useRef, useEffect } from "react";
import {
  Check,
  Download,
  Headphones,
  Info,
  Play,
  Settings,
  X,
} from "lucide-react";
import type { LessonProgress } from "../types/lesson";
import { ALL_LESSONS } from "../data/lessons";

interface HomeMenuProps {
  currentLessonId: number;
  progressMap: Record<number, LessonProgress>;
  showHarakat: boolean;
  onToggleHarakat: () => void;
  showBm: boolean;
  onToggleBm: () => void;
  showGrammarColors: boolean;
  onToggleGrammarColors: () => void;
  onOpenKandungan: () => void;
  onOpenExercises: () => void;
  onOpenReview: () => void;
  onOpenProgress: () => void;
  onOpenRecite: () => void;
  onStartLesson: () => void;
}

export function HomeMenu({
  currentLessonId,
  progressMap,
  showHarakat,
  onToggleHarakat,
  showBm,
  onToggleBm,
  showGrammarColors,
  onToggleGrammarColors,
  onOpenKandungan,
  onOpenExercises,
  onOpenReview,
  onOpenProgress,
  onOpenRecite,
  onStartLesson,
}: HomeMenuProps) {
  const [openMenu, setOpenMenu] = useState<"settings" | "audio" | null>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenu]);

  const completedCount = ALL_LESSONS.filter(
    (lesson) => (progressMap[lesson.id]?.stars ?? 0) > 0
  ).length;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip flex flex-col justify-between bg-[#CBEBFF] select-none">
      {/* Full-viewport Sky-Blue Mosque & Emerald Wave Backdrop */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <img
          src="./src/assets/images/home_sky_mosque_bg_1795979290384.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom"
        />
        {/* Gentle top luminance wash for crisp header legibility */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#9DD8FF]/45 to-transparent" />
      </div>

      {/* Top Header Bar: YIK Branding (Left) + 3 Circular Utility Buttons (Right) */}
      <header className="relative z-30 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-4 sm:pt-5 flex items-start justify-between gap-4">
        {/* Yayasan Islam Kelantan Official Logo & Bilingual Title */}
        <div className="flex items-center gap-3 sm:gap-3.5">
          <img
            src="./src/assets/images/yik_logo_transparent.png"
            alt="Logo Rasmi Yayasan Islam Kelantan"
            className="h-14 sm:h-16 w-auto object-contain shrink-0"
          />

          <div className="flex flex-col">
            <span
              dir="rtl"
              className="font-arabic-display text-lg sm:text-2xl font-bold text-[#0F2438] leading-snug tracking-normal drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]"
            >
              المؤسسة الإسلامية بكلنتان
            </span>
            <div className="h-[2px] w-full bg-[#1C3A57]/80 my-0.5 rounded-full" />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.06em] text-[#0F2438] uppercase">
              YAYASAN ISLAM KELANTAN
            </span>
          </div>
        </div>

        {/* Right Utility Circular Icon Buttons */}
        <div ref={menuRef} className="relative flex items-center gap-2 sm:gap-2.5">
          {/* 1. Settings (Harakat / BM / Warna Nahwu) */}
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "settings" ? null : "settings"))
            }
            aria-label="Tetapan pembelajaran"
            title="Tetapan (Baris Harakat, Bahasa Melayu, Warna Nahwu)"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-[#2B82D8] to-[#114E9E] border-2 border-white shadow-[0_4px_12px_rgba(17,78,158,0.35)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* 2. App Info */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setShowInfoModal(true);
            }}
            aria-label="Maklumat aplikasi"
            title="Maklumat Aplikasi"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-[#1D6CC8] to-[#0B3C82] border-2 border-white shadow-[0_4px_12px_rgba(11,60,130,0.35)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Info className="w-5 h-5" />
          </button>

          {/* 3. Audio / Download */}
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "audio" ? null : "audio"))
            }
            aria-label="Audio Bacaan dan Muat Turun"
            title="Audio Bacaan & Muat Turun"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-[#EE4336] to-[#B91C1C] border-2 border-white shadow-[0_4px_12px_rgba(185,28,28,0.35)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Headphones className="w-5 h-5" />
          </button>

          {/* Settings Popover */}
          {openMenu === "settings" && (
            <div className="absolute right-0 top-13 w-64 rounded-2xl bg-white/98 backdrop-blur-md border-2 border-[#C9E5FA] shadow-[0_16px_40px_rgba(12,56,92,0.22)] p-4 z-40 text-left">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#E6EEF5]">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0F4C81]">
                  Tetapan Paparan
                </p>
                <button
                  type="button"
                  onClick={() => setOpenMenu(null)}
                  aria-label="Tutup tetapan"
                  className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onToggleHarakat}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F1F8FE] transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#18221F]">
                    Baris Harakat (تشكيل)
                  </span>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                      showHarakat
                        ? "bg-[#0B6E4F] border-[#0B6E4F] text-white"
                        : "border-[#CBD5E1] bg-white"
                    }`}
                  >
                    {showHarakat && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleBm}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F1F8FE] transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#18221F]">
                    Terjemahan Bahasa Melayu
                  </span>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                      showBm
                        ? "bg-[#0B6E4F] border-[#0B6E4F] text-white"
                        : "border-[#CBD5E1] bg-white"
                    }`}
                  >
                    {showBm && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleGrammarColors}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#F1F8FE] transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#18221F]">
                    Warna Nahwu (اسم · فعل · حرف)
                  </span>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                      showGrammarColors
                        ? "bg-[#0B6E4F] border-[#0B6E4F] text-white"
                        : "border-[#CBD5E1] bg-white"
                    }`}
                  >
                    {showGrammarColors && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Audio / Download Popover */}
          {openMenu === "audio" && (
            <div className="absolute right-0 top-13 w-64 rounded-2xl bg-white/98 backdrop-blur-md border-2 border-[#C9E5FA] shadow-[0_16px_40px_rgba(12,56,92,0.22)] p-3.5 z-40 text-left space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-[#E6EEF5]">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0F4C81]">
                  Audio & Muat Turun
                </p>
                <button
                  type="button"
                  onClick={() => setOpenMenu(null)}
                  aria-label="Tutup menu audio"
                  className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenRecite();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] text-xs font-bold transition-colors cursor-pointer"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                <span>Buka Studio Bacaan Audio</span>
              </button>

              <a
                href="./api/download-webhost"
                download="nahu-tingkatan-1-webhost.zip"
                onClick={() => setOpenMenu(null)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] text-xs font-bold transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Muat Turun Laman Web (.zip)</span>
              </a>
            </div>
          )}
        </div>
      </header>

      {/* Main Centered Interactive Stage: Hero Crest + Ustazah Mascot + 4 Menu Cards + Mula CTA */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center w-full max-w-6xl mx-auto px-4 sm:px-8 pt-2 pb-10 sm:pb-12">
        {/* Hero Crest & Cheerful Cartoon Ustazah Mascot */}
        <div className="relative w-full max-w-5xl flex flex-col md:flex-row items-center justify-center mb-3 sm:mb-4">
          {/* Ornate Deep-Emerald Scalloped Islamic Arch Title Plaque */}
          <div className="relative w-full max-w-[540px] sm:max-w-[580px] aspect-[580/235] flex items-center justify-center md:-translate-x-4 lg:-translate-x-8 drop-shadow-[0_10px_22px_rgba(7,68,48,0.28)]">
            <svg
              viewBox="0 0 600 245"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="plaqueEmerald" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0D7E5B" />
                  <stop offset="55%" stopColor="#075E44" />
                  <stop offset="100%" stopColor="#044734" />
                </linearGradient>
                <linearGradient id="plaqueGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFF09B" />
                  <stop offset="35%" stopColor="#F5B82E" />
                  <stop offset="70%" stopColor="#D98A12" />
                  <stop offset="100%" stopColor="#FCE07A" />
                </linearGradient>
              </defs>

              {/* Outer Gold Rim Scalloped Islamic Cartouche */}
              <path
                d="M300 10 C318 28 345 36 392 37 C445 38 486 42 522 65 C554 85 572 102 588 122 C572 142 554 160 522 180 C486 202 445 207 392 208 C345 209 318 217 300 235 C282 217 255 209 208 208 C155 207 114 202 78 180 C46 160 28 142 12 122 C28 102 46 85 78 65 C114 42 155 38 208 37 C255 36 282 28 300 10 Z"
                fill="url(#plaqueGold)"
                stroke="#B46A09"
                strokeWidth="2.5"
              />
              {/* Inner Deep-Emerald Scalloped Body */}
              <path
                d="M300 19 C317 36 343 44 388 45 C440 46 479 50 513 71 C542 89 560 105 574 122 C560 139 542 155 513 173 C479 194 440 198 388 199 C343 200 317 208 300 225 C283 208 257 200 212 199 C160 198 121 194 87 173 C58 155 40 139 26 122 C40 105 58 89 87 71 C121 50 160 46 212 45 C257 44 283 36 300 19 Z"
                fill="url(#plaqueEmerald)"
              />
              {/* Delicate Inner Hairline Gold Trim */}
              <path
                d="M300 28 C316 44 341 51 384 52 C434 53 471 57 503 77 C530 93 547 107 559 122 C547 137 530 151 503 167 C471 187 434 191 384 192 C341 193 316 200 300 216 C284 200 259 193 216 192 C166 191 129 187 97 167 C70 151 53 137 41 122 C53 107 70 93 97 77 C129 57 166 53 216 52 C259 51 284 44 300 28 Z"
                fill="none"
                stroke="#FDE68A"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
            </svg>

            {/* Plaque Text Overlay */}
            <div className="relative z-10 text-center px-8 pt-1">
              <h1
                dir="rtl"
                className="font-arabic-display text-3xl sm:text-5xl md:text-[52px] font-bold text-white leading-tight drop-shadow-[0_3px_0_rgba(3,48,34,0.85)]"
              >
                التَّيْسِيرُ فِي النَّحْوِ
              </h1>

              <div className="mt-1.5 sm:mt-2 flex items-center justify-center gap-3 sm:gap-4">
                {/* Left Gold Arabesque Flourish */}
                <svg
                  viewBox="0 0 64 20"
                  className="w-10 sm:w-14 h-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10 C14 10 18 3 28 3 C36 3 40 10 56 10 C40 10 36 17 28 17 C18 17 14 10 4 10 Z"
                    fill="#FCD34D"
                  />
                  <circle cx="59" cy="10" r="2.5" fill="#FEF08A" />
                </svg>

                <p
                  dir="rtl"
                  className="font-arabic-display text-lg sm:text-2xl font-bold text-[#FEFCE8] drop-shadow-[0_2px_0_rgba(3,48,34,0.8)]"
                >
                  ( لِلسَّنَةِ الْأُولَى )
                </p>

                {/* Right Gold Arabesque Flourish */}
                <svg
                  viewBox="0 0 64 20"
                  className="w-10 sm:w-14 h-4 shrink-0 scale-x-[-1]"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10 C14 10 18 3 28 3 C36 3 40 10 56 10 C40 10 36 17 28 17 C18 17 14 10 4 10 Z"
                    fill="#FCD34D"
                  />
                  <circle cx="59" cy="10" r="2.5" fill="#FEF08A" />
                </svg>
              </div>
            </div>
          </div>

          {/* Cheerful Cartoon Malay Ustazah Mascot (Full Tudung Labuh + Open Green Book) */}
          <div className="md:absolute md:right-2 lg:right-6 md:-bottom-7 z-10 mt-2 md:mt-0 w-36 sm:w-44 md:w-52 lg:w-56 pointer-events-none">
            <img
              src="./src/assets/images/home_ustazah_mascot.png"
              alt="Ustazah Fatimah memegang buku teks nahu berwarna hijau"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain drop-shadow-[0_8px_16px_rgba(12,56,92,0.22)]"
            />
          </div>
        </div>

        {/* 4 Large Pastel Rounded Menu Cards */}
        <section
          aria-label="Menu utama pembelajaran"
          className="relative z-20 grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5 w-full max-w-5xl mt-1"
        >
          {/* Card 1: Mint Green — Pelajaran (Opens Simplified 12-Lesson Kandungan) */}
          <button
            type="button"
            onClick={onOpenKandungan}
            className="group relative rounded-[28px] p-5 sm:p-6 bg-gradient-to-b from-[#DBFCE6] via-[#C3F7D4] to-[#9EEDBA] border-[3.5px] border-white shadow-[0_12px_26px_rgba(12,86,58,0.16),inset_0_2px_0_rgba(255,255,255,0.85)] hover:-translate-y-1.5 hover:shadow-[0_18px_34px_rgba(12,86,58,0.24)] active:translate-y-0 transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer"
          >
            {/* Glossy 2D Open Book SVG */}
            <div className="w-20 h-16 sm:w-24 sm:h-20 mb-2 flex items-center justify-center group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 120 96" className="w-full h-full drop-shadow-[0_4px_6px_rgba(6,78,59,0.22)]" aria-hidden="true">
                <path
                  d="M12 24 C26 18 46 20 60 30 C74 20 94 18 108 24 L112 76 C95 70 75 72 60 82 C45 72 25 70 8 76 Z"
                  fill="#0D9F50"
                  stroke="#054A25"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M18 18 C32 12 49 15 60 25 C71 15 88 12 102 18 L104 68 C89 62 72 64 60 74 C48 64 31 62 16 68 Z"
                  fill="#FFFFFF"
                  stroke="#065F33"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <path
                  d="M60 25 V74"
                  stroke="#0B7A43"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M27 30 Q41 27 52 33 M27 42 Q41 39 52 45 M27 54 Q41 51 52 57"
                  fill="none"
                  stroke="#86EFAC"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M93 30 Q79 27 68 33 M93 42 Q79 39 68 45 M93 54 Q79 51 68 57"
                  fill="none"
                  stroke="#86EFAC"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span
              dir="rtl"
              className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#0F291E] leading-snug"
            >
              الدَّرْسُ
            </span>
            <span className="mt-0.5 text-sm sm:text-base font-extrabold text-[#163A2B]">
              Pelajaran
            </span>
          </button>

          {/* Card 2: Warm Cream/Peach — Latihan Interaktif */}
          <button
            type="button"
            onClick={onOpenExercises}
            className="group relative rounded-[28px] p-5 sm:p-6 bg-gradient-to-b from-[#FFF7E2] via-[#FDECC4] to-[#FBDDA0] border-[3.5px] border-white shadow-[0_12px_26px_rgba(146,84,12,0.16),inset_0_2px_0_rgba(255,255,255,0.85)] hover:-translate-y-1.5 hover:shadow-[0_18px_34px_rgba(146,84,12,0.24)] active:translate-y-0 transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer"
          >
            {/* Glossy 2D Checklist Clipboard SVG */}
            <div className="w-20 h-16 sm:w-24 sm:h-20 mb-2 flex items-center justify-center group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 110 106" className="w-full h-full drop-shadow-[0_4px_6px_rgba(146,64,14,0.22)]" aria-hidden="true">
                <rect
                  x="22"
                  y="18"
                  width="66"
                  height="78"
                  rx="11"
                  fill="#F59E0B"
                  stroke="#9A3412"
                  strokeWidth="3.5"
                />
                <rect
                  x="29"
                  y="25"
                  width="52"
                  height="64"
                  rx="6"
                  fill="#FFFBEB"
                />
                {/* Top Clip */}
                <path
                  d="M42 18 V14 C42 9 47 6 55 6 C63 6 68 9 68 14 V18 Z"
                  fill="#FBBF24"
                  stroke="#9A3412"
                  strokeWidth="3"
                />
                <rect
                  x="38"
                  y="14"
                  width="34"
                  height="11"
                  rx="5"
                  fill="#F59E0B"
                  stroke="#9A3412"
                  strokeWidth="3"
                />
                {/* Checkmarks & lines */}
                <path
                  d="M36 41 L41 46 L49 36"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line x1="55" y1="41" x2="73" y2="41" stroke="#334155" strokeWidth="4" strokeLinecap="round" />

                <path
                  d="M36 58 L41 63 L49 53"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line x1="55" y1="58" x2="73" y2="58" stroke="#334155" strokeWidth="4" strokeLinecap="round" />

                <path
                  d="M36 75 L41 80 L49 70"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line x1="55" y1="75" x2="70" y2="75" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </div>
            <span
              dir="rtl"
              className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#2E1A07] leading-snug"
            >
              التَّمَارِينُ
            </span>
            <span className="mt-0.5 text-sm sm:text-base font-extrabold text-[#4A2B0C] leading-tight">
              Latihan Interaktif
            </span>
          </button>

          {/* Card 3: Soft Lavender — Ulang Kaji (Rumusan Visual / Review) */}
          <button
            type="button"
            onClick={onOpenReview}
            className="group relative rounded-[28px] p-5 sm:p-6 bg-gradient-to-b from-[#F5EAFF] via-[#EBD6FF] to-[#DFBFFF] border-[3.5px] border-white shadow-[0_12px_26px_rgba(107,33,168,0.16),inset_0_2px_0_rgba(255,255,255,0.85)] hover:-translate-y-1.5 hover:shadow-[0_18px_34px_rgba(107,33,168,0.24)] active:translate-y-0 transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer"
          >
            {/* Glossy 2D Purple Refresh Cycle SVG */}
            <div className="w-20 h-16 sm:w-24 sm:h-20 mb-2 flex items-center justify-center group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 110 100" className="w-full h-full drop-shadow-[0_4px_6px_rgba(107,33,168,0.25)]" aria-hidden="true">
                <defs>
                  <linearGradient id="revPurple" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C084FC" />
                    <stop offset="100%" stopColor="#7E22CE" />
                  </linearGradient>
                </defs>
                {/* Top Arc Arrow */}
                <path
                  d="M28 48 A28 28 0 0 1 78 30 L85 23 L87 44 L66 42 L72 36 A19 19 0 0 0 37 48 Z"
                  fill="url(#revPurple)"
                  stroke="#581C87"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                {/* Bottom Arc Arrow */}
                <path
                  d="M82 52 A28 28 0 0 1 32 70 L25 77 L23 56 L44 58 L38 64 A19 19 0 0 0 73 52 Z"
                  fill="url(#revPurple)"
                  stroke="#581C87"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span
              dir="rtl"
              className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#2A1042] leading-snug"
            >
              الْمُرَاجَعَةُ
            </span>
            <span className="mt-0.5 text-sm sm:text-base font-extrabold text-[#3E1863]">
              Ulang Kaji
            </span>
          </button>

          {/* Card 4: Soft Sky-Blue — Kemajuan Saya */}
          <button
            type="button"
            onClick={onOpenProgress}
            className="group relative rounded-[28px] p-5 sm:p-6 bg-gradient-to-b from-[#E5F7FF] via-[#C8EEFF] to-[#A4E0FF] border-[3.5px] border-white shadow-[0_12px_26px_rgba(3,105,161,0.16),inset_0_2px_0_rgba(255,255,255,0.85)] hover:-translate-y-1.5 hover:shadow-[0_18px_34px_rgba(3,105,161,0.24)] active:translate-y-0 transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer"
          >
            {/* Glossy 2D Rising Bar Chart + Upward Arrow SVG */}
            <div className="w-20 h-16 sm:w-24 sm:h-20 mb-2 flex items-center justify-center group-hover:scale-105 transition-transform">
              <svg viewBox="0 0 120 100" className="w-full h-full drop-shadow-[0_4px_6px_rgba(3,105,161,0.24)]" aria-hidden="true">
                <defs>
                  <linearGradient id="barBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0284C7" />
                  </linearGradient>
                </defs>
                {/* 3 Rising Bars */}
                <rect x="24" y="64" width="18" height="24" rx="4" fill="url(#barBlue)" stroke="#075985" strokeWidth="2.6" />
                <rect x="51" y="50" width="18" height="38" rx="4" fill="url(#barBlue)" stroke="#075985" strokeWidth="2.6" />
                <rect x="78" y="34" width="18" height="54" rx="4" fill="url(#barBlue)" stroke="#075985" strokeWidth="2.6" />
                {/* Sweeping Growth Arrow */}
                <path
                  d="M22 48 Q54 38 82 18"
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
                <path
                  d="M22 48 Q54 38 82 18"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <polygon
                  points="93,11 73,13 84,29"
                  fill="#0EA5E9"
                  stroke="#075985"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span
              dir="rtl"
              className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#0C2A42] leading-snug"
            >
              تَقَدُّمِي
            </span>
            <span className="mt-0.5 text-sm sm:text-base font-extrabold text-[#123D5E] leading-tight">
              Kemajuan Saya
            </span>
            {completedCount > 0 && (
              <span className="mt-1 text-[11px] font-bold text-[#0369A1] tabular-nums">
                {completedCount}/12 bab dikuasai
              </span>
            )}
          </button>
        </section>

        {/* Cheerful Glossy Golden-Orange "Mula" Primary CTA Button */}
        <div className="relative z-20 mt-6 sm:mt-8 flex items-center justify-center gap-3 sm:gap-5">
          {/* Playful Golden Spark Lines (Left) */}
          <svg
            viewBox="0 0 36 56"
            className="w-7 h-11 sm:w-9 sm:h-14 shrink-0"
            aria-hidden="true"
          >
            <line x1="28" y1="10" x2="10" y2="2" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="26" y1="28" x2="4" y2="28" stroke="#F97316" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="28" y1="46" x2="10" y2="54" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
          </svg>

          <button
            type="button"
            onClick={onStartLesson}
            className="group relative inline-flex items-center justify-center gap-4 px-8 sm:px-14 py-3 sm:py-3.5 rounded-full bg-gradient-to-b from-[#FFE05D] via-[#FDB21A] to-[#F27405] border-4 border-white shadow-[0_10px_28px_rgba(180,83,9,0.42),0_0_0_2px_rgba(245,158,11,0.5),inset_0_3px_6px_rgba(255,255,255,0.75)] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
          >
            {/* Glossy Top Reflection Pill */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-1.5 h-3.5 rounded-full bg-white/45"
            />

            {/* Circular Glossy Crimson Play Icon */}
            <span className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[#F43F34] to-[#B91C1C] border-[2.5px] border-white shadow-[0_3px_8px_rgba(127,29,29,0.4)] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Play className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-white translate-x-0.5" />
            </span>

            <span className="relative text-2xl sm:text-3xl font-black tracking-wide text-[#5C2604] [text-shadow:0_2px_0_rgba(255,248,220,0.9)]">
              Mula
            </span>
          </button>

          {/* Playful Golden Spark Lines (Right) */}
          <svg
            viewBox="0 0 36 56"
            className="w-7 h-11 sm:w-9 sm:h-14 shrink-0 scale-x-[-1]"
            aria-hidden="true"
          >
            <line x1="28" y1="10" x2="10" y2="2" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="26" y1="28" x2="4" y2="28" stroke="#F97316" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="28" y1="46" x2="10" y2="54" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        </div>

        {/* Subtle Current Chapter Caption on Emerald Band */}
        <p className="relative z-20 mt-2 text-xs sm:text-sm font-semibold text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
          Pelajaran {currentLessonId} daripada {ALL_LESSONS.length} sedia dimulakan
        </p>
      </main>

      {/* Bottom Corner Decorative Illustrations (Anchored Cleanly on the Emerald Wave Band) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute left-3 md:left-6 bottom-2 z-10 w-36 md:w-44 lg:w-52"
      >
        <img
          src="./src/assets/images/home_books_quill.png"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-auto object-contain drop-shadow-[0_8px_14px_rgba(3,48,34,0.38)]"
        />
      </div>

      {/* Golden Islamic Lantern (Positioned cleanly left of the Floating Ustazah Icon so they never collide) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute right-24 sm:right-44 md:right-52 bottom-2 z-10 w-18 md:w-22 lg:w-26"
      >
        <div className="relative">
          <div className="absolute inset-4 rounded-full bg-[#FDE047]/45 blur-xl" />
          <img
            src="./src/assets/images/home_gold_lantern.png"
            alt=""
            referrerPolicy="no-referrer"
            className="relative w-full h-auto object-contain drop-shadow-[0_8px_16px_rgba(3,48,34,0.4)]"
          />
        </div>
      </div>

      {/* App Info Modal */}
      {showInfoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-info-title"
          className="fixed inset-0 z-50 bg-[#0F2438]/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowInfoModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border-2 border-[#C9E5FA] shadow-[0_24px_60px_rgba(12,56,92,0.28)] p-6 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  dir="rtl"
                  className="font-arabic-display text-2xl font-bold text-[#0B6E4F]"
                >
                  التَّيْسِيرُ فِي النَّحْوِ
                </p>
                <h2
                  id="home-info-title"
                  className="text-base font-bold text-[#18221F]"
                >
                  Nahu Tingkatan 1 · Yayasan Islam Kelantan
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
              Aplikasi pembelajaran nahu Arab interaktif mengikut silibus rasmi{" "}
              <strong className="text-[#18221F]">
                At-Taysir fi An-Nahwi (Tingkatan 1)
              </strong>
              . Merangkumi kesemua 12 pelajaran lengkap dengan audio bacaan
              karaoke, nota kaedah berwarna, rumusan visual, latihan interaktif,
              dan bimbingan suara bersama Ustazah Fatimah.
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
