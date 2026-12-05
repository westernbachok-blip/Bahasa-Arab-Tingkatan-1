import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Home,
  Languages,
  List,
  MessageCircle,
  Mic,
  Palette,
  Settings,
  Type as TypeIcon,
  Volume2,
  X,
} from "lucide-react";
import { ALL_LESSONS, getArabic, GRAMMAR_META } from "../data/lessons";
import type { GrammarToken, Lesson, LessonStage } from "../types/lesson";
import { useLessonAudio, type AudioTrack } from "../hooks/useLessonAudio";
import { AudioPlaybackBar } from "./AudioPlaybackBar";
import { KhulasahVisualizer } from "./KhulasahVisualizer";
import { ExerciseRunner } from "./ExerciseRunner";
import {
  KaraokeArabicText,
  buildKaraokeTimings,
  findActiveKaraokeIndex,
  normalizeArabicWord,
} from "./KaraokeArabicText";
import {
  ArabicNumberBadge,
  ConceptIcon2D,
  OrnateParchmentFrame,
  PASTEL_THEMES,
} from "./OrnateLessonFrame";

interface LessonTemplateProps {
  lesson: Lesson;
  activeStage: LessonStage;
  onChangeStage: (stage: LessonStage) => void;
  showHarakat: boolean;
  onToggleHarakat: () => void;
  showBm: boolean;
  onToggleBm: () => void;
  showGrammarColors: boolean;
  onToggleGrammarColors: () => void;
  onSelectLesson: (lessonId: number) => void;
  onGoHome: () => void;
  onOpenKandungan: () => void;
  onOpenRecite: (sentenceIndex?: number) => void;
  onOpenLiveTutor: (part?: LessonStage, excerpt?: string) => void;
  onRecordScore: (lessonId: number, pct: number) => void;
}

const STAGE_TABS: { id: LessonStage; ar: string; bm: string }[] = [
  { id: "iqra", ar: "اِقْرَأْ", bm: "1. Bacaan" },
  { id: "qawaid", ar: "الْقَوَاعِدُ", bm: "2. Kaedah" },
  { id: "khulasah", ar: "الْخُلَاصَةُ", bm: "3. Rumusan Visual" },
  { id: "tamrinat", ar: "تَمْرِينَاتٌ", bm: "4. Latihan" },
];

