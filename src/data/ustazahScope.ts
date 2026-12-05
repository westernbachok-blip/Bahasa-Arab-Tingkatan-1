import type { Lesson, LessonStage } from "../types/lesson";

export type UstazahPart = "all" | LessonStage;

export const USTAZAH_AVATAR_URL =
  "./src/assets/images/ustazah_malay_teacher_1795944632091.jpg";
export const USTAZAH_BG_URL =
  "./src/assets/images/ustazah_static_bg_1795944789963.jpg";
export const USTAZAH_CUTOUT_URL =
  "./src/assets/images/ustazah_malay_cutout.png";

export interface UstazahPartMeta {
  id: UstazahPart;
  labelBm: string;
  shortLabelBm: string;
  labelAr: string;
  descriptionBm: string;
}

export const USTAZAH_PARTS: UstazahPartMeta[] = [
  {
    id: "all",
    labelBm: "Keseluruhan Pelajaran",
    shortLabelBm: "Semua Bahagian",
    labelAr: "كُلُّ الدَّرْسِ",
    descriptionBm: "Semua bahagian dalam bab ini (Bacaan, Kaedah, Rumusan & Latihan).",
  },
  {
    id: "iqra",
    labelBm: "Bahagian 1: Bacaan",
    shortLabelBm: "1. Bacaan",
    labelAr: "اِقْرَأْ",
    descriptionBm: "Fokus kepada contoh ayat bacaan, makna perkataan & analisis nahu ayat.",
  },
  {
    id: "qawaid",
    labelBm: "Bahagian 2: Kaedah",
    shortLabelBm: "2. Kaedah",
    labelAr: "الْقَوَاعِدُ",
    descriptionBm: "Fokus kepada definisi, hukum dan kaedah nahu buku teks YIK.",
  },
  {
    id: "khulasah",
    labelBm: "Bahagian 3: Rumusan Visual",
    shortLabelBm: "3. Rumusan",
    labelAr: "الْخُلَاصَةُ",
    descriptionBm: "Fokus kepada peta konsep, pecahan cabang dan ringkasan mudah ingat.",
  },
  {
    id: "tamrinat",
    labelBm: "Bahagian 4: Latihan",
    shortLabelBm: "4. Latihan",
    labelAr: "تَمْرِينَاتٌ",
    descriptionBm: "Bimbingan langkah demi langkah untuk menjawab soalan latihan bab ini.",
  },
];

export function getUstazahPartMeta(part: UstazahPart): UstazahPartMeta {
  return USTAZAH_PARTS.find((p) => p.id === part) ?? USTAZAH_PARTS[0];
}

export function getUstazahStarterPrompts(
  lesson: Lesson,
  part: UstazahPart
): string[] {
  if (part === "iqra") {
    const firstEx = lesson.examples[0]?.arabic.withHarakat;
    return [
      firstEx
        ? `Ustazah, jelaskan nahu dan makna bagi contoh ayat "${firstEx}".`
        : `Ustazah, terangkan contoh ayat dalam Bahagian Bacaan Pelajaran ${lesson.id}.`,
      `Bagaimana cara mengenal perkataan utama dalam ayat-ayat Bacaan Bab ${lesson.id}?`,
      `Uji bacaan dan kefahaman saya tentang ayat contoh Pelajaran ${lesson.id}.`,
    ];
  }
  if (part === "qawaid") {
    return [
      `Ustazah, terangkan Kaedah utama Pelajaran ${lesson.id} (${lesson.titleBm}) dengan bahasa mudah.`,
      `Apakah perbezaan penting dalam Bahagian Kaedah Bab ${lesson.id}?`,
      `Beri saya cara pantas untuk menghafal kaedah Pelajaran ${lesson.id}.`,
    ];
  }
  if (part === "khulasah") {
    return [
      `Ustazah, ringkaskan peta Rumusan (Khulasah) bagi Pelajaran ${lesson.id}.`,
      `Apakah cabang-cabang utama dalam Khulasah ${lesson.titleBm} beserta contohnya?`,
      `Uji ingatan saya tentang pecahan Khulasah Pelajaran ${lesson.id}.`,
    ];
  }
  if (part === "tamrinat") {
    return [
      `Ustazah, beri petunjuk cara menjawab soalan Latihan dalam Pelajaran ${lesson.id}.`,
      `Apakah kesilapan biasa pelajar semasa membuat Latihan Bab ${lesson.id}?`,
      `Beri saya satu soalan latihan pendek untuk Bab ${lesson.id} dan semak jawapan saya.`,
    ];
  }
  return [
    `Ustazah, terangkan ringkas tentang Pelajaran ${lesson.id}: ${lesson.titleBm}.`,
    `Beri saya contoh ayat Arab daripada Pelajaran ${lesson.id} dan jelaskan hukum nahunya.`,
    `Uji saya dengan satu soalan kuiz pendek bagi Pelajaran ${lesson.id}.`,
  ];
}
