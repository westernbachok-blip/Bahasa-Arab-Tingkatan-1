import { useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, Star, Volume2, XCircle } from "lucide-react";
import { getArabic } from "../data/lessons";
import type { ArabicText, LessonExercise } from "../types/lesson";
import {
  ArabicNumberBadge,
  OrnateParchmentFrame,
  PASTEL_THEMES,
  toArabicIndic,
} from "./OrnateLessonFrame";

interface ExerciseRunnerProps {
  exercises: LessonExercise[];
  showHarakat: boolean;
  showBm: boolean;
  onPlayAudio: (arabic: ArabicText, bm: string) => void;
  onCompleteScore: (pct: number) => void;
}

export function ExerciseRunner({
  exercises,
  showHarakat,
  showBm,
  onPlayAudio,
  onCompleteScore,
}: ExerciseRunnerProps) {
  const [choiceAnswers, setChoiceAnswers] = useState<Record<string, number>>({});
  const [extractAnswers, setExtractAnswers] = useState<Record<string, string>>({});
  const [activeBucketByEx, setActiveBucketByEx] = useState<Record<string, string>>({});
  const [matchSelectedRight, setMatchSelectedRight] = useState<Record<string, string | null>>({});
  const [matchPairsState, setMatchPairsState] = useState<Record<string, Record<string, string>>>({});
  const [tileSelections, setTileSelections] = useState<Record<string, number[]>>({});
  const [checkedTiles, setCheckedTiles] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const scoreSummary = useMemo(() => {
    let total = 0;
    let correct = 0;

    for (const ex of exercises) {
      if (ex.type === "choice") {
        for (const item of ex.items) {
          total += 1;
          if (choiceAnswers[item.id] === item.correctIndex) correct += 1;
        }
      } else if (ex.type === "extract") {
        for (const item of ex.items) {
          item.targetWords.forEach((tw, idx) => {
            total += 1;
            if (extractAnswers[`${item.id}::${idx}`] === tw.bucketId) correct += 1;
          });
        }
      } else if (ex.type === "match") {
        const mapped = matchPairsState[ex.id] ?? {};
        for (const pair of ex.pairs) {
          total += 1;
          if (mapped[pair.id] === pair.id) correct += 1;
        }
      } else if (ex.type === "tile-builder") {
        for (const item of ex.items) {
          total += 1;
          const sel = tileSelections[item.id] ?? [];
          if (
            sel.length === item.expectedOrder.length &&
            sel.every((v, idx) => v === item.expectedOrder[idx])
          ) {
            correct += 1;
          }
        }
      }
    }

    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const stars = pct >= 90 ? 3 : pct >= 65 ? 2 : pct >= 35 ? 1 : 0;
    return { total, correct, pct, stars };
  }, [choiceAnswers, exercises, extractAnswers, matchPairsState, tileSelections]);

  const handleSubmitAll = () => {
    setSubmitted(true);
    onCompleteScore(scoreSummary.pct);
  };

  const handleResetAll = () => {
    setChoiceAnswers({});
    setExtractAnswers({});
    setMatchPairsState({});
    setMatchSelectedRight({});
    setTileSelections({});
    setCheckedTiles({});
    setSubmitted(false);
  };

  return (
    <OrnateParchmentFrame variant="tamrinat">
      <div className="space-y-7">
        {exercises.map((ex, exIndex) => (
          <section
            key={ex.id}
            className="rounded-2xl bg-white/95 border-2 border-[#EAB308]/45 p-4 sm:p-6 space-y-5 shadow-[0_4px_14px_rgba(146,84,12,0.08)]"
          >
            {/* Exercise Instruction Banner */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#FEF0C7]">
              <div className="space-y-0.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#9A3412] text-[11px] font-extrabold">
                  Latihan {exIndex + 1}
                </span>
                {showBm && (
                  <p className="text-sm font-semibold text-[#334155]">
                    {ex.instructionBm}
                  </p>
                )}
              </div>
              <p
                dir="rtl"
                className="font-arabic text-xl sm:text-2xl font-bold text-[#14253B] text-right"
              >
                {getArabic(ex.instructionAr, showHarakat)}
              </p>
            </div>

            {/* TYPE 1: CHOICE / FILL-IN-THE-BLANKS */}
            {ex.type === "choice" && (
              <div className="space-y-3.5">
                {ex.items.map((item, idx) => {
                  const selected = choiceAnswers[item.id];
                  const isAnswered = selected !== undefined;
                  const isCorrect = selected === item.correctIndex;

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border-2 border-[#F5D08A] bg-[#FFFDF7] p-4 space-y-3"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        {showBm ? (
                          <p className="text-sm font-medium text-[#3B4E62] order-2 md:order-1">
                            {item.promptBm}
                          </p>
                        ) : (
                          <div className="order-2 md:order-1" />
                        )}

                        <div className="flex items-center justify-end gap-3 order-1 md:order-2">
                          <p
                            dir="rtl"
                            className="font-arabic text-xl sm:text-2xl font-bold text-[#14253B] text-right"
                          >
                            {getArabic(item.promptAr, showHarakat)}
                          </p>
                          <ArabicNumberBadge number={idx + 1} size="sm" />
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2 pt-1" dir="rtl">
                        {item.options.map((opt, optIdx) => {
                          const isPicked = selected === optIdx;
                          const showRight = isAnswered && optIdx === item.correctIndex;
                          const showWrong = isPicked && optIdx !== item.correctIndex;
                          const theme = PASTEL_THEMES[optIdx % PASTEL_THEMES.length];

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setChoiceAnswers((prev) => ({
                                  ...prev,
                                  [item.id]: optIdx,
                                }))
                              }
                              className={`px-4 py-2 rounded-xl border-2 font-arabic text-xl font-bold transition-all cursor-pointer ${
                                showRight
                                  ? "bg-[#DCFCE7] border-[#16A34A] text-[#14532D] scale-[1.02]"
                                  : showWrong
                                    ? "bg-[#FFE4E6] border-[#E11D48] text-[#9F1239]"
                                    : isPicked
                                      ? "bg-[#0B6E4F] text-white border-[#064E3B]"
                                      : `bg-gradient-to-b ${theme.cardBg} ${theme.cardBorder} text-[#14253B] hover:brightness-95`
                              }`}
                            >
                              {getArabic(opt, showHarakat)}
                            </button>
                          );
                        })}
                      </div>

                      {isAnswered && (
                        <div
                          className={`pt-1.5 flex items-start gap-2 text-xs font-medium ${
                            isCorrect ? "text-[#0B6E4F]" : "text-[#BE123C]"
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          )}
                          <span>
                            <strong>{isCorrect ? "Betul!" : "Semak semula:"}</strong>{" "}
                            {item.explanationBm}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* TYPE 2: EXTRACT WORDS INTO COLOR-CODED CLASSIFICATION TABLE (Matching Reference Mockup!) */}
            {ex.type === "extract" && (
              <div className="space-y-4">
                {/* Glossy Bucket Category Selector Pills */}
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#FFF8E7] border border-[#F5D08A] px-3.5 py-2.5">
                  <span className="text-xs font-bold text-[#7C3F06] mr-1">
                    Pilih lajur dahulu, kemudian klik perkataan:
                  </span>
                  {ex.buckets.map((bucket, bIdx) => {
                    const currentBucket = activeBucketByEx[ex.id] ?? ex.buckets[0].id;
                    const isActive = currentBucket === bucket.id;
                    const theme = PASTEL_THEMES[bIdx % PASTEL_THEMES.length];

                    return (
                      <button
                        key={bucket.id}
                        type="button"
                        onClick={() =>
                          setActiveBucketByEx((prev) => ({
                            ...prev,
                            [ex.id]: bucket.id,
                          }))
                        }
                        className={`px-3.5 py-1.5 rounded-full border-2 text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                          isActive
                            ? `bg-gradient-to-b ${theme.pillBg} ${theme.pillBorder} text-white shadow-sm scale-[1.03]`
                            : `bg-gradient-to-b ${theme.cardBg} ${theme.cardBorder} ${theme.accentText} hover:brightness-95`
                        }`}
                      >
                        <span dir="rtl" className="font-arabic text-base leading-none">
                          {getArabic(bucket.labelAr, showHarakat)}
                        </span>
                        {showBm && <span>· {bucket.labelBm}</span>}
                      </button>
                    );
                  })}
                </div>

                {/* 2-Column Interactive Layout: Color-Coded Classification Table (Left) + Numbered Sentence Cards (Right) */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  {/* Left: Color-Coded Live Classification Table (الرقم | الاسم | الفعل | الحرف ...) */}
                  <div className="xl:col-span-6 order-2 xl:order-1 overflow-x-auto rounded-2xl border-2 border-[#CBD5E1] bg-white shadow-xs">
                    <table className="w-full border-collapse text-center" dir="rtl">
                      <thead>
                        <tr>
                          <th className="py-2.5 px-2 bg-[#E2E8F0] text-[#1E293B] font-arabic text-base sm:text-lg font-bold border-b border-l border-[#CBD5E1] w-14">
                            الرقم
                          </th>
                          {ex.buckets.map((bucket, bIdx) => {
                            const theme = PASTEL_THEMES[bIdx % PASTEL_THEMES.length];
                            return (
                              <th
                                key={bucket.id}
                                className={`py-2.5 px-2 font-arabic text-base sm:text-lg font-bold border-b border-l last:border-l-0 border-[#CBD5E1] ${theme.colHeader}`}
                              >
                                {getArabic(bucket.labelAr, showHarakat)}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {ex.items.map((item, rowIdx) => (
                          <tr key={item.id} className="border-b last:border-b-0 border-[#E2E8F0]">
                            <td className="py-2.5 px-2 bg-[#F8FAFC] font-arabic text-lg font-bold text-[#14253B] border-l border-[#CBD5E1]">
                              {toArabicIndic(rowIdx + 1)}
                            </td>
                            {ex.buckets.map((bucket, bIdx) => {
                              const theme = PASTEL_THEMES[bIdx % PASTEL_THEMES.length];
                              const placedWords = item.targetWords
                                .map((tw, wIdx) => ({
                                  tw,
                                  assigned: extractAnswers[`${item.id}::${wIdx}`],
                                }))
                                .filter((entry) => entry.assigned === bucket.id);

                              return (
                                <td
                                  key={bucket.id}
                                  className={`py-2 px-1.5 border-l last:border-l-0 border-[#CBD5E1] ${theme.colCell}`}
                                >
                                  <div className="flex flex-wrap justify-center gap-1 min-h-[28px] items-center">
                                    {placedWords.map(({ tw }, pIdx) => {
                                      const right = tw.bucketId === bucket.id;
                                      return (
                                        <span
                                          key={pIdx}
                                          className={`px-2 py-0.5 rounded-md font-arabic text-base font-bold ${
                                            right
                                              ? "bg-[#DCFCE7] text-[#14532D]"
                                              : "bg-[#FFE4E6] text-[#9F1239]"
                                          }`}
                                        >
                                          {getArabic(tw.word, showHarakat)} {right ? "✓" : "✕"}
                                        </span>
                                      );
                                    })}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Right: Numbered Sentences Card with Pink Scalloped Badges & Tappable Words */}
                  <div className="xl:col-span-6 order-1 xl:order-2 rounded-2xl border-2 border-[#F5BE68] bg-gradient-to-b from-[#FFFBF0] to-[#FEF2D6] p-3.5 sm:p-4 space-y-2.5">
                    {ex.items.map((item, idx) => {
                      const selectedBucketId = activeBucketByEx[ex.id] ?? ex.buckets[0].id;
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl bg-white/90 border border-[#F5D08A] px-3.5 py-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onPlayAudio(item.sentenceAr, item.sentenceBm)}
                              aria-label={`Dengar ayat ${idx + 1}`}
                              className="w-8 h-8 rounded-full bg-[#ECFDF5] hover:bg-[#0B6E4F] text-[#0B6E4F] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>

                            <div className="flex items-center gap-2.5 flex-1 justify-end flex-wrap" dir="rtl">
                              <ArabicNumberBadge number={idx + 1} size="sm" />
                              {item.targetWords.map((tw, wIdx) => {
                                const key = `${item.id}::${wIdx}`;
                                const assigned = extractAnswers[key];
                                const bucketObj = ex.buckets.find((b) => b.id === assigned);
                                const isCorrect = assigned === tw.bucketId;

                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    onClick={() =>
                                      setExtractAnswers((prev) => ({
                                        ...prev,
                                        [key]: selectedBucketId,
                                      }))
                                    }
                                    className={`px-3 py-1 rounded-xl border-2 text-right transition-all cursor-pointer ${
                                      assigned
                                        ? isCorrect
                                          ? "bg-[#DCFCE7] border-[#16A34A] text-[#14532D]"
                                          : "bg-[#FFE4E6] border-[#E11D48] text-[#9F1239]"
                                        : "bg-[#FFFDF7] border-[#E2E8F0] text-[#14253B] hover:border-[#0B6E4F]"
                                    }`}
                                  >
                                    <span className="font-arabic text-xl font-bold block leading-snug">
                                      {getArabic(tw.word, showHarakat)}
                                    </span>
                                    {bucketObj && (
                                      <span className="text-[10px] font-sans font-bold block">
                                        {bucketObj.labelBm} {isCorrect ? "✓" : "✕"}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {showBm && (
                            <p className="text-[11px] text-[#5A6862] pl-10">
                              {item.sentenceBm}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TYPE 3: MATCH COLUMN أ TO COLUMN ب */}
            {ex.type === "match" && (
              <div className="space-y-4">
                {showBm && (
                  <p className="text-xs font-semibold text-[#7C3F06] bg-[#FFF8E7] border border-[#F5D08A] rounded-xl px-3.5 py-2">
                    Klik satu perkataan di sebelah kanan (قائمة أ), kemudian klik padanannya di sebelah kiri (قائمة ب).
                  </p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Left Column (قائمة ب) */}
                  <div className="space-y-2.5 order-2 md:order-1">
                    <p className="text-xs font-extrabold text-[#0B4A8A] text-right">
                      قائمة (ب) · Jawapan
                    </p>
                    {ex.pairs
                      .slice()
                      .reverse()
                      .map((pair) => {
                        const mapped = matchPairsState[ex.id] ?? {};
                        const matchedRightId = Object.keys(mapped).find(
                          (rId) => mapped[rId] === pair.id
                        );
                        const isCorrect = matchedRightId === pair.id;
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => {
                              const activeRight = matchSelectedRight[ex.id];
                              if (!activeRight) return;
                              setMatchPairsState((prev) => ({
                                ...prev,
                                [ex.id]: {
                                  ...(prev[ex.id] ?? {}),
                                  [activeRight]: pair.id,
                                },
                              }));
                              setMatchSelectedRight((prev) => ({ ...prev, [ex.id]: null }));
                            }}
                            className={`w-full p-3.5 rounded-2xl border-2 text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                              matchedRightId
                                ? isCorrect
                                  ? "bg-[#DCFCE7] border-[#16A34A] text-[#14532D]"
                                  : "bg-[#FFE4E6] border-[#E11D48] text-[#9F1239]"
                                : "bg-[#EEF8FF] border-[#74BCEE] hover:brightness-95 text-[#14253B]"
                            }`}
                          >
                            <span className="text-xs font-semibold text-[#3B4E62]">
                              {showBm ? pair.leftBm : ""}
                              {matchedRightId ? (isCorrect ? " · Betul ✓" : " · Semak ✕") : ""}
                            </span>
                            <span dir="rtl" className="font-arabic text-xl font-bold">
                              {getArabic(pair.leftAr, showHarakat)}
                            </span>
                          </button>
                        );
                      })}
                  </div>

                  {/* Right Column (قائمة أ) */}
                  <div className="space-y-2.5 order-1 md:order-2">
                    <p className="text-xs font-extrabold text-[#8D124B] text-right">
                      قائمة (أ) · Perkataan
                    </p>
                    {ex.pairs.map((pair, idx) => {
                      const isSelected = matchSelectedRight[ex.id] === pair.id;
                      const mappedLeft = (matchPairsState[ex.id] ?? {})[pair.id];
                      const isCorrect = mappedLeft === pair.id;
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          onClick={() =>
                            setMatchSelectedRight((prev) => ({
                              ...prev,
                              [ex.id]: pair.id,
                            }))
                          }
                          className={`w-full p-3.5 rounded-2xl border-2 text-right flex items-center justify-between gap-3 transition-all cursor-pointer ${
                            isSelected
                              ? "bg-gradient-to-b from-[#0E8845] to-[#08543C] text-white border-[#F5B82E] shadow-md"
                              : mappedLeft
                                ? isCorrect
                                  ? "bg-[#DCFCE7] border-[#16A34A] text-[#14532D]"
                                  : "bg-[#FFE4E6] border-[#E11D48] text-[#9F1239]"
                                : "bg-[#FFF1F7] border-[#EA8AB7] hover:brightness-95 text-[#14253B]"
                          }`}
                        >
                          <span
                            className={`text-xs font-semibold ${
                              isSelected ? "text-white/90" : "text-[#5A6862]"
                            }`}
                          >
                            {showBm ? pair.rightBm : ""}
                          </span>
                          <div className="flex items-center gap-2.5">
                            <span dir="rtl" className="font-arabic text-2xl font-bold">
                              {getArabic(pair.rightAr, showHarakat)}
                            </span>
                            <ArabicNumberBadge number={idx + 1} size="sm" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TYPE 4: GUIDED ARABIC WORD-TILE BUILDER */}
            {ex.type === "tile-builder" && (
              <div className="space-y-4">
                {ex.items.map((item, idx) => {
                  const chosen = tileSelections[item.id] ?? [];
                  const isChecked = Boolean(checkedTiles[item.id]);
                  const isComplete = chosen.length === item.expectedOrder.length;
                  const isCorrect =
                    isComplete &&
                    chosen.every((val, i) => val === item.expectedOrder[i]);

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border-2 border-[#F5D08A] bg-[#FFFDF7] p-4 space-y-3.5"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        {showBm ? (
                          <p className="text-sm font-medium text-[#3B4E62] order-2 md:order-1">
                            {item.promptBm}
                          </p>
                        ) : (
                          <div className="order-2 md:order-1" />
                        )}
                        <div className="flex items-center justify-end gap-2.5 order-1 md:order-2">
                          <p dir="rtl" className="font-arabic text-xl font-bold text-[#14253B] text-right">
                            {getArabic(item.promptAr, showHarakat)}
                          </p>
                          <ArabicNumberBadge number={idx + 1} size="sm" />
                        </div>
                      </div>

                      {/* Answer Tray */}
                      <div
                        dir="rtl"
                        className={`min-h-[58px] rounded-xl border-2 border-dashed p-3 flex flex-wrap items-center gap-2 transition-colors ${
                          isChecked
                            ? isCorrect
                              ? "border-[#16A34A] bg-[#DCFCE7]/50"
                              : "border-[#E11D48] bg-[#FFE4E6]/50"
                            : "border-[#EAB308] bg-white"
                        }`}
                      >
                        {chosen.length === 0 ? (
                          <span className="text-xs font-sans text-[#7A8781]">
                            Klik jubin perkataan di bawah mengikut susunan ayat yang betul...
                          </span>
                        ) : (
                          chosen.map((tileIdx, pos) => (
                            <button
                              key={`${tileIdx}-${pos}`}
                              type="button"
                              onClick={() => {
                                setCheckedTiles((p) => ({ ...p, [item.id]: false }));
                                setTileSelections((prev) => ({
                                  ...prev,
                                  [item.id]: (prev[item.id] ?? []).filter((_, i) => i !== pos),
                                }));
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] text-white font-arabic text-xl font-bold shadow-xs cursor-pointer"
                            >
                              {getArabic(item.tiles[tileIdx], showHarakat)}
                            </button>
                          ))
                        )}
                      </div>

                      {/* Available Tiles */}
                      <div dir="rtl" className="flex flex-wrap gap-2">
                        {item.tiles.map((tile, tIdx) => {
                          const used = chosen.includes(tIdx);
                          const theme = PASTEL_THEMES[tIdx % PASTEL_THEMES.length];
                          return (
                            <button
                              key={tIdx}
                              type="button"
                              disabled={used}
                              onClick={() => {
                                setCheckedTiles((p) => ({ ...p, [item.id]: false }));
                                setTileSelections((prev) => ({
                                  ...prev,
                                  [item.id]: [...(prev[item.id] ?? []), tIdx],
                                }));
                              }}
                              className={`px-4 py-1.5 rounded-xl border-2 font-arabic text-xl font-bold transition-all ${
                                used
                                  ? "opacity-35 bg-[#ECEEE9] border-[#E4E6E1] cursor-not-allowed"
                                  : `bg-gradient-to-b ${theme.cardBg} ${theme.cardBorder} text-[#14253B] hover:scale-105 cursor-pointer`
                              }`}
                            >
                              {getArabic(tile, showHarakat)}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!isComplete}
                            onClick={() =>
                              setCheckedTiles((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="px-4 py-2 rounded-full bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                          >
                            Semak Susunan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTileSelections((prev) => ({ ...prev, [item.id]: [] }));
                              setCheckedTiles((prev) => ({ ...prev, [item.id]: false }));
                            }}
                            className="px-3 py-2 rounded-full border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset</span>
                          </button>
                        </div>

                        {isChecked && (
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`text-xs font-bold inline-flex items-center gap-1.5 ${
                                isCorrect ? "text-[#0B6E4F]" : "text-[#BE123C]"
                              }`}
                            >
                              {isCorrect ? (
                                <>
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>Tepat! {item.modelAnswerBm}</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-4 h-4" />
                                  <span>
                                    Jawapan betul:{" "}
                                    <span dir="rtl" className="font-arabic text-base">
                                      {getArabic(item.modelAnswerAr, showHarakat)}
                                    </span>
                                  </span>
                                </>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onPlayAudio(item.modelAnswerAr, item.modelAnswerBm)
                              }
                              aria-label="Dengar jawapan model"
                              className="w-8 h-8 rounded-full bg-[#DCFCE7] text-[#0B6E4F] flex items-center justify-center cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ))}

        {/* Final Lesson Exercise Summary & Save Stars Bar */}
        <div className="rounded-2xl bg-gradient-to-r from-[#ECFDF5] via-[#FFFDF5] to-[#FEF3C7] border-2 border-[#EAB308] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-base font-extrabold text-[#14253B]">
              Rekod Pencapaian Latihan
            </p>
            <p className="text-xs font-medium text-[#475569] tabular-nums">
              {submitted
                ? `Skor anda: ${scoreSummary.correct} / ${scoreSummary.total} (${scoreSummary.pct}%)`
                : "Lengkapkan latihan di atas dan tekan simpan untuk mengumpul bintang penguasaan."}
            </p>
            {submitted && (
              <div className="flex items-center gap-1 pt-1">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      n <= scoreSummary.stars
                        ? "fill-[#F59E0B] text-[#B45309]"
                        : "text-[#CBD5E1]"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleResetAll}
              className="px-4 py-2.5 rounded-full border-2 border-[#CBD5E1] bg-white text-xs sm:text-sm font-bold text-[#475569] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              Cuba Semula
            </button>
            <button
              type="button"
              onClick={handleSubmitAll}
              className="px-6 py-2.5 rounded-full bg-gradient-to-b from-[#16A34A] to-[#0B6E4F] border-2 border-white shadow-[0_6px_14px_rgba(11,110,79,0.3)] text-white text-xs sm:text-sm font-extrabold hover:brightness-105 transition-all cursor-pointer"
            >
              Simpan Skor Latihan
            </button>
          </div>
        </div>
      </div>
    </OrnateParchmentFrame>
  );
}