function StageTabIcon({ stage }: { stage: LessonStage }) {
  if (stage === "iqra") {
    return (
      <svg viewBox="0 0 32 32" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M3 8 C8 6 13 7 16 10 C19 7 24 6 29 8 V24 C24 22 19 23 16 26 C13 23 8 22 3 24 Z" fill="#FFFFFF" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
        <line x1="16" y1="10" x2="16" y2="26" stroke="#991B1B" strokeWidth="1.8" />
        <line x1="7" y1="13" x2="13" y2="14" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="14" x2="25" y2="13" stroke="#64748B" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (stage === "qawaid") {
    return (
      <svg viewBox="0 0 32 32" className="w-5 h-5 shrink-0" aria-hidden="true">
        <rect x="6" y="5" width="20" height="23" rx="3" fill="#FEF08A" stroke="#854D0E" strokeWidth="2" />
        <line x1="10" y1="12" x2="22" y2="12" stroke="#854D0E" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="17" x2="22" y2="17" stroke="#854D0E" strokeWidth="2" strokeLinecap="round" />
        <line x1="10" y1="22" x2="18" y2="22" stroke="#854D0E" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (stage === "khulasah") {
    return (
      <svg viewBox="0 0 32 32" className="w-5 h-5 shrink-0" aria-hidden="true">
        <rect x="12" y="4" width="8" height="6" rx="2" fill="#EC4899" stroke="#831843" strokeWidth="1.6" />
        <path d="M16 10 V15 M7 15 H25 M7 15 V20 M16 15 V20 M25 15 V20" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="4" y="20" width="6" height="6" rx="1.5" fill="#38BDF8" stroke="#075985" strokeWidth="1.4" />
        <rect x="13" y="20" width="6" height="6" rx="1.5" fill="#FBBF24" stroke="#92400E" strokeWidth="1.4" />
        <rect x="22" y="20" width="6" height="6" rx="1.5" fill="#4ADE80" stroke="#14532D" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path d="M7 24 L21 10 L25 14 L11 28 L5 29 Z" fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M21 10 L24 7 L28 11 L25 14 Z" fill="#F43F5E" stroke="#881337" strokeWidth="1.6" />
    </svg>
  );
}

export function LessonTemplate({
  lesson,
  activeStage,
  onChangeStage,
  showHarakat,
  onToggleHarakat,
  showBm,
  onToggleBm,
  showGrammarColors,
  onToggleGrammarColors,
  onSelectLesson,
  onGoHome,
  onOpenKandungan,
  onOpenRecite,
  onOpenLiveTutor,
  onRecordScore,
}: LessonTemplateProps) {
  const [inspectedToken, setInspectedToken] = useState<{
    sentenceId: string;
    token: GrammarToken;
  } | null>(null);
  const [openHeaderMenu, setOpenHeaderMenu] = useState<"settings" | "quick" | null>(
    null
  );
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openHeaderMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenHeaderMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [openHeaderMenu]);

  // Build persistent audio playlist for this lesson (Examples + Rules)
  const audioTracks: AudioTrack[] = useMemo(() => {
    const exampleTracks: AudioTrack[] = lesson.examples.map((ex, i) => ({
      id: ex.id,
      arabic: ex.arabic,
      bm: ex.bm,
      sectionLabel: `Bacaan ${i + 1}`,
    }));
    const ruleTracks: AudioTrack[] = lesson.rules.map((r, i) => ({
      id: r.id,
      arabic: r.definitionAr,
      bm: `${r.titleBm}: ${r.definitionBm}`,
      sectionLabel: `Kaedah ${i + 1}`,
    }));
    return [...exampleTracks, ...ruleTracks];
  }, [lesson]);

  const audio = useLessonAudio(audioTracks);
  const prevLesson = ALL_LESSONS.find((l) => l.id === lesson.id - 1);
  const nextLesson = ALL_LESSONS.find((l) => l.id === lesson.id + 1);

  return (
    <div className="relative min-h-screen w-full overflow-x-clip pb-32 bg-[#CBEBFF]">
      {/* Fixed Cheerful Sky-Blue Mosque & Garden Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0" aria-hidden="true">
        <img
          src="./src/assets/images/kandungan_garden_bg_1795980112248.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-bottom"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#BCE5FF]/30 via-[#EBF7FF]/45 to-[#EBF7FF]/20" />
      </div>

      {/* Integrated 3-Row Cheerful Islamic EdTech Header */}
      <header className="relative z-30 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4 space-y-2.5">
        {/* ROW 1: YIK Crest (Left) + Compact Emerald Plaque (Center) + 3 Circular Buttons (Right) */}
        <div className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
          {/* YIK Crest & Bilingual Title */}
          <button
            type="button"
            onClick={onGoHome}
            title="Kembali ke Halaman Utama"
            className="flex items-center gap-2.5 text-left group cursor-pointer justify-self-start"
          >
            <img
              src="./src/assets/images/yik_logo_transparent.png"
              alt="Logo Rasmi Yayasan Islam Kelantan"
              className="h-11 sm:h-13 w-auto object-contain shrink-0"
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

          {/* Center Compact Emerald-Gold Scalloped Title Plaque */}
          <div className="hidden md:flex items-center justify-center">
            <div className="relative px-8 py-1.5 rounded-full bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[3px] border-[#F5B82E] shadow-[0_5px_14px_rgba(7,68,48,0.26)] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FDE047]" aria-hidden="true" />
              <span
                dir="rtl"
                className="font-arabic-display text-lg lg:text-xl font-bold text-white drop-shadow-[0_1px_0_rgba(3,48,24,0.8)] whitespace-nowrap"
              >
                التَّيْسِيرُ فِي النَّحْوِ (لِلسَّنَةِ الْأُولَى)
              </span>
              <span className="w-2 h-2 rounded-full bg-[#FDE047]" aria-hidden="true" />
            </div>
          </div>

          {/* Right: 3 Glossy Circular Icon Buttons (Home, Settings/Info, Kandungan/Audio) */}
          <div ref={menuRef} className="relative flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Halaman Utama"
              title="Halaman Utama"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#2B82D8] to-[#114E9E] border-2 border-white shadow-[0_4px_10px_rgba(17,78,158,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setOpenHeaderMenu((prev) =>
                  prev === "settings" ? null : "settings"
                )
              }
              aria-label="Tetapan paparan pelajaran"
              title="Tetapan Harakat, Bahasa Melayu & Warna Nahwu"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#1D6CC8] to-[#0B3C82] border-2 border-white shadow-[0_4px_10px_rgba(11,60,130,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setOpenHeaderMenu((prev) => (prev === "quick" ? null : "quick"))
              }
              aria-label="Kandungan dan Studio Bacaan"
              title="Kandungan & Studio Bacaan"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#EE4336] to-[#B91C1C] border-2 border-white shadow-[0_4px_10px_rgba(185,28,28,0.34)] text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <List className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Settings Popover */}
            {openHeaderMenu === "settings" && (
              <div className="absolute right-0 top-12 w-64 rounded-2xl bg-white/98 backdrop-blur-md border-2 border-[#C9E5FA] shadow-[0_16px_40px_rgba(12,56,92,0.22)] p-4 z-50 text-left">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E6EEF5]">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#0F4C81]">
                    Tetapan Paparan
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpenHeaderMenu(null)}
                    aria-label="Tutup tetapan"
                    className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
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
                      Warna Nahwu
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

                <p className="mt-3 pt-2 border-t border-[#E6EEF5] text-[11px] text-[#64748B]">
                  Buku Teks YIK · {lesson.pageRef} ({lesson.chapterLabelAr})
                </p>
              </div>
            )}

            {/* Quick Nav Popover */}
            {openHeaderMenu === "quick" && (
              <div className="absolute right-0 top-12 w-56 rounded-2xl bg-white/98 backdrop-blur-md border-2 border-[#C9E5FA] shadow-[0_16px_40px_rgba(12,56,92,0.22)] p-3 z-50 text-left space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenHeaderMenu(null);
                    onOpenKandungan();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] text-xs font-bold transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Senarai 12 Kandungan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenHeaderMenu(null);
                    onOpenRecite(0);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Headphones className="w-4 h-4 shrink-0" />
                  <span>Studio Bacaan Mikrofon</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ROW 2: Frosted Lesson Selector Ribbon */}
        <div className="rounded-2xl bg-white/90 backdrop-blur-md border-2 border-white shadow-[0_6px_18px_rgba(12,56,92,0.12)] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Glossy Green "Pelajaran" Button -> Kandungan */}
            <button
              type="button"
              onClick={onOpenKandungan}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-b from-[#16A34A] to-[#086934] border-2 border-white shadow-sm text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 hover:brightness-105 transition-all cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Pelajaran</span>
            </button>

            <span className="text-xs font-extrabold text-[#1D4ED8] tabular-nums whitespace-nowrap">
              Pelajaran {lesson.id} / {ALL_LESSONS.length}
            </span>

            <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
              |
            </span>

            <h1
              dir="rtl"
              className="font-arabic-display text-xl sm:text-2xl font-bold text-[#B91C1C] leading-none"
            >
              {getArabic(lesson.titleAr, showHarakat)}
            </h1>
          </div>

          {/* 12-Lesson Dropdown Selector + Prev/Next */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={!prevLesson}
              onClick={() => prevLesson && onSelectLesson(prevLesson.id)}
              aria-label="Pelajaran sebelumnya"
              className="w-8 h-8 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F8FE] text-[#14253B] disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <select
              aria-label="Pilih pelajaran"
              value={lesson.id}
              onChange={(e) => onSelectLesson(Number(e.target.value))}
              className="h-8.5 max-w-[230px] sm:max-w-[280px] flex-1 sm:flex-none px-3 rounded-full border-2 border-[#93C5FD] bg-white text-xs font-bold text-[#0F2442] focus:outline-none focus:border-[#0B6E4F] cursor-pointer truncate"
            >
              {ALL_LESSONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id}. {l.titleBm}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!nextLesson}
              onClick={() => nextLesson && onSelectLesson(nextLesson.id)}
              aria-label="Pelajaran seterusnya"
              className="w-8 h-8 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#F1F8FE] text-[#14253B] disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ROW 3: 4 Glossy Stage Tabs + Compact Quick Study-Aid Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Bahagian pelajaran"
            className="flex items-center gap-2 overflow-x-auto py-0.5 max-w-full"
          >
            {STAGE_TABS.map((tab) => {
              const isActive = activeStage === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => onChangeStage(tab.id)}
                  className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border-2 text-xs sm:text-sm font-extrabold transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[#F5B82E] text-white shadow-[0_5px_14px_rgba(7,68,48,0.28)] scale-[1.02]"
                      : "bg-gradient-to-b from-white to-[#EEF5FB] border-white text-[#14253B] shadow-[0_3px_8px_rgba(12,56,92,0.12)] hover:brightness-105"
                  }`}
                >
                  <StageTabIcon stage={tab.id} />
                  <span>{tab.bm}</span>
                </button>
              );
            })}
          </div>

          {/* Quick 1-Click Harakat / BM / Warna Nahwu Toggles */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={showHarakat}
              onClick={onToggleHarakat}
              title="Tukar paparan baris harakat"
              className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                showHarakat
                  ? "bg-[#0B6E4F] text-white border-white shadow-xs"
                  : "bg-white/85 text-[#475569] border-white hover:bg-white"
              }`}
            >
              <TypeIcon className="w-3 h-3" />
              <span>Harakat</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={showBm}
              onClick={onToggleBm}
              title="Tukar paparan Bahasa Melayu"
              className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                showBm
                  ? "bg-[#1D4ED8] text-white border-white shadow-xs"
                  : "bg-white/85 text-[#475569] border-white hover:bg-white"
              }`}
            >
              <Languages className="w-3 h-3" />
              <span>BM</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={showGrammarColors}
              onClick={onToggleGrammarColors}
              title="Tukar warna kategori nahu"
              className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                showGrammarColors
                  ? "bg-[#D97706] text-white border-white shadow-xs"
                  : "bg-white/85 text-[#475569] border-white hover:bg-white"
              }`}
            >
              <Palette className="w-3 h-3" />
              <span>Warna</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Stage Content */}
      <main className="relative z-20 max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-5 space-y-6">
        {/* ==================================================================== */}
        {/* STAGE 1: 1. Bacaan (أَقْرَأُ) — Storybook Scene + Ustazah + Wood Board */}
        {/* ==================================================================== */}
        {activeStage === "iqra" && (
          <section className="relative rounded-[28px] border-[4px] border-white shadow-[0_14px_34px_rgba(12,56,92,0.22)] overflow-hidden bg-[#D8F3DC]">
            {/* Lesson Scene Illustration as Cheerful Daylight Storybook Background */}
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
              <img
                src={lesson.sceneImage}
                alt={lesson.sceneAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#E0F5FF]/70 via-[#FFFBEB]/40 to-[#ECFDF5]/60" />
            </div>

            <div className="relative z-10 p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
              {/* Left Column: Cheerful Cartoon Ustazah Fatimah + Quick Voice Actions */}
              <div className="lg:col-span-4 xl:col-span-3 flex flex-col items-center justify-end order-2 lg:order-1 gap-3">
                <div className="w-40 sm:w-48 lg:w-full max-w-[260px] pointer-events-none">
                  <img
                    src="./src/assets/images/kandungan_ustazah_pointing.png"
                    alt="Ustazah Fatimah membimbing bacaan ayat contoh"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-contain drop-shadow-[0_10px_18px_rgba(12,56,92,0.25)]"
                  />
                </div>

                {/* Compact Voice Practice & Ustazah Buttons */}
                <div className="w-full rounded-2xl bg-white/95 backdrop-blur-sm border-2 border-white shadow-md p-3 space-y-2">
                  {showBm && (
                    <p className="text-[11px] font-medium text-[#475569] leading-snug text-center">
                      {lesson.sceneCaptionBm}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRecite(0)}
                      className="px-2.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5 shrink-0" />
                      <span>Sebut</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLiveTutor("iqra")}
                      className="px-2.5 py-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Tanya</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Large Wooden-Framed Cream Storybook Reading Board */}
              <div className="lg:col-span-8 xl:col-span-9 order-1 lg:order-2 relative pt-5">
                {/* Floating Top-Left Glossy Golden "أَقْرَأُ :" Badge */}
                <div className="absolute -top-1 left-4 sm:left-8 z-20 inline-flex items-center gap-2 px-5 sm:px-6 py-1.5 rounded-full bg-gradient-to-b from-[#FFF194] via-[#FCD036] to-[#F29C07] border-[3px] border-[#9A5504] shadow-[0_5px_12px_rgba(120,53,15,0.3)]">
                  <svg viewBox="0 0 36 30" className="w-7 h-6 shrink-0" aria-hidden="true">
                    <path d="M3 7 C9 4 14 5 18 9 C22 5 27 4 33 7 V24 C27 21 22 22 18 26 C14 22 9 21 3 24 Z" fill="#FFFFFF" stroke="#9A3412" strokeWidth="2.2" strokeLinejoin="round" />
                    <line x1="18" y1="9" x2="18" y2="26" stroke="#9A3412" strokeWidth="2" />
                    <line x1="7" y1="12" x2="14" y2="13" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="22" y1="13" x2="29" y2="12" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                  <span
                    dir="rtl"
                    className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#4A2204] leading-none"
                  >
                    أَقْرَأُ :
                  </span>
                </div>

                {/* Floating Top-Right Glossy Speaker Button ("Dengar Semua") */}
                <button
                  type="button"
                  onClick={() => audio.playTrack(0)}
                  title="Dengar semua ayat bacaan"
                  aria-label="Dengar semua ayat bacaan"
                  className="absolute -top-1 right-4 sm:right-8 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-[#334155] to-[#0F172A] border-[2.5px] border-[#FCD34D] shadow-[0_5px_12px_rgba(15,23,42,0.38)] text-white text-xs font-extrabold hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-[#FDE047]" />
                  <span>Dengar Semua</span>
                </button>

                {/* Wooden Frame Outer Border */}
                <div className="rounded-[26px] p-2 sm:p-2.5 bg-gradient-to-b from-[#C77D3A] via-[#9E5B22] to-[#743F12] shadow-[0_14px_28px_rgba(68,35,9,0.34)]">
                  {/* Cream Storybook Paper Interior */}
                  <div className="rounded-[20px] bg-gradient-to-b from-[#FFFDF5] via-[#FFF9E8] to-[#FEF4DA] border-2 border-[#E7C98A] px-3.5 sm:px-6 pt-9 pb-5 divide-y divide-[#EFE0BC]">
                    {lesson.examples.map((ex, idx) => {
                      const isTrackSelected =
                        !audio.activeAdHocText && audio.currentTrack?.id === ex.id;
                      const isCurrentlyPlaying = isTrackSelected && audio.isPlaying;
                      const isKaraokeActive =
                        isTrackSelected &&
                        (audio.isPlaying || audio.currentTime > 0);
                      const karaokeTokens = isKaraokeActive
                        ? buildKaraokeTimings(
                            ex.arabic,
                            audio.duration,
                            audio.speechEnvelope
                          )
                        : [];
                      const activeKaraokeWordIdx =
                        isKaraokeActive && audio.duration > 0
                          ? findActiveKaraokeIndex(karaokeTokens, audio.currentTime)
                          : -1;
                      const spokenNormalizedWord =
                        activeKaraokeWordIdx >= 0 &&
                        !karaokeTokens[activeKaraokeWordIdx]?.isSeparator
                          ? karaokeTokens[activeKaraokeWordIdx].normalized
                          : "";
                      const activeInspected =
                        inspectedToken?.sentenceId === ex.id
                          ? inspectedToken.token
                          : null;

                      return (
                        <article
                          key={ex.id}
                          className={`py-3.5 first:pt-1 last:pb-1 transition-colors rounded-xl px-2 -mx-2 space-y-2.5 ${
                            isCurrentlyPlaying ? "bg-[#FEF08A]/35" : ""
                          }`}
                        >
                          {/* Optional Group Subheading */}
                          {(ex.groupLabelAr || ex.groupLabelBm) && (
                            <div className="flex items-center justify-between gap-2 pb-1 text-xs">
                              {showBm && (
                                <span className="font-bold text-[#9A5207]">
                                  {ex.groupLabelBm}
                                </span>
                              )}
                              <span
                                dir="rtl"
                                className="font-arabic text-base font-bold text-[#0B6E4F] ml-auto"
                              >
                                {ex.groupLabelAr}
                              </span>
                            </div>
                          )}

                          {/* Main Sentence Row: Mini Controls (Left) + Arabic Sentence & Pink Flower Badge (Right RTL) */}
                          <div className="flex items-start justify-between gap-3">
                            {/* Left: Audio & Mic buttons */}
                            <div className="flex items-center gap-1.5 shrink-0 pt-1">
                              <button
                                type="button"
                                onClick={() => audio.playTrack(idx)}
                                aria-label={`Dengar ayat ${idx + 1}`}
                                className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all cursor-pointer ${
                                  isCurrentlyPlaying
                                    ? "bg-[#0B6E4F] text-white border-[#F5B82E] scale-105"
                                    : "bg-white text-[#0B6E4F] border-[#D7E6DC] hover:bg-[#0B6E4F] hover:text-white"
                                }`}
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenRecite(idx)}
                                aria-label={`Latih sebut ayat ${idx + 1}`}
                                title="Semak sebutan ayat ini"
                                className="w-9 h-9 rounded-full bg-white border-2 border-[#DBEAFE] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Mic className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Right: Large Vocalized Arabic Sentence + Pink Scalloped Arabic Number Badge */}
                            <div className="flex items-start justify-end gap-3 flex-1 min-w-0">
                              <div className="flex-1 text-right space-y-2 min-w-0">
                                <p
                                  dir="rtl"
                                  onClick={() => audio.playTrack(idx)}
                                  className="font-arabic text-2xl sm:text-3xl font-bold text-[#1B222C] leading-loose cursor-pointer hover:text-[#0B6E4F] transition-colors"
                                >
                                  <KaraokeArabicText
                                    arabic={ex.arabic}
                                    showHarakat={showHarakat}
                                    isActive={isKaraokeActive}
                                    currentTime={audio.currentTime}
                                    duration={audio.duration}
                                    speechEnvelope={audio.speechEnvelope}
                                  />
                                </p>

                                {/* Optional Bahasa Melayu Translation & Grammar Note */}
                                {showBm && (
                                  <div className="text-left sm:text-right space-y-0.5">
                                    <p className="text-sm font-bold text-[#14253B]">
                                      {ex.bm}
                                    </p>
                                    <p className="text-xs text-[#5A6862]">
                                      {ex.grammarNoteBm}
                                    </p>
                                  </div>
                                )}

                                {/* Interactive Tappable Word Chips */}
                                <div
                                  dir="rtl"
                                  className="flex flex-wrap gap-1.5 pt-0.5 justify-start"
                                >
                                  {ex.tokens.map((token, tIdx) => {
                                    const meta = GRAMMAR_META[token.category];
                                    const isSelected = activeInspected === token;
                                    const isSpokenChip =
                                      Boolean(spokenNormalizedWord) &&
                                      normalizeArabicWord(token.withHarakat) ===
                                        spokenNormalizedWord;
                                    return (
                                      <button
                                        key={tIdx}
                                        type="button"
                                        onClick={() =>
                                          setInspectedToken(
                                            isSelected
                                              ? null
                                              : { sentenceId: ex.id, token }
                                          )
                                        }
                                        className={`px-2.5 py-1 rounded-xl border text-right transition-all cursor-pointer ${
                                          isSelected
                                            ? "bg-[#14253B] text-white border-[#14253B]"
                                            : isSpokenChip
                                              ? "bg-[#0B6E4F] text-white border-[#F5B82E] scale-[1.04]"
                                              : showGrammarColors
                                                ? `${meta.surfaceClass} ${meta.textClass} hover:brightness-95`
                                                : "bg-white border-[#E5D5B0] text-[#14253B] hover:border-[#0B6E4F]"
                                        }`}
                                      >
                                        <span className="font-arabic text-base sm:text-lg font-bold leading-none">
                                          {showHarakat
                                            ? token.withHarakat
                                            : token.plain}
                                        </span>
                                        {showGrammarColors && (
                                          <span
                                            className={`block text-[10px] font-sans font-semibold mt-0.5 ${
                                              isSelected || isSpokenChip
                                                ? "text-white/90"
                                                : "opacity-85"
                                            }`}
                                          >
                                            {token.roleBm}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => audio.playTrack(idx)}
                                aria-label={`Mainkan ayat ${idx + 1}`}
                                className="pt-1 hover:scale-110 transition-transform cursor-pointer"
                              >
                                <ArabicNumberBadge number={idx + 1} />
                              </button>
                            </div>
                          </div>

                          {/* Inline Word Inspector Drawer */}
                          <AnimatePresence>
                            {activeInspected && (
                              <motion.div
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.15 }}
                                className="rounded-xl bg-white border-2 border-[#F5B82E]/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs"
                              >
                                <div className="flex flex-wrap items-center gap-3">
                                  <span
                                    dir="rtl"
                                    className="font-arabic text-2xl font-bold text-[#0B6E4F]"
                                  >
                                    {activeInspected.withHarakat}
                                  </span>
                                  <div className="text-xs space-y-0.5">
                                    <p className="font-bold text-[#14253B]">
                                      Makna: {activeInspected.bm}
                                    </p>
                                    <p className="text-[#475569]">
                                      Nahwu:{" "}
                                      <span
                                        dir="rtl"
                                        className="font-arabic text-sm font-bold text-[#14253B]"
                                      >
                                        {activeInspected.roleAr}
                                      </span>{" "}
                                      · {activeInspected.roleBm}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      audio.playSingleWord(
                                        {
                                          withHarakat: activeInspected.withHarakat,
                                          plain: activeInspected.plain,
                                        },
                                        activeInspected.bm
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-full bg-[#0B6E4F] text-white text-xs font-bold hover:bg-[#08543C] inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>Dengar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInspectedToken(null)}
                                    aria-label="Tutup pemeriksa perkataan"
                                    className="w-7 h-7 rounded-full bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] flex items-center justify-center cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ==================================================================== */}
        {/* STAGE 2: 2. Kaedah (الْقَوَاعِدُ) — Ornate Board + Pastel Rule Cards  */}
        {/* ==================================================================== */}
        {activeStage === "qawaid" && (
          <OrnateParchmentFrame variant="qawaid">
            <div className="space-y-5">
              {/* Warm Cream-Gold Intro Rule Banner */}
              <div className="mx-auto max-w-3xl rounded-2xl bg-gradient-to-b from-[#FFF6D6] to-[#FDE7A6] border-2 border-[#E5A93B] px-5 py-3 text-center shadow-xs space-y-1">
                <p
                  dir="rtl"
                  className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#14253B]"
                >
                  {getArabic(lesson.rulesIntroAr, showHarakat)}
                </p>
                {showBm && (
                  <p className="text-xs sm:text-sm font-semibold text-[#5C3409]">
                    {lesson.rulesIntroBm}
                  </p>
                )}
              </div>

              {/* Stacked Pastel Color-Coded Rule Cards */}
              <div className="space-y-4">
                {lesson.rules.map((rule, idx) => {
                  const theme = PASTEL_THEMES[idx % PASTEL_THEMES.length];
                  const trackIdx = lesson.examples.length + idx;
                  const isRuleTrackSelected =
                    !audio.activeAdHocText && audio.currentIndex === trackIdx;
                  const isRulePlaying = isRuleTrackSelected && audio.isPlaying;
                  const isRuleKaraokeActive =
                    isRuleTrackSelected &&
                    (audio.isPlaying || audio.currentTime > 0);

                  return (
                    <section
                      key={rule.id}
                      className={`rounded-[24px] p-4 sm:p-5 bg-gradient-to-r ${theme.cardBg} border-[2.5px] ${theme.cardBorder} transition-all ${
                        isRulePlaying
                          ? "ring-2 ring-[#F59E0B] shadow-[0_10px_24px_rgba(12,56,92,0.16)]"
                          : "shadow-[0_5px_14px_rgba(12,56,92,0.08)]"
                      }`}
                    >
                      <div className="flex flex-col md:flex-row items-center md:items-stretch justify-between gap-4">
                        {/* Left Side: Cheerful 2D Concept Icon + Audio/Ask Buttons */}
                        <div className="flex md:flex-col items-center justify-between md:justify-center gap-2.5 shrink-0 order-3 md:order-1 w-full md:w-28">
                          <ConceptIcon2D index={idx} className="w-12 h-12 sm:w-14 sm:h-14" />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => audio.playTrack(trackIdx)}
                              title={`Dengar kaedah ${idx + 1}`}
                              aria-label={`Dengar kaedah ${idx + 1}`}
                              className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer ${
                                isRulePlaying
                                  ? "bg-[#0B6E4F] text-white border-[#F5B82E]"
                                  : "bg-white text-[#0B6E4F] border-white shadow-xs hover:bg-[#0B6E4F] hover:text-white"
                              }`}
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenLiveTutor(
                                  "qawaid",
                                  `${rule.titleBm}: ${rule.definitionAr.withHarakat}`
                                )
                              }
                              title="Tanya Ustazah tentang kaedah ini"
                              aria-label="Tanya Ustazah tentang kaedah ini"
                              className="w-9 h-9 rounded-full bg-white border-2 border-white shadow-xs text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Center: Arabic Definition + BM Translation + Golden مِثَالٌ Strip */}
                        <div className="flex-1 text-right space-y-2.5 order-2 min-w-0 w-full">
                          <p
                            dir="rtl"
                            className="font-arabic text-xl sm:text-2xl font-bold text-[#14253B] leading-relaxed"
                          >
                            <KaraokeArabicText
                              arabic={rule.definitionAr}
                              showHarakat={showHarakat}
                              isActive={isRuleKaraokeActive}
                              currentTime={audio.currentTime}
                              duration={audio.duration}
                              speechEnvelope={audio.speechEnvelope}
                            />
                          </p>

                          {showBm && (
                            <p className="text-xs sm:text-sm font-medium text-[#334155] leading-relaxed text-left sm:text-right">
                              <strong className={theme.accentText}>
                                {rule.titleBm}:
                              </strong>{" "}
                              {rule.definitionBm}
                            </p>
                          )}

                          {/* Golden مِثَالٌ Pill Strip */}
                          <div
                            dir="rtl"
                            className="flex flex-wrap items-center justify-start gap-2 pt-1"
                          >
                            <span className="px-3 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] border border-[#B45309]/40 font-arabic text-base font-bold text-[#4A2204] shrink-0">
                              مِثَالٌ :
                            </span>
                            {rule.examples.map((exWord, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() =>
                                  audio.playSingleWord(exWord, rule.titleBm)
                                }
                                className="px-3 py-1 rounded-full bg-white/95 hover:bg-white border border-white shadow-xs font-arabic text-lg sm:text-xl font-bold text-[#14253B] hover:text-[#0B6E4F] transition-colors cursor-pointer"
                              >
                                {getArabic(exWord, showHarakat)}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Right Side (RTL): Glossy Colored Numbered Arabic Title Pill */}
                        <div className="shrink-0 flex items-center justify-center md:justify-end order-1 md:order-3 w-full md:w-auto">
                          <div
                            className={`inline-flex items-center gap-3 px-4 py-2 rounded-full bg-gradient-to-b ${theme.pillBg} border-2 ${theme.pillBorder} shadow-[0_5px_12px_rgba(12,56,92,0.22),inset_0_2px_3px_rgba(255,255,255,0.45)] min-w-[155px] justify-between`}
                          >
                            <span
                              dir="rtl"
                              className="font-arabic-display text-2xl font-bold text-white flex-1 text-center drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]"
                            >
                              {getArabic(rule.titleAr, showHarakat)}
                            </span>
                            <span
                              className={`w-8 h-8 rounded-full bg-white font-black text-base flex items-center justify-center shrink-0 shadow-xs tabular-nums ${theme.numText}`}
                            >
                              {idx + 1}
                            </span>
                          </div>
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>
            </div>
          </OrnateParchmentFrame>
        )}

        {/* ==================================================================== */}
        {/* STAGE 3: 3. Rumusan Visual (الْخُلَاصَةُ)                              */}
        {/* ==================================================================== */}
        {activeStage === "khulasah" && (
          <KhulasahVisualizer
            lesson={lesson}
            showHarakat={showHarakat}
            showBm={showBm}
            onPlayAudio={(ar, bm) => audio.playSingleWord(ar, bm)}
          />
        )}

        {/* ==================================================================== */}
        {/* STAGE 4: 4. Latihan (تَمْرِينَاتٌ)                                     */}
        {/* ==================================================================== */}
        {activeStage === "tamrinat" && (
          <ExerciseRunner
            key={lesson.id}
            exercises={lesson.exercises}
            showHarakat={showHarakat}
            showBm={showBm}
            onPlayAudio={(ar, bm) => audio.playSingleWord(ar, bm)}
            onCompleteScore={(pct) => onRecordScore(lesson.id, pct)}
          />
        )}

        {/* Stage Step Footer Navigation */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              const idx = STAGE_TABS.findIndex((t) => t.id === activeStage);
              if (idx > 0) onChangeStage(STAGE_TABS[idx - 1].id);
            }}
            disabled={activeStage === "iqra"}
            className="px-4 py-2.5 rounded-full border-2 border-white bg-white/95 shadow-sm text-xs sm:text-sm font-bold text-[#14253B] hover:bg-white disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Langkah Sebelum</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveTutor(activeStage)}
            className="px-4 py-2.5 rounded-full border-2 border-white bg-white/95 shadow-sm text-xs sm:text-sm font-bold text-[#0B6E4F] hover:bg-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Tanya Ustazah tentang bahagian ini</span>
          </button>

          {activeStage !== "tamrinat" ? (
            <button
              type="button"
              onClick={() => {
                const idx = STAGE_TABS.findIndex((t) => t.id === activeStage);
                if (idx < STAGE_TABS.length - 1) {
                  onChangeStage(STAGE_TABS[idx + 1].id);
                }
              }}
              className="px-5 py-2.5 rounded-full bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] border-2 border-white shadow-md text-white text-xs sm:text-sm font-extrabold hover:brightness-105 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Langkah Seterusnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : nextLesson ? (
            <button
              type="button"
              onClick={() => {
                onChangeStage("iqra");
                onSelectLesson(nextLesson.id);
              }}
              className="px-5 py-2.5 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] border-2 border-white shadow-md text-white text-xs sm:text-sm font-extrabold hover:brightness-105 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Ke Pelajaran {nextLesson.id}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </main>

      {/* Persistent Bottom Audio Playback Controls */}
      <AudioPlaybackBar
        audio={audio}
        showHarakat={showHarakat}
        showBm={showBm}
      />
    </div>
  );
}
