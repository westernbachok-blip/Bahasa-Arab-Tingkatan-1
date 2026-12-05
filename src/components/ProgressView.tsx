import { useState } from "react";
import {
  ArrowRight,
  ClipboardCheck,
  Home,
  Info,
  List,
  Star,
  X,
} from "lucide-react";
import { ALL_LESSONS, getArabic } from "../data/lessons";
import type { LessonProgress } from "../types/lesson";
import { ConceptIcon2D } from "./OrnateLessonFrame";

interface ProgressViewProps {
  currentLessonId: number;
  showHarakat: boolean;
  progressMap: Record<number, LessonProgress>;
  onSelectLesson: (lessonId: number) => void;
  onStartExercise: (lessonId: number) => void;
  onGoHome: () => void;
  onOpenKandungan: () => void;
}

const BADGE_GRADIENTS = [
  "from-[#2ED04C] via-[#139F35] to-[#086E22] border-[#0C6A22]",
  "from-[#3AA4FF] via-[#1474EA] to-[#0A4AB2] border-[#0A44A0]",
  "from-[#BA4CF8] via-[#8B24D4] to-[#5E119B] border-[#57118E]",
  "from-[#FF8C24] via-[#F3550B] to-[#C23604] border-[#B23204]",
];

type ProgressFilter = "all" | "stars" | "mastered";

