import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeftRight, Compass, Sun, Moon, Volume2 } from "lucide-react";
import { getArabic } from "../data/lessons";
import type { ArabicText, Lesson } from "../types/lesson";
import {
  ConceptIcon2D,
  OrnateParchmentFrame,
  PASTEL_THEMES,
} from "./OrnateLessonFrame";

interface KhulasahVisualizerProps {
  lesson: Lesson;
  showHarakat: boolean;
  showBm: boolean;
  onPlayAudio: (arabic: ArabicText, bm: string) => void;
}

const JAR_ITEMS = [
  {
    id: "min",
    harf: { withHarakat: "مِنْ", plain: "من" },
    bm: "Dari (arah keluar)",
    sentence: { withHarakat: "خَرَجَ الْمُعَلِّمُ مِنَ الْبَيْتِ", plain: "خرج المعلم من البيت" },
    sentenceBm: "Guru keluar dari rumah.",
    majrur: { withHarakat: "الْبَيْتِ", plain: "البيت" },
    visualMode: "out",
  },
  {
    id: "ila",
    harf: { withHarakat: "إِلَى", plain: "إلى" },
    bm: "Ke (arah menuju)",
    sentence: { withHarakat: "ذَهَبْتُ إِلَى الْمَدْرَسَةِ", plain: "ذهبت إلى المدرسة" },
    sentenceBm: "Saya pergi ke sekolah.",
    majrur: { withHarakat: "الْمَدْرَسَةِ", plain: "المدرسة" },
    visualMode: "to",
  },
  {
    id: "fi",
    harf: { withHarakat: "فِي", plain: "في" },
    bm: "Di dalam",
    sentence: { withHarakat: "الْمِفْتَاحُ فِي الدُّرْجِ", plain: "المفتاح في الدرج" },
    sentenceBm: "Kunci itu di dalam laci.",
    majrur: { withHarakat: "الدُّرْجِ", plain: "الدرج" },
    visualMode: "inside",
  },
  {
    id: "ala",
    harf: { withHarakat: "عَلَى", plain: "على" },
    bm: "Di atas (menyentuh)",
    sentence: { withHarakat: "جَلَسْتُ عَلَى الْكُرْسِيِّ", plain: "جلست على الكرسي" },
    sentenceBm: "Saya duduk di atas kerusi.",
    majrur: { withHarakat: "الْكُرْسِيِّ", plain: "الكرسي" },
    visualMode: "on",
  },
  {
    id: "an",
    harf: { withHarakat: "عَنْ", plain: "عن" },
    bm: "Tentang / Menjauhi",
    sentence: { withHarakat: "بَحَثْتُ عَنِ الْقَلَمِ", plain: "بحثت عن القلم" },
    sentenceBm: "Saya mencari pen.",
    majrur: { withHarakat: "الْقَلَمِ", plain: "القلم" },
    visualMode: "about",
  },
  {
    id: "bi",
    harf: { withHarakat: "بِـ", plain: "بـ" },
    bm: "Dengan (alat)",
    sentence: { withHarakat: "كَتَبْتُ الدَّرْسَ بِالْقَلَمِ", plain: "كتبت الدرس بالقلم" },
    sentenceBm: "Saya menulis pelajaran dengan pen.",
    majrur: { withHarakat: "الْقَلَمِ", plain: "القلم" },
    visualMode: "with",
  },
  {
    id: "li",
    harf: { withHarakat: "لِـ", plain: "لـ" },
    bm: "Untuk (tujuan)",
    sentence: { withHarakat: "أَذْهَبُ إِلَى الدُّكَّانِ لِشِرَاءِ الْكُتُبِ", plain: "أذهب إلى الدكان لشراء الكتب" },
    sentenceBm: "Saya pergi ke kedai untuk membeli buku.",
    majrur: { withHarakat: "لِشِرَاءِ", plain: "لشراء" },
    visualMode: "for",
  },
];

