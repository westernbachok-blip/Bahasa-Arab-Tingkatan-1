import { LESSONS_PART_1 } from "./lessonsPart1.ts";
import { LESSONS_PART_2 } from "./lessonsPart2.ts";
import type { ArabicText, GrammarCategory, Lesson } from "../types/lesson.ts";

export const ALL_LESSONS: Lesson[] = [...LESSONS_PART_1, ...LESSONS_PART_2];

export function getArabic(text: ArabicText, showHarakat: boolean): string {
  return showHarakat ? text.withHarakat : text.plain;
}

export function stripArabicHarakat(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\u0600-\u06FF\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface GrammarStyleMeta {
  labelAr: string;
  labelBm: string;
  textClass: string;
  underlineClass: string;
  surfaceClass: string;
  dotColor: string;
}

export const GRAMMAR_META: Record<GrammarCategory, GrammarStyleMeta> = {
  ism: {
    labelAr: "اِسْمٌ",
    labelBm: "Kata Nama",
    textClass: "text-[#0B6E4F]",
    underlineClass: "decoration-[#0B6E4F]/50",
    surfaceClass: "bg-[#0B6E4F]/8 border-[#0B6E4F]/25",
    dotColor: "#0B6E4F",
  },
  fil: {
    labelAr: "فِعْلٌ",
    labelBm: "Kata Kerja",
    textClass: "text-[#1D4ED8]",
    underlineClass: "decoration-[#1D4ED8]/50",
    surfaceClass: "bg-[#1D4ED8]/8 border-[#1D4ED8]/25",
    dotColor: "#1D4ED8",
  },
  harf: {
    labelAr: "حَرْفٌ",
    labelBm: "Kata Sendi",
    textClass: "text-[#B45309]",
    underlineClass: "decoration-[#B45309]/50",
    surfaceClass: "bg-[#B45309]/8 border-[#B45309]/25",
    dotColor: "#B45309",
  },
  mudzakkar: {
    labelAr: "مُذَكَّرٌ",
    labelBm: "Muzakkar",
    textClass: "text-[#0369A1]",
    underlineClass: "decoration-[#0369A1]/50",
    surfaceClass: "bg-[#0369A1]/8 border-[#0369A1]/25",
    dotColor: "#0369A1",
  },
  muannath: {
    labelAr: "مُؤَنَّثٌ",
    labelBm: "Muannath",
    textClass: "text-[#BE123C]",
    underlineClass: "decoration-[#BE123C]/50",
    surfaceClass: "bg-[#BE123C]/8 border-[#BE123C]/25",
    dotColor: "#BE123C",
  },
  dhahir: {
    labelAr: "ظَاهِرٌ",
    labelBm: "Nama Zahir",
    textClass: "text-[#0B6E4F]",
    underlineClass: "decoration-[#0B6E4F]/50",
    surfaceClass: "bg-[#0B6E4F]/8 border-[#0B6E4F]/25",
    dotColor: "#0B6E4F",
  },
  dhamir: {
    labelAr: "ضَمِيرٌ",
    labelBm: "Dhamir",
    textClass: "text-[#6D28D9]",
    underlineClass: "decoration-[#6D28D9]/50",
    surfaceClass: "bg-[#6D28D9]/8 border-[#6D28D9]/25",
    dotColor: "#6D28D9",
  },
  mubtada: {
    labelAr: "مُبْتَدَأٌ",
    labelBm: "Mubtada'",
    textClass: "text-[#6D28D9]",
    underlineClass: "decoration-[#6D28D9]/50",
    surfaceClass: "bg-[#6D28D9]/8 border-[#6D28D9]/25",
    dotColor: "#6D28D9",
  },
  khabar: {
    labelAr: "خَبَرٌ",
    labelBm: "Khabar",
    textClass: "text-[#0B6E4F]",
    underlineClass: "decoration-[#0B6E4F]/50",
    surfaceClass: "bg-[#0B6E4F]/8 border-[#0B6E4F]/25",
    dotColor: "#0B6E4F",
  },
  fail: {
    labelAr: "فَاعِلٌ",
    labelBm: "Fa'il",
    textClass: "text-[#0B6E4F]",
    underlineClass: "decoration-[#0B6E4F]/50",
    surfaceClass: "bg-[#0B6E4F]/8 border-[#0B6E4F]/25",
    dotColor: "#0B6E4F",
  },
  maful: {
    labelAr: "مَفْعُولٌ بِهِ",
    labelBm: "Maf'ul Bih",
    textClass: "text-[#BE123C]",
    underlineClass: "decoration-[#BE123C]/50",
    surfaceClass: "bg-[#BE123C]/8 border-[#BE123C]/25",
    dotColor: "#BE123C",
  },
  majrur: {
    labelAr: "مَجْرُورٌ",
    labelBm: "Majrur",
    textClass: "text-[#0F766E]",
    underlineClass: "decoration-[#0F766E]/50",
    surfaceClass: "bg-[#0F766E]/8 border-[#0F766E]/25",
    dotColor: "#0F766E",
  },
  zarf: {
    labelAr: "ظَرْفٌ",
    labelBm: "Zarf",
    textClass: "text-[#B45309]",
    underlineClass: "decoration-[#B45309]/50",
    surfaceClass: "bg-[#B45309]/8 border-[#B45309]/25",
    dotColor: "#B45309",
  },
  neutral: {
    labelAr: "كَلِمَةٌ",
    labelBm: "Perkataan",
    textClass: "text-[#18221F]",
    underlineClass: "decoration-[#CBD5E1]",
    surfaceClass: "bg-[#F1F5F9] border-[#E2E8F0]",
    dotColor: "#64748B",
  },
};