export function ProgressView({
  currentLessonId,
  showHarakat,
  progressMap,
  onSelectLesson,
  onStartExercise,
  onGoHome,
  onOpenKandungan,
}: ProgressViewProps) {
  const [filterMode, setFilterMode] = useState<ProgressFilter>("all");
  const [showInfoModal, setShowInfoModal] = useState(false);

  const totalLessons = ALL_LESSONS.length;
  const maxStars = totalLessons * 3;
  const totalStars = ALL_LESSONS.reduce(
    (sum, lesson) => sum + (progressMap[lesson.id]?.stars ?? 0),
    0
  );
  const completedCount = ALL_LESSONS.filter(
    (lesson) => (progressMap[lesson.id]?.stars ?? 0) > 0
  ).length;
  const completionPct = Math.round((completedCount / totalLessons) * 100);

  const visibleLessons = ALL_LESSONS.filter((lesson) => {
    const stars = progressMap[lesson.id]?.stars ?? 0;
    if (filterMode === "stars") return stars > 0;
    if (filterMode === "mastered") return stars >= 2;
    return true;
  });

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
      <header className="relative z-30 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Top-Left: Unmodified Transparent Official YIK Logo */}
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

        {/* Top-Right: 3 Glossy Circular Icon Buttons (Home, Info, Kandungan) */}
        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Halaman Utama"
            title="Halaman Utama"
            className="w-10 h-10 rounded-full bg-gradient-to-b from-[#2B82D8] to-[#114E9E] border-2 border-white shadow-[0_4px_10px_rgba(17,78,158,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Home className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            aria-label="Maklumat kemajuan"
            title="Maklumat Kemajuan"
            className="w-10 h-10 rounded-full bg-gradient-to-b from-[#1D6CC8] to-[#0B3C82] border-2 border-white shadow-[0_4px_10px_rgba(11,60,130,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <Info className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenKandungan}
            aria-label="Kembali ke Kandungan"
            title="Senarai 12 Kandungan"
            className="w-10 h-10 rounded-full bg-gradient-to-b from-[#EE4336] to-[#B91C1C] border-2 border-white shadow-[0_4px_10px_rgba(185,28,28,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <List className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main 2-Column Progress Stage */}
      <main className="relative z-20 max-w-7xl mx-auto px-3 sm:px-6 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: Frosted Navigation Card + Cartoon Ustazah Fatimah & Books */}
        <aside className="lg:col-span-3 flex flex-col items-center lg:items-stretch gap-5">
          {/* Frosted Sidebar Menu */}
          <nav
            aria-label="Penapis kemajuan"
            className="w-full rounded-[24px] bg-white/80 backdrop-blur-md border-2 border-white shadow-[0_10px_26px_rgba(12,56,92,0.14)] p-2.5 space-y-2"
          >
            {/* 1. Kemajuan Saya (All 12) */}
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={`w-full px-3.5 py-2.5 rounded-2xl border-2 text-sm font-extrabold flex items-center gap-2.5 transition-all cursor-pointer ${
                filterMode === "all"
                  ? "bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[#F5B82E] text-white shadow-md"
                  : "bg-gradient-to-b from-white to-[#F0F7FD] border-white text-[#14253B] hover:brightness-95"
              }`}
            >
              <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0" aria-hidden="true">
                <rect x="3" y="16" width="5" height="9" rx="1.5" fill="#FDE047" />
                <rect x="11" y="11" width="5" height="14" rx="1.5" fill="#4ADE80" />
                <rect x="19" y="5" width="5" height="20" rx="1.5" fill="#38BDF8" />
              </svg>
              <span>Kemajuan Saya</span>
            </button>

            {/* 2. Kandungan */}
            <button
              type="button"
              onClick={onOpenKandungan}
              className="w-full px-3.5 py-2.5 rounded-2xl border-2 bg-gradient-to-b from-white to-[#F0F7FD] border-white text-[#14253B] hover:brightness-95 text-sm font-extrabold flex items-center gap-2.5 transition-all cursor-pointer shadow-xs"
            >
              <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0" aria-hidden="true">
                <path d="M3 8 C8 6 12 7 14 10 C16 7 20 6 25 8 V22 C20 20 16 21 14 24 C12 21 8 20 3 22 Z" fill="#C084FC" stroke="#581C87" strokeWidth="1.8" strokeLinejoin="round" />
                <line x1="14" y1="10" x2="14" y2="24" stroke="#581C87" strokeWidth="1.8" />
              </svg>
              <span>Kandungan</span>
            </button>

            {/* 3. Bintang Penguasaan */}
            <button
              type="button"
              onClick={() => setFilterMode("stars")}
              className={`w-full px-3.5 py-2.5 rounded-2xl border-2 text-sm font-extrabold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                filterMode === "stars"
                  ? "bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[#F5B82E] text-white shadow-md"
                  : "bg-gradient-to-b from-white to-[#F0F7FD] border-white text-[#14253B] hover:brightness-95 shadow-xs"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <polygon points="14,3 17.2,10 25,11 19.2,16.2 20.8,24 14,20.2 7.2,24 8.8,16.2 3,11 10.8,10" fill="#FBBF24" stroke="#B45309" strokeWidth="1.6" strokeLinejoin="round" />
                </svg>
                <span>Bintang Penguasaan</span>
              </span>
              <span className={`text-xs tabular-nums ${filterMode === "stars" ? "text-[#FDE047]" : "text-[#D97706]"}`}>
                {totalStars}
              </span>
            </button>

            {/* 4. Pencapaian */}
            <button
              type="button"
              onClick={() => setFilterMode("mastered")}
              className={`w-full px-3.5 py-2.5 rounded-2xl border-2 text-sm font-extrabold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                filterMode === "mastered"
                  ? "bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[#F5B82E] text-white shadow-md"
                  : "bg-gradient-to-b from-white to-[#F0F7FD] border-white text-[#14253B] hover:brightness-95 shadow-xs"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <path d="M8 5 H20 V12 C20 16 17.5 19 14 19 C10.5 19 8 16 8 12 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.6" />
                  <path d="M8 7 H4 C4 12 6 14 8 14 M20 7 H24 C24 12 22 14 20 14" fill="none" stroke="#B45309" strokeWidth="1.8" />
                  <rect x="12" y="19" width="4" height="4" fill="#B45309" />
                  <rect x="9" y="23" width="10" height="2.5" rx="1" fill="#92400E" />
                </svg>
                <span>Pencapaian</span>
              </span>
              <span className={`text-xs tabular-nums ${filterMode === "mastered" ? "text-[#FDE047]" : "text-[#0B6E4F]"}`}>
                {completionPct}%
              </span>
            </button>
          </nav>

          {/* Cheerful Cartoon Ustazah Fatimah Mascot & Stacked Books */}
          <div className="hidden lg:flex flex-col items-center pt-2 pointer-events-none">
            <img
              src="./src/assets/images/kandungan_ustazah_pointing.png"
              alt="Ustazah Fatimah memberi semangat kemajuan belajar"
              referrerPolicy="no-referrer"
              className="w-60 h-auto object-contain drop-shadow-[0_10px_18px_rgba(12,56,92,0.22)] -mb-10 relative z-10"
            />
            <img
              src="./src/assets/images/home_books_quill.png"
              alt=""
              referrerPolicy="no-referrer"
              className="w-44 h-auto object-contain drop-shadow-[0_8px_14px_rgba(12,56,92,0.2)] relative z-20"
            />
          </div>
        </aside>

        {/* RIGHT DASHBOARD PANEL: Purple Tab + Top Stats Card + 12 Chapter Rows */}
        <section className="lg:col-span-9 relative pt-6">
          {/* Floating Glossy Purple "Kemajuan Saya" Header Tab */}
          <div className="absolute top-0 left-3 sm:left-5 z-20 inline-flex items-center gap-2.5 px-6 sm:px-7 py-2 rounded-t-2xl rounded-br-3xl bg-gradient-to-b from-[#9333EA] via-[#6D28D9] to-[#4C1D95] border-2 border-[#FDE047] shadow-[0_6px_16px_rgba(76,29,149,0.32)]">
            <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0" aria-hidden="true">
              <rect x="4" y="18" width="6" height="10" rx="2" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" />
              <rect x="13" y="12" width="6" height="16" rx="2" fill="#38BDF8" stroke="#075985" strokeWidth="1.5" />
              <rect x="22" y="5" width="6" height="23" rx="2" fill="#60A5FA" stroke="#1E3A8A" strokeWidth="1.5" />
            </svg>
            <h1 className="text-lg sm:text-xl font-black tracking-wide text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
              Kemajuan Saya
            </h1>
          </div>

          {/* Main Frosted Sky-White Dashboard Container */}
          <div className="rounded-[26px] bg-white/85 backdrop-blur-md border-[3px] border-white shadow-[0_14px_34px_rgba(12,56,92,0.16)] p-4 sm:p-5 pt-8 sm:pt-9 space-y-4">
            {/* Top Stats Summary Card with Books & Quill Decoration */}
            <div className="relative rounded-[20px] bg-gradient-to-r from-[#FFFFFF] via-[#F8FCFF] to-[#EEF8FF] border-2 border-[#CBE6FA] p-4 sm:p-5 shadow-xs overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1 space-y-4">
                  {/* 3 Large Visual Stat Counters */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:divide-x sm:divide-[#D7E9F7]">
                    {/* Stat 1: Bab Dikuasai */}
                    <div className="flex items-center gap-3">
                      <svg viewBox="0 0 44 40" className="w-10 h-9 shrink-0" aria-hidden="true">
                        <path d="M4 9 C11 6 18 7 22 12 C26 7 33 6 40 9 V32 C33 29 26 30 22 35 C18 30 11 29 4 32 Z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" strokeLinejoin="round" />
                        <line x1="22" y1="12" x2="22" y2="35" stroke="#1D4ED8" strokeWidth="2.5" />
                        <line x1="9" y1="15" x2="17" y2="16" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
                        <line x1="9" y1="22" x2="17" y2="23" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
                        <line x1="27" y1="16" x2="35" y2="15" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
                        <line x1="27" y1="23" x2="35" y2="22" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                      <div>
                        <p className="text-xs font-bold text-[#475569]">Bab Dikuasai</p>
                        <p className="text-2xl font-black text-[#0B6E4F] tabular-nums leading-tight">
                          {completedCount}
                          <span className="text-sm font-bold text-[#64748B]">/{totalLessons}</span>
                        </p>
                      </div>
                    </div>

                    {/* Stat 2: Bintang Penguasaan */}
                    <div className="flex items-center gap-3 sm:pl-4">
                      <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
                        <polygon
                          points="22,4 27.5,15.5 40,17 30.8,25.5 33,38 22,32 11,38 13.2,25.5 4,17 16.5,15.5"
                          fill="#FBBF24"
                          stroke="#D97706"
                          strokeWidth="2.4"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <div>
                        <p className="text-xs font-bold text-[#475569]">Bintang Penguasaan</p>
                        <p className="text-2xl font-black text-[#EA580C] tabular-nums leading-tight">
                          {totalStars}
                          <span className="text-sm font-bold text-[#64748B]">/{maxStars}</span>
                        </p>
                      </div>
                    </div>

                    {/* Stat 3: Pencapaian */}
                    <div className="flex items-center gap-3 sm:pl-4">
                      <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0" aria-hidden="true">
                        <circle cx="22" cy="22" r="17" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
                        <circle cx="22" cy="22" r="11.5" fill="#FFFFFF" />
                        <circle cx="22" cy="22" r="6" fill="#EF4444" />
                        <path d="M22 22 L35 9 M35 9 H29 M35 9 V15" stroke="#1E3A8A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div>
                        <p className="text-xs font-bold text-[#475569]">Pencapaian</p>
                        <p className="text-2xl font-black text-[#1D4ED8] tabular-nums leading-tight">
                          {completionPct}%
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar & Status Message */}
                  <div className="space-y-1.5">
                    <div className="h-3 w-full rounded-full bg-[#DCE6F0] p-0.5 overflow-hidden shadow-inner">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#16A34A] via-[#0B6E4F] to-[#10B981] transition-all duration-500"
                        style={{ width: `${Math.max(completionPct, completionPct > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                    <p className="text-xs font-semibold text-[#334155]">
                      {completedCount === 0
                        ? "Lengkapkan latihan pada mana-mana bab untuk mula mengumpul bintang penguasaan."
                        : completedCount === totalLessons
                          ? "Tahniah! Anda telah menguasai kesemua 12 pelajaran Nahu Tingkatan 1."
                          : `Hebat! Teruskan usaha — tinggal ${totalLessons - completedCount} bab lagi untuk melengkapkan kesemua 12 pelajaran.`}
                    </p>
                  </div>
                </div>

                {/* Stacked Books & Golden Feather Quill Illustration */}
                <div className="hidden md:block w-28 lg:w-32 shrink-0 pointer-events-none">
                  <img
                    src="./src/assets/images/home_books_quill.png"
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-contain drop-shadow-[0_6px_10px_rgba(12,56,92,0.18)]"
                  />
                </div>
              </div>
            </div>

            {/* 1–12 Chapter Mastery List */}
            {visibleLessons.length === 0 ? (
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#FDE68A] p-8 text-center space-y-3">
                <p className="text-sm font-bold text-[#14253B]">
                  Belum ada bab dalam kategori ini lagi.
                </p>
                <p className="text-xs text-[#5A6862]">
                  Cuba lengkapkan latihan pada mana-mana bab untuk mengumpul bintang penguasaan anda!
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setFilterMode("all")}
                    className="px-4 py-2 rounded-full bg-white border-2 border-[#CBD5E1] text-xs font-bold text-[#14253B] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    Lihat Semua 12 Bab
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartExercise(currentLessonId)}
                    className="px-4 py-2 rounded-full bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] text-white text-xs font-extrabold cursor-pointer"
                  >
                    Mula Latihan Bab {currentLessonId}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleLessons.map((lesson) => {
                  const idx = lesson.id - 1;
                  const prog = progressMap[lesson.id];
                  const stars = prog?.stars ?? 0;
                  const bestPct = prog?.bestScorePct ?? 0;
                  const isCurrent = lesson.id === currentLessonId;
                  const badgeStyle = BADGE_GRADIENTS[idx % BADGE_GRADIENTS.length];

                  return (
                    <div
                      key={lesson.id}
                      className={`rounded-2xl px-3.5 sm:px-4 py-2.5 bg-gradient-to-r border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                        isCurrent
                          ? "from-[#FFFDF4] via-[#FFF9E6] to-[#FFFDF5] border-[#F5B82E] shadow-[0_4px_12px_rgba(180,83,9,0.14)]"
                          : "from-white via-[#FAFDFF] to-[#FFFDF8] border-[#DCEAF6] hover:border-[#74BCEE] shadow-xs"
                      }`}
                    >
                      {/* Left: Glossy Number Pill + 2D Icon + BM & Arabic Titles */}
                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson.id)}
                        className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <span
                          className={`relative w-11 h-8 rounded-full bg-gradient-to-b border flex items-center justify-center shrink-0 text-white font-black text-sm tabular-nums shadow-xs ${badgeStyle}`}
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-2 top-0.5 h-2 rounded-full bg-white/35"
                          />
                          <span className="relative">
                            {String(lesson.id).padStart(2, "0")}
                          </span>
                        </span>

                        <ConceptIcon2D index={idx} className="w-8 h-8 hidden sm:block" />

                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#14253B] group-hover:text-[#0B6E4F] transition-colors truncate leading-snug">
                            {lesson.titleBm}
                          </p>
                          <p
                            dir="rtl"
                            className="font-arabic text-base font-bold text-[#334155] text-left truncate leading-snug"
                          >
                            {getArabic(lesson.titleAr, showHarakat)}
                          </p>
                        </div>
                      </button>

                      {/* Right: 3 Stars + Status Badge + Latihan Pill + Green Circle Arrow */}
                      <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 pl-14 sm:pl-0 shrink-0">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`${stars} daripada 3 bintang`}
                        >
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`w-4 h-4 ${
                                n <= stars
                                  ? "fill-[#F59E0B] text-[#B45309]"
                                  : "text-[#CBD5E1]"
                              }`}
                            />
                          ))}
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums whitespace-nowrap ${
                            bestPct > 0
                              ? "bg-[#DCFCE7] text-[#14532D]"
                              : "bg-[#F5EFE1] text-[#6B5B45]"
                          }`}
                        >
                          {bestPct > 0 ? `${bestPct}%` : "Belum dicuba"}
                        </span>

                        <button
                          type="button"
                          onClick={() => onStartExercise(lesson.id)}
                          title={`Buka latihan Bab ${lesson.id}`}
                          className="px-3 py-1.5 rounded-full border-2 border-[#B6E2C8] bg-[#F2FBF6] hover:bg-[#0B6E4F] text-[#0B6E4F] hover:text-white text-xs font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          <span>Latihan</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectLesson(lesson.id)}
                          aria-label={`Buka Pelajaran ${lesson.id}`}
                          className="w-8 h-8 rounded-full bg-gradient-to-b from-[#16A34A] to-[#086934] border-2 border-white shadow-sm text-white flex items-center justify-center hover:scale-105 transition-transform cursor-pointer shrink-0"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Info Modal */}
      {showInfoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="progress-info-title"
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
                  تَقَدُّمِي
                </p>
                <h2 id="progress-info-title" className="text-base font-bold text-[#18221F]">
                  Rekod Kemajuan & Bintang Penguasaan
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
              Setiap kali anda menyimpan skor pada tab{" "}
              <strong className="text-[#18221F]">4. Latihan</strong>, rekod
              peratusan terbaik dan bintang penguasaan (1 hingga 3 bintang bagi
              setiap bab) akan disimpan secara automatik di sini.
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