const ZARF_TIME_ITEMS = [
  { id: "sabahan", word: { withHarakat: "صَبَاحًا", plain: "صباحا" }, bm: "Waktu pagi", timeLabel: "07:00", isNight: false, sentence: { withHarakat: "يَخْرُجُ الْفَلَّاحُ إِلَى الْمَزَارِعِ صَبَاحًا", plain: "يخرج الفلاح إلى المزارع صباحا" }, sentenceBm: "Petani keluar ke ladang pada waktu pagi." },
  { id: "naharan", word: { withHarakat: "نَهَارًا", plain: "نهارا" }, bm: "Waktu siang", timeLabel: "13:00", isNight: false, sentence: { withHarakat: "يَصُومُ الْمُسْلِمُونَ نَهَارًا", plain: "يصوم المسلمون نهارا" }, sentenceBm: "Umat Islam berpuasa pada waktu siang." },
  { id: "masaan", word: { withHarakat: "مَسَاءً", plain: "مساء" }, bm: "Waktu petang", timeLabel: "17:30", isNight: false, sentence: { withHarakat: "يَلْعَبُ الْأَوْلَادُ الْكُرَةَ مَسَاءً", plain: "يلعب الأولاد الكرة مساء" }, sentenceBm: "Budak-budak bermain bola pada waktu petang." },
  { id: "laylan", word: { withHarakat: "لَيْلًا", plain: "ليلا" }, bm: "Waktu malam", timeLabel: "21:30", isNight: true, sentence: { withHarakat: "نَزَلَ الْمَطَرُ لَيْلًا", plain: "نزل المطر ليلا" }, sentenceBm: "Hujan turun pada waktu malam." },
  { id: "ghadan", word: { withHarakat: "غَدًا", plain: "غدا" }, bm: "Esok hari", timeLabel: "+1 hari", isNight: false, sentence: { withHarakat: "أُسَافِرُ إِلَى مِصْرَ غَدًا", plain: "أسافر إلى مصر غدا" }, sentenceBm: "Saya akan bermusafir ke Mesir esok." },
  { id: "usbuan", word: { withHarakat: "أُسْبُوعًا", plain: "أسبوعا" }, bm: "Selama seminggu", timeLabel: "7 hari", isNight: false, sentence: { withHarakat: "مَكَثْتُ فِي كُوَالَا لُمْبُورَ أُسْبُوعًا", plain: "مكثت في كوالا لمبور أسبوعا" }, sentenceBm: "Saya menetap di Kuala Lumpur selama seminggu." },
];

const ZARF_SPACE_ITEMS = [
  { id: "fawqa", word: { withHarakat: "فَوْقَ", plain: "فوق" }, bm: "Di atas", x: 50, y: 18, sentence: { withHarakat: "الْعُصْفُورُ فَوْقَ الشَّجَرَةِ", plain: "العصفور فوق الشجرة" }, sentenceBm: "Burung pipit itu di atas pokok." },
  { id: "tahta", word: { withHarakat: "تَحْتَ", plain: "تحت" }, bm: "Di bawah", x: 50, y: 82, sentence: { withHarakat: "الْقِطَّةُ تَحْتَ الْمَكْتَبِ", plain: "القطة تحت المكتب" }, sentenceBm: "Kucing itu di bawah meja." },
  { id: "amama", word: { withHarakat: "أَمَامَ", plain: "أمام" }, bm: "Di hadapan", x: 24, y: 50, sentence: { withHarakat: "وَقَفَ الطِّفْلُ أَمَامَ التِّلْفِزْيُونِ", plain: "وقف الطفل أمام التلفزيون" }, sentenceBm: "Kanak-kanak itu berdiri di hadapan televisyen." },
  { id: "khalfa", word: { withHarakat: "خَلْفَ", plain: "خلف" }, bm: "Di belakang", x: 76, y: 50, sentence: { withHarakat: "الْمَأْمُومُ خَلْفَ الْإِمَامِ", plain: "المأموم خلف الإمام" }, sentenceBm: "Makmum berada di belakang imam." },
  { id: "yamina", word: { withHarakat: "يَمِينَ", plain: "يمين" }, bm: "Di sebelah kanan", x: 80, y: 24, sentence: { withHarakat: "يَقَعُ بَيْتِي يَمِينَ مَحَطَّةِ السَّيَّارَةِ", plain: "يقع بيتي يمين محطة السيارة" }, sentenceBm: "Rumah saya di sebelah kanan stesen kereta." },
  { id: "shimala", word: { withHarakat: "شِمَالَ", plain: "شمال" }, bm: "Di sebelah kiri / utara", x: 20, y: 24, sentence: { withHarakat: "يَقَعُ بَيْتِي شِمَالَ الْمَسْجِدِ", plain: "يقع بيتي شمال المسجد" }, sentenceBm: "Rumah saya di sebelah utara masjid." },
];

