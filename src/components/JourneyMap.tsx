import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Headphones,
  Home,
  Info,
  Star,
  X,
} from "lucide-react";
import { ALL_LESSONS } from "../data/lessons";
import type { LessonProgress } from "../types/lesson";

interface JourneyMapProps {
  currentLessonId: number;
  showHarakat: boolean;
  progressMap: Record<number, LessonProgress>;
  onSelectLesson: (lessonId: number) => void;
  onGoHome: () => void;
  onOpenRecite: () => void;
}

const KANDUNGAN_TITLES: Record<number, string> = {
  1: "Bahagian Perkataan (Ism, Fi'il & Harf)",
  2: "Jenis-Jenis Kata Kerja (Madhi, Mudhari' & Amr)",
  3: "Kata Nama Muzakkar (Lelaki) & Muannath (Perempuan)",
  4: "Kata Nama Nyata (Zahir) & Kata Ganti Nama (Dhamir)",
  5: "Pembahagian Dhamir (Orang Pertama, Kedua & Ketiga)",
  6: "Bilangan Kata Nama (Mufrad, Muthanna & Jamak)",
  7: "Ayat Nama (Jumlah Ismiyyah) & Ayat Kerja (Jumlah Fi'liyyah)",
  8: "Mubtada' (Subjek) & Khabar (Predikat)",
  9: "Al-Fa'il (Pelaku Perbuatan)",
  10: "Al-Maf'ul Bih (Yang dibuat)",
  11: "Al-Ism Al-Majrur (Kata Nama Selepas Kata Sendi)",
  12: "Zarf Zaman (Keterangan Masa) & Zarf Makan (Keterangan Tempat)",
};

const BADGE_GRADIENTS = [
  // 1, 5, 9 — Glossy Green
  "from-[#2ED04C] via-[#139F35] to-[#086E22] border-[#0C6A22] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6),0_2px_4px_rgba(8,110,34,0.38)]",
  // 2, 6, 10 — Glossy Blue
  "from-[#3AA4FF] via-[#1474EA] to-[#0A4AB2] border-[#0A44A0] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6),0_2px_4px_rgba(10,74,178,0.38)]",
  // 3, 7, 11 — Glossy Purple
  "from-[#BA4CF8] via-[#8B24D4] to-[#5E119B] border-[#57118E] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6),0_2px_4px_rgba(94,17,155,0.38)]",
  // 4, 8, 12 — Glossy Orange
  "from-[#FF8C24] via-[#F3550B] to-[#C23604] border-[#B23204] shadow-[inset_0_2px_3px_rgba(255,255,255,0.6),0_2px_4px_rgba(194,54,4,0.38)]",
];