export function KhulasahVisualizer({
  lesson,
  showHarakat,
  showBm,
  onPlayAudio,
}: KhulasahVisualizerProps) {
  const [selectedBranchId, setSelectedBranchId] = useState(
    lesson.khulasah.branches[0]?.id ?? ""
  );
  const [morphedIds, setMorphedIds] = useState<Record<string, boolean>>({});
  const [activeJarId, setActiveJarId] = useState("min");
  const [activeZarfTimeId, setActiveZarfTimeId] = useState("sabahan");
  const [activeZarfSpaceId, setActiveZarfSpaceId] = useState("fawqa");

  const activeBranch =
    lesson.khulasah.branches.find((b) => b.id === selectedBranchId) ??
    lesson.khulasah.branches[0];

  const activeJar =
    JAR_ITEMS.find((j) => j.id === activeJarId) ?? JAR_ITEMS[0];
  const activeTime =
    ZARF_TIME_ITEMS.find((t) => t.id === activeZarfTimeId) ?? ZARF_TIME_ITEMS[0];
  const activeSpace =
    ZARF_SPACE_ITEMS.find((s) => s.id === activeZarfSpaceId) ?? ZARF_SPACE_ITEMS[0];

  const branchCount = lesson.khulasah.branches.length;

  return (
    <OrnateParchmentFrame variant="khulasah">
      <div className="space-y-8">
        {/* 1. Colorful Mind-Map / Branching Tree Diagram */}
        <section className="flex flex-col items-center">
          {/* Top Glossy Purple Root Node Pill */}
          <div className="relative px-9 sm:px-12 py-3 rounded-full bg-gradient-to-b from-[#A855F7] via-[#7E22CE] to-[#581C87] border-[3px] border-white shadow-[0_8px_20px_rgba(88,28,135,0.32),0_0_0_2px_#9333EA] text-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-1 h-2.5 rounded-full bg-white/30"
            />
            <p
              dir="rtl"
              className="relative font-arabic-display text-2xl sm:text-3xl font-bold text-white drop-shadow-[0_2px_0_rgba(46,16,101,0.7)]"
            >
              {getArabic(lesson.khulasah.rootAr, showHarakat)}
            </p>
            {showBm && (
              <p className="relative text-xs font-semibold text-[#F3E8FF] mt-0.5">
                {lesson.khulasah.rootBm}
              </p>
            )}
          </div>

          {/* Crisp Rounded Blue Connector Branches */}
          <svg
            viewBox="0 0 600 50"
            className="hidden sm:block w-full max-w-3xl h-12"
            aria-hidden="true"
          >
            <line x1="300" y1="0" x2="300" y2="24" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
            {branchCount === 2 ? (
              <>
                <path
                  d="M150 48 V32 C150 26 155 24 162 24 H438 C445 24 450 26 450 32 V48"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                <path
                  d="M100 48 V32 C100 26 105 24 112 24 H488 C495 24 500 26 500 32 V48"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <line x1="300" y1="24" x2="300" y2="48" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
          </svg>

          {/* Pastel Vertical Child Branch Cards (RTL order for Arabic visual flow) */}
          <div
            dir="rtl"
            className={`w-full grid gap-4 sm:gap-5 mt-4 sm:mt-0 ${
              branchCount === 2
                ? "grid-cols-1 sm:grid-cols-2 max-w-3xl"
                : "grid-cols-1 md:grid-cols-3"
            }`}
          >
            {lesson.khulasah.branches.map((branch, idx) => {
              const theme = PASTEL_THEMES[idx % PASTEL_THEMES.length];
              const isSelected = activeBranch?.id === branch.id;
              const matchingRule = lesson.rules[idx];

              return (
                <motion.button
                  key={branch.id}
                  type="button"
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    setSelectedBranchId(branch.id);
                    onPlayAudio(branch.exampleAr, branch.exampleBm);
                  }}
                  className={`relative rounded-[24px] p-4 sm:p-5 bg-gradient-to-b ${theme.cardBg} border-[2.5px] ${theme.cardBorder} text-center flex flex-col items-center justify-between gap-3 transition-all cursor-pointer ${
                    isSelected
                      ? "shadow-[0_12px_24px_rgba(12,56,92,0.18)] ring-2 ring-[#F59E0B]"
                      : "shadow-[0_6px_14px_rgba(12,56,92,0.1)]"
                  }`}
                >
                  {/* Glossy Colored Header Pill with 2D Icon */}
                  <div
                    className={`w-full rounded-2xl px-4 py-2.5 bg-gradient-to-b ${theme.pillBg} border-2 ${theme.pillBorder} shadow-[inset_0_2px_3px_rgba(255,255,255,0.45)] flex items-center justify-center gap-2.5`}
                  >
                    <span className="font-arabic-display text-2xl sm:text-[26px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
                      {getArabic(branch.labelAr, showHarakat)}
                    </span>
                    <ConceptIcon2D index={idx} className="w-9 h-9" />
                  </div>

                  {/* Rule / Summary Definition */}
                  <div className="space-y-1.5 flex-1 flex flex-col justify-center">
                    {matchingRule && (
                      <p className="font-arabic text-lg sm:text-xl font-bold text-[#14253B] leading-relaxed">
                        {getArabic(matchingRule.definitionAr, showHarakat)}
                      </p>
                    )}
                    {showBm && (
                      <p dir="ltr" className="text-xs font-semibold text-[#3B4E62] leading-snug">
                        {branch.labelBm}
                      </p>
                    )}
                  </div>

                  {/* Golden مِثَالٌ Pill + Example Focus */}
                  <div className="w-full pt-2 border-t border-white/70 space-y-1.5">
                    <span className="inline-block px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] border border-[#B45309]/40 font-arabic text-sm font-bold text-[#4A2204]">
                      مِثَالٌ :
                    </span>
                    <p className={`font-arabic text-lg sm:text-xl font-bold ${theme.accentText} leading-snug`}>
                      {matchingRule && matchingRule.examples.length > 0
                        ? matchingRule.examples
                            .slice(0, 4)
                            .map((w) => getArabic(w, showHarakat))
                            .join(" – ")
                        : getArabic(branch.focusWordAr, showHarakat)}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Active Branch Interactive Audio Example Strip */}
          {activeBranch && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeBranch.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="w-full mt-5 rounded-2xl bg-white/95 border-2 border-[#EAB308]/55 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#0B6E4F] uppercase tracking-wide">
                    Contoh Ayat · {activeBranch.labelBm}
                  </p>
                  {showBm && (
                    <p className="text-sm font-semibold text-[#18221F]">
                      {activeBranch.exampleBm}
                    </p>
                  )}
                  <p className="text-xs text-[#5A6862]">
                    Kata fokus:{" "}
                    <span dir="rtl" className="font-arabic text-base font-bold text-[#0B6E4F]">
                      {getArabic(activeBranch.focusWordAr, showHarakat)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3 sm:justify-end">
                  <p dir="rtl" className="font-arabic text-2xl font-bold text-[#14253B]">
                    {getArabic(activeBranch.exampleAr, showHarakat)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onPlayAudio(activeBranch.exampleAr, activeBranch.exampleBm)}
                    aria-label="Dengar contoh"
                    className="w-10 h-10 rounded-full bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] border-2 border-white shadow-md text-white flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </section>

        {/* 2. Animated Word-Morphing Visuals */}
        {lesson.morphPairs.length > 0 && (
          <section className="rounded-2xl bg-white/90 border-2 border-[#EAB308]/45 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#14253B]">
                  Makmal Transformasi Kata & Ayat
                </h3>
                {showBm && (
                  <p className="text-xs text-[#4B5853] mt-0.5">
                    Tekan butang tukar untuk melihat perubahan bentuk mengikut kaedah nahu.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lesson.morphPairs.map((pair) => {
                const isMorphed = Boolean(morphedIds[pair.id]);
                return (
                  <div
                    key={pair.id}
                    className="rounded-2xl border-2 border-[#CBD5E1]/70 bg-[#FFFDF7] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#14253B]">{pair.labelBm}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setMorphedIds((prev) => ({
                            ...prev,
                            [pair.id]: !prev[pair.id],
                          }))
                        }
                        className="px-3 py-1.5 rounded-full bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] text-white text-xs font-bold hover:brightness-105 transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>{isMorphed ? "Lihat Asal" : "Tukar Bentuk"}</span>
                      </button>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={isMorphed ? "to" : "from"}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="rounded-xl bg-white border border-[#EAB308]/40 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs text-[#5A6862]">
                          <span>{isMorphed ? "Hasil Transformasi" : "Bentuk Asal"}</span>
                          <span dir="rtl" className="font-arabic text-sm font-bold text-[#0B6E4F]">
                            {isMorphed ? pair.toLabelAr : pair.fromLabelAr}
                          </span>
                        </div>
                        <p dir="rtl" className="font-arabic text-2xl font-bold text-[#14253B] text-right">
                          {getArabic(isMorphed ? pair.to : pair.from, showHarakat)}
                        </p>
                        {showBm && (
                          <p className="text-xs text-[#4B5853]">
                            {isMorphed ? pair.toBm : pair.fromBm}
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>

                    {showBm && (
                      <p className="text-xs text-[#5A6862] leading-relaxed">
                        Tip: {pair.changeNoteBm}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3A. Special Interactive Lab: Lesson 11 (Huruf al-Jar Spatial Diagram) */}
        {lesson.specialLab === "jar" && (
          <section className="rounded-2xl bg-white/95 border-2 border-[#74BCEE] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#14253B]">
                  Makmal Interaktif Huruf al-Jar (حُرُوفُ الْجَرِّ)
                </h3>
                {showBm && (
                  <p className="text-xs text-[#5A6862]">
                    Pilih mana-mana daripada 7 huruf jar untuk melihat arah/fungsi serta tanda baris bawah (Kasrah).
                  </p>
                )}
              </div>
              <Compass className="w-5 h-5 text-[#0B6E4F] shrink-0" />
            </div>

            <div className="flex flex-wrap gap-2">
              {JAR_ITEMS.map((item) => {
                const active = item.id === activeJar.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveJarId(item.id);
                      onPlayAudio(item.sentence, item.sentenceBm);
                    }}
                    className={`px-4 py-2 rounded-full border-2 text-center transition-all cursor-pointer ${
                      active
                        ? "bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] text-white border-[#064E3B] shadow-sm"
                        : "bg-[#FFFDF7] text-[#14253B] border-[#EAB308]/50 hover:border-[#0B6E4F]"
                    }`}
                  >
                    <span dir="rtl" className="font-arabic text-xl font-bold block leading-snug">
                      {getArabic(item.harf, showHarakat)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 rounded-2xl bg-[#EEF8FF] border border-[#74BCEE]/60 p-5 flex flex-col items-center justify-center min-h-[200px]">
                <svg viewBox="0 0 260 150" className="w-full max-w-[260px]" aria-label={activeJar.bm}>
                  <rect x="85" y="55" width="90" height="60" rx="8" fill="#FFFFFF" stroke="#0B6E4F" strokeWidth="2.5" />
                  {activeJar.visualMode === "out" && (
                    <>
                      <circle cx="130" cy="85" r="9" fill="#B45309" opacity="0.25" />
                      <path d="M140 85 L222 85" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
                      <path d="M214 78 L224 85 L214 92" fill="none" stroke="#B45309" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="232" cy="85" r="8" fill="#0B6E4F" />
                    </>
                  )}
                  {activeJar.visualMode === "to" && (
                    <>
                      <circle cx="28" cy="85" r="8" fill="#0B6E4F" />
                      <path d="M40 85 L78 85" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
                      <path d="M70 78 L80 85 L70 92" fill="none" stroke="#B45309" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  )}
                  {activeJar.visualMode === "inside" && (
                    <circle cx="130" cy="85" r="14" fill="#0B6E4F" />
                  )}
                  {activeJar.visualMode === "on" && (
                    <circle cx="130" cy="40" r="14" fill="#0B6E4F" />
                  )}
                  {activeJar.visualMode === "about" && (
                    <>
                      <circle cx="130" cy="85" r="10" fill="#B45309" />
                      <circle cx="130" cy="85" r="38" fill="none" stroke="#B45309" strokeWidth="2" strokeDasharray="5 5" />
                    </>
                  )}
                  {activeJar.visualMode === "with" && (
                    <>
                      <circle cx="110" cy="85" r="11" fill="#0B6E4F" />
                      <circle cx="150" cy="85" r="11" fill="#B45309" />
                      <line x1="121" y1="85" x2="139" y2="85" stroke="#18221F" strokeWidth="2.5" />
                    </>
                  )}
                  {activeJar.visualMode === "for" && (
                    <>
                      <circle cx="42" cy="85" r="10" fill="#0B6E4F" />
                      <path d="M56 85 C70 60, 75 60, 84 72" fill="none" stroke="#B45309" strokeWidth="2.5" strokeDasharray="4 3" />
                      <polygon points="130,72 142,96 118,96" fill="#B45309" />
                    </>
                  )}
                </svg>
                <p className="mt-2.5 text-sm font-bold text-[#14253B]">{activeJar.bm}</p>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="p-4 rounded-2xl bg-[#FFFDF7] border border-[#EAB308]/50 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#5A6862]">Contoh Buku Teks (hlm. 49)</span>
                    <button
                      type="button"
                      onClick={() => onPlayAudio(activeJar.sentence, activeJar.sentenceBm)}
                      className="px-3 py-1.5 rounded-full bg-[#0B6E4F] text-white text-xs font-bold hover:bg-[#08543C] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Dengar</span>
                    </button>
                  </div>
                  <p dir="rtl" className="font-arabic text-2xl sm:text-3xl font-bold text-[#14253B] text-right">
                    {getArabic(activeJar.sentence, showHarakat)}
                  </p>
                  {showBm && <p className="text-sm text-[#4B5853]">{activeJar.sentenceBm}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3.5 rounded-xl border border-[#F59E0B]/40 bg-[#FFF8EB]">
                    <p className="text-xs font-semibold text-[#9A3412]">Huruf al-Jar</p>
                    <p dir="rtl" className="font-arabic text-2xl font-bold text-[#B45309] text-right">
                      {getArabic(activeJar.harf, showHarakat)}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#10B981]/40 bg-[#EEFCF2]">
                    <p className="text-xs font-semibold text-[#065F46]">Ism Majrur (Kasrah)</p>
                    <p dir="rtl" className="font-arabic text-2xl font-bold text-[#0B6E4F] text-right">
                      {getArabic(activeJar.majrur, showHarakat)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3B. Special Interactive Lab: Lesson 12 (Zarf Time Wheel & Spatial Board) */}
        {lesson.specialLab === "zarf" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white/95 rounded-2xl border-2 border-[#E9B45A] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#FEF0D2]">
                <div>
                  <h3 className="text-base font-extrabold text-[#14253B]">
                    Roda Masa · ظَرْفُ الزَّمَانِ
                  </h3>
                  {showBm && (
                    <p className="text-xs text-[#5A6862]">Klik waktu untuk meneroka keterangan masa.</p>
                  )}
                </div>
                {activeTime.isNight ? (
                  <Moon className="w-5 h-5 text-[#1D4ED8]" />
                ) : (
                  <Sun className="w-5 h-5 text-[#D97706]" />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {ZARF_TIME_ITEMS.map((item) => {
                  const isActive = item.id === activeTime.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveZarfTimeId(item.id);
                        onPlayAudio(item.sentence, item.sentenceBm);
                      }}
                      className={`p-2.5 rounded-xl border-2 text-center transition-all cursor-pointer ${
                        isActive
                          ? "bg-gradient-to-b from-[#F59E0B] to-[#B45309] text-white border-[#92400E]"
                          : "bg-[#FFFDF7] text-[#14253B] border-[#FDE68A] hover:border-[#D97706]"
                      }`}
                    >
                      <p dir="rtl" className="font-arabic text-xl font-bold leading-snug">
                        {getArabic(item.word, showHarakat)}
                      </p>
                      <p className={`text-[11px] font-mono tabular-nums mt-0.5 ${isActive ? "text-white/90" : "text-[#5A6862]"}`}>
                        {item.timeLabel}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-[#FFF8EB] border border-[#F59E0B]/40 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#5A6862]">
                  <span className="font-semibold">{activeTime.bm}</span>
                  <button
                    type="button"
                    onClick={() => onPlayAudio(activeTime.sentence, activeTime.sentenceBm)}
                    className="text-[#0B6E4F] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Dengar</span>
                  </button>
                </div>
                <p dir="rtl" className="font-arabic text-2xl font-bold text-[#14253B] text-right">
                  {getArabic(activeTime.sentence, showHarakat)}
                </p>
                {showBm && <p className="text-xs text-[#4B5853]">{activeTime.sentenceBm}</p>}
              </div>
            </div>

            <div className="bg-white/95 rounded-2xl border-2 border-[#C084FC] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F3E8FF]">
                <div>
                  <h3 className="text-base font-extrabold text-[#14253B]">
                    Peta Ruang · ظَرْفُ الْمَكَانِ
                  </h3>
                  {showBm && (
                    <p className="text-xs text-[#5A6862]">Klik kedudukan ruang di sekeliling titik rujukan.</p>
                  )}
                </div>
                <Compass className="w-5 h-5 text-[#7E22CE]" />
              </div>

              <div className="relative h-56 rounded-xl bg-[#FAF5FF] border border-[#D8B4FE] overflow-hidden">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-full bg-white border-2 border-[#C084FC] text-xs font-bold text-[#581C87] shadow-xs">
                  Rujukan
                </div>

                {ZARF_SPACE_ITEMS.map((item) => {
                  const isActive = item.id === activeSpace.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      style={{ left: `${item.x}%`, top: `${item.y}%` }}
                      onClick={() => {
                        setActiveZarfSpaceId(item.id);
                        onPlayAudio(item.sentence, item.sentenceBm);
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full border-2 transition-all cursor-pointer whitespace-nowrap ${
                        isActive
                          ? "bg-gradient-to-b from-[#A855F7] to-[#6B21A8] text-white border-white z-10 shadow-md"
                          : "bg-white text-[#14253B] border-[#D8B4FE] hover:border-[#7E22CE]"
                      }`}
                    >
                      <span dir="rtl" className="font-arabic text-lg font-bold leading-none">
                        {getArabic(item.word, showHarakat)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5FF] border border-[#D8B4FE] space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#5A6862]">
                  <span className="font-semibold">{activeSpace.bm}</span>
                  <button
                    type="button"
                    onClick={() => onPlayAudio(activeSpace.sentence, activeSpace.sentenceBm)}
                    className="text-[#0B6E4F] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Dengar</span>
                  </button>
                </div>
                <p dir="rtl" className="font-arabic text-2xl font-bold text-[#14253B] text-right">
                  {getArabic(activeSpace.sentence, showHarakat)}
                </p>
                {showBm && <p className="text-xs text-[#4B5853]">{activeSpace.sentenceBm}</p>}
              </div>
            </div>
          </section>
        )}
      </div>
    </OrnateParchmentFrame>
  );
}