export function JourneyMap({
  currentLessonId,
  progressMap,
  onSelectLesson,
  onGoHome,
  onOpenRecite,
}: JourneyMapProps) {
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showActionMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        actionMenuRef.current &&
        !actionMenuRef.current.contains(e.target as Node)
      ) {
        setShowActionMenu(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [showActionMenu]);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip flex flex-col justify-between bg-[#BEE6FF] select-none">
      {/* Full-viewport Sky-Blue Mosque & Lush Garden Backdrop */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <img
          src="./src/assets/images/kandungan_garden_bg_1795980112248.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom"
        />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#6CC4FA]/35 to-transparent" />
      </div>

      {/* Top Header: YIK Crest (Left) + Ornate "Kandungan" Plaque (Center) + 3 Glossy Circular Buttons (Right) */}
      <header className="relative z-30 w-full max-w-7xl mx-auto px-4 sm:px-7 pt-3 sm:pt-4 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Top-Left: Yayasan Islam Kelantan Crest & Bilingual Title */}
        <button
          type="button"
          onClick={onGoHome}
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
              className="font-arabic-display text-base sm:text-xl font-bold text-[#0F2438] leading-snug drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]"
            >
              المؤسسة الإسلامية بكلنتان
            </span>
            <div className="h-[2px] w-full bg-[#1C3A57]/80 my-0.5 rounded-full" />
            <span className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.06em] text-[#0F2438] uppercase">
              YAYASAN ISLAM KELANTAN
            </span>
          </div>
        </button>

        {/* Top-Center: Ornate Deep-Emerald "Kandungan" Scalloped Plaque with Gold Side Flourishes */}
        <div className="col-span-2 md:col-span-1 order-3 md:order-2 flex items-center justify-center">
          <div className="relative w-[300px] sm:w-[390px] lg:w-[440px] h-[68px] sm:h-[80px] flex items-center justify-center drop-shadow-[0_6px_14px_rgba(7,68,48,0.28)]">
            <svg
              viewBox="0 0 480 96"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="kandunganGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0E8845" />
                  <stop offset="55%" stopColor="#086631" />
                  <stop offset="100%" stopColor="#044B23" />
                </linearGradient>
                <linearGradient id="kandunganGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFF2A0" />
                  <stop offset="40%" stopColor="#F5B82E" />
                  <stop offset="75%" stopColor="#D6870C" />
                  <stop offset="100%" stopColor="#FDE27E" />
                </linearGradient>
              </defs>

              {/* Left Gold Arabesque Flourish */}
              <path
                d="M8 48 C24 46 34 30 50 28 C58 27 64 34 58 41 C52 47 42 42 42 48 C42 54 52 49 58 55 C64 62 58 69 50 68 C34 66 24 50 8 48 Z"
                fill="url(#kandunganGold)"
                stroke="#9E5E05"
                strokeWidth="2.2"
              />
              {/* Right Gold Arabesque Flourish */}
              <path
                d="M472 48 C456 46 446 30 430 28 C422 27 416 34 422 41 C428 47 438 42 438 48 C438 54 428 49 422 55 C416 62 422 69 430 68 C446 66 456 50 472 48 Z"
                fill="url(#kandunganGold)"
                stroke="#9E5E05"
                strokeWidth="2.2"
              />

              {/* Outer Gold Scalloped Banner Frame */}
              <path
                d="M95 10 H385 C402 10 412 22 424 30 C432 36 436 42 436 48 C436 54 432 60 424 66 C412 74 402 86 385 86 H95 C78 86 68 74 56 66 C48 60 44 54 44 48 C44 42 48 36 56 30 C68 22 78 10 95 10 Z"
                fill="url(#kandunganGold)"
                stroke="#9E5E05"
                strokeWidth="2.5"
              />
              {/* Inner Deep-Emerald Banner Body */}
              <path
                d="M98 17 H382 C397 17 406 27 416 34 C423 39 426 43 426 48 C426 53 423 57 416 62 C406 69 397 79 382 79 H98 C83 79 74 69 64 62 C57 57 54 53 54 48 C54 43 57 39 64 34 C74 27 83 17 98 17 Z"
                fill="url(#kandunganGreen)"
              />
              {/* Side Accent Leaves Inside Plaque */}
              <circle cx="72" cy="48" r="5" fill="#FDE047" opacity="0.9" />
              <circle cx="408" cy="48" r="5" fill="#FDE047" opacity="0.9" />
            </svg>

            <h1 className="relative z-10 text-2xl sm:text-4xl font-black tracking-wide text-white drop-shadow-[0_3px_0_rgba(3,48,24,0.85)]">
              Kandungan
            </h1>
          </div>
        </div>

        {/* Top-Right: 3 Glossy Circular Icon Buttons (Home, Info, Audio/Back) */}
        <div
          ref={actionMenuRef}
          className="relative order-2 md:order-3 flex items-center gap-2 sm:gap-2.5 justify-self-end"
        >
          {/* 1. Home */}
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Kembali ke Halaman Utama"
            title="Halaman Utama"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-[#2B82D8] to-[#114E9E] border-2 border-white shadow-[0_4px_12px_rgba(17,78,158,0.35)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Home className="w-5 h-5" />
          </button>

          {/* 2. Info */}
          <button
            type="button"
            onClick={() => {
              setShowActionMenu(false);
              setShowInfoModal(true);
            }}
            aria-label="Maklumat aplikasi"
            title="Maklumat Aplikasi"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-[#1D6CC8] to-[#0B3C82] border-2 border-white shadow-[0_4px_12px_rgba(11,60,130,0.35)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Info className="w-5 h-5" />
          </button>

          {/* 3. Audio / Back Menu */}
          <button
            type="button"
            onClick={() => setShowActionMenu((v) => !v)}
            aria-label="Studio Bacaan dan Kembali ke Pelajaran"
            title="Audio Bacaan & Sambung Pelajaran"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-b from-[#EE4336] to-[#B91C1C] border-2 border-white shadow-[0_4px_12px_rgba(185,28,28,0.35)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Headphones className="w-5 h-5" />
          </button>

          {showActionMenu && (
            <div className="absolute right-0 top-13 w-60 rounded-2xl bg-white/98 backdrop-blur-md border-2 border-[#C9E5FA] shadow-[0_16px_40px_rgba(12,56,92,0.22)] p-3 z-40 text-left space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-[#E6EEF5]">
                <span className="text-xs font-bold uppercase tracking-wide text-[#0F4C81]">
                  Pintas Cepat
                </span>
                <button
                  type="button"
                  onClick={() => setShowActionMenu(false)}
                  aria-label="Tutup menu"
                  className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowActionMenu(false);
                  onOpenRecite();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] text-xs font-bold transition-colors cursor-pointer"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                <span>Studio Bacaan Audio</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowActionMenu(false);
                  onSelectLesson(currentLessonId);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] text-xs font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Sambung Bab {currentLessonId}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Stage: Left Ustazah + Golden Book Plaque | Right 12 Lesson Bars */}
      <main className="relative z-20 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-7 pt-2 pb-24 sm:pb-20 lg:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-4 items-end">
        {/* Left Column: Cheerful Cartoon Ustazah Fatimah + Golden-Cream Book Plaque */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col items-center justify-end lg:self-end order-2 lg:order-1 mt-2 lg:mt-0">
          {/* Ustazah Mascot pointing warmly toward the 12 lessons */}
          <div className="relative w-44 sm:w-52 lg:w-64 xl:w-72 -mb-8 sm:-mb-10 z-10 pointer-events-none">
            <img
              src="./src/assets/images/kandungan_ustazah_pointing.png"
              alt="Ustazah Fatimah memegang kitab hijau sambil menunjuk ke senarai 12 pelajaran"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain drop-shadow-[0_10px_18px_rgba(12,56,92,0.22)]"
            />
          </div>

          {/* Warm Golden-Cream Ornate Scalloped Book Plaque with Open Book & Leafy Accents */}
          <div className="relative z-20 w-[260px] sm:w-[290px] lg:w-full max-w-[300px] aspect-[300/156] flex items-center justify-center drop-shadow-[0_10px_18px_rgba(92,52,8,0.28)]">
            <svg
              viewBox="0 0 320 170"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="creamPlaqueBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFF7D4" />
                  <stop offset="55%" stopColor="#FDE293" />
                  <stop offset="100%" stopColor="#F5BD4E" />
                </linearGradient>
                <linearGradient id="creamPlaqueBorder" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F2A71B" />
                  <stop offset="100%" stopColor="#B86606" />
                </linearGradient>
              </defs>

              {/* Green Leaf Accents tucked behind corners */}
              <path
                d="M36 52 C18 40 16 24 30 22 C44 20 52 38 48 52 Z"
                fill="#48B82E"
                stroke="#1E6B10"
                strokeWidth="2"
              />
              <path
                d="M284 52 C302 40 304 24 290 22 C276 20 268 38 272 52 Z"
                fill="#48B82E"
                stroke="#1E6B10"
                strokeWidth="2"
              />
              <path
                d="M42 132 C20 132 14 148 28 156 C44 162 56 146 52 134 Z"
                fill="#52C434"
                stroke="#1E6B10"
                strokeWidth="2"
              />
              <path
                d="M278 132 C300 132 306 148 292 156 C276 162 264 146 268 134 Z"
                fill="#52C434"
                stroke="#1E6B10"
                strokeWidth="2"
              />

              {/* Outer Golden Scalloped Plaque */}
              <path
                d="M160 18 C206 18 242 28 264 46 C288 46 306 66 306 94 C306 124 286 144 260 144 C236 156 200 162 160 162 C120 162 84 156 60 144 C34 144 14 124 14 94 C14 66 32 46 56 46 C78 28 114 18 160 18 Z"
                fill="url(#creamPlaqueBg)"
                stroke="url(#creamPlaqueBorder)"
                strokeWidth="5"
              />
              {/* Delicate Inner Hairline Trim */}
              <path
                d="M160 25 C202 25 236 34 257 51 C279 51 297 69 297 94 C297 119 279 136 255 136 C233 148 198 154 160 154 C122 154 87 148 65 136 C41 136 23 119 23 94 C23 69 41 51 63 51 C84 34 118 25 160 25 Z"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.65"
                strokeWidth="2"
              />

              {/* Illustrated Open Book Icon Perched at Top Center */}
              <g transform="translate(124, 6)">
                <path
                  d="M4 12 C16 8 28 10 36 16 C44 10 56 8 68 12 L72 38 C59 34 45 36 36 42 C27 36 13 34 0 38 Z"
                  fill="#1E40AF"
                  stroke="#0F2460"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M7 9 C18 5 29 7 36 13 C43 7 54 5 65 9 L67 34 C56 30 44 32 36 37 C28 32 16 30 5 34 Z"
                  fill="#FFFFFF"
                  stroke="#1E3A8A"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <line x1="36" y1="13" x2="36" y2="37" stroke="#1E3A8A" strokeWidth="1.8" />
                <line x1="12" y1="16" x2="30" y2="18" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="12" y1="22" x2="30" y2="24" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="42" y1="18" x2="60" y2="16" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="42" y1="24" x2="60" y2="22" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </svg>

            {/* Plaque Arabic Text */}
            <div className="relative z-10 text-center px-5 pt-7">
              <p
                dir="rtl"
                className="font-arabic-display text-2xl sm:text-[26px] font-bold text-[#086333] leading-snug drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]"
              >
                التَّيْسِيرُ فِي النَّحْوِ
              </p>
              <p
                dir="rtl"
                className="font-arabic-display text-base sm:text-lg font-bold text-[#1E293B] mt-0.5"
              >
                ( لِلسَّنَةِ الْأُولَى )
              </p>
            </div>
          </div>
        </aside>

        {/* Center-Right Column: 12 Glossy Cream-Gold Rounded Lesson Bars */}
        <section
          aria-label="Senarai 12 Pelajaran Nahu Tingkatan 1"
          className="lg:col-span-8 xl:col-span-9 order-1 lg:order-2 w-full max-w-3xl mx-auto lg:mx-0 lg:pr-12 xl:pr-20 space-y-2"
        >
          {ALL_LESSONS.map((lesson, idx) => {
            const prog = progressMap[lesson.id];
            const stars = prog?.stars ?? 0;
            const isCurrent = lesson.id === currentLessonId;
            const badgeStyle = BADGE_GRADIENTS[idx % BADGE_GRADIENTS.length];
            const displayTitle = KANDUNGAN_TITLES[lesson.id] ?? lesson.titleBm;

            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onSelectLesson(lesson.id)}
                className={`group relative w-full rounded-full p-1 pr-3.5 sm:pr-4 bg-gradient-to-b from-[#FFFDF2] via-[#FFF4CE] to-[#FCE39E] border-2 transition-all duration-150 flex items-center justify-between gap-2.5 sm:gap-3.5 text-left cursor-pointer hover:scale-[1.012] hover:brightness-[1.03] active:scale-[0.995] ${
                  isCurrent
                    ? "border-[#D97706] shadow-[0_5px_16px_rgba(180,83,9,0.28),inset_0_2px_0_rgba(255,255,255,0.95)] ring-2 ring-[#FDE047]/70"
                    : "border-[#D99B26] shadow-[0_4px_10px_rgba(133,82,12,0.18),inset_0_2px_0_rgba(255,255,255,0.9)]"
                }`}
              >
                {/* Left Side: Glossy Colorful Numbered Oval Badge + Bold Dark Navy Lesson Title */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <span
                    className={`relative w-11 sm:w-12 h-8 sm:h-8.5 rounded-full bg-gradient-to-b border flex items-center justify-center shrink-0 text-white font-black text-base sm:text-lg tabular-nums ${badgeStyle}`}
                  >
                    {/* Top Gloss Sheen on Number Badge */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2 top-0.5 h-2.5 rounded-full bg-white/35"
                    />
                    <span className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
                      {lesson.id}
                    </span>
                  </span>

                  <span className="text-[13px] sm:text-[15px] md:text-base font-extrabold text-[#0F2442] group-hover:text-[#085A34] transition-colors truncate leading-tight">
                    {displayTitle}
                  </span>
                </div>

                {/* Right Side: Subtle Stars / Checkmark for Completed Chapters */}
                {stars > 0 ? (
                  <div
                    className="flex items-center gap-1 shrink-0"
                    aria-label={`Selesai dengan ${stars} daripada 3 bintang`}
                  >
                    <div className="hidden sm:flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= stars
                              ? "fill-[#D97706] text-[#B45309]"
                              : "text-[#D9B872]"
                          }`}
                        />
                      ))}
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-[#0B7A43] shrink-0" />
                  </div>
                ) : isCurrent ? (
                  <span className="hidden sm:inline-block text-[11px] font-bold text-[#9A5207] shrink-0">
                    Aktif
                  </span>
                ) : null}
              </button>
            );
          })}
        </section>
      </main>

      {/* App Info Modal */}
      {showInfoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kandungan-info-title"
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
                  id="kandungan-info-title"
                  className="text-base font-bold text-[#18221F]"
                >
                  Kandungan 12 Pelajaran · Tingkatan 1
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
              Pilih mana-mana daripada 12 pelajaran buku teks{" "}
              <strong className="text-[#18221F]">
                At-Taysir fi An-Nahwi (Yayasan Islam Kelantan)
              </strong>{" "}
              untuk belajar dengan bacaan audio karaoke, nota kaedah berwarna,
              rumusan visual, latihan interaktif, dan bimbingan suara Ustazah
              Fatimah.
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
