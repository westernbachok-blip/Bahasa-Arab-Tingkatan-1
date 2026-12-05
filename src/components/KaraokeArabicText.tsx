import { useMemo } from "react";
import type { ArabicText } from "../types/lesson";
import type { SpeechEnvelope } from "../hooks/useLessonAudio";

export interface KaraokeToken {
  displayWithHarakat: string;
  displayPlain: string;
  normalized: string;
  isSeparator: boolean;
  start: number;
  end: number;
}

const SEPARATOR_REGEX = /^[—–\-·•,،:؛.!?()]+$/;
const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

export function normalizeArabicWord(word: string): string {
  return word
    .replace(ARABIC_DIACRITICS, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\u0621-\u064A]/g, "")
    .trim();
}

/**
 * Estimates relative spoken weight of an Arabic word based on base consonants,
 * long vowels (مد), shadda (تشديد), and tanwin.
 */
function arabicPhoneticWeight(wordWithHarakat: string): number {
  const clean = wordWithHarakat.replace(/[،.:؛!?()«»"']/g, "");
  const baseLetters = clean.replace(ARABIC_DIACRITICS, "");
  const baseLen = Math.max(1, baseLetters.length);
  const longVowels = (baseLetters.match(/[اويىآ]/g) ?? []).length;
  const shaddas = (clean.match(/\u0651/g) ?? []).length;
  const tanwin = (clean.match(/[\u064B-\u064D]/g) ?? []).length;
  const commaPause = /[،؛:]/.test(wordWithHarakat) ? 1.1 : 0;
  return baseLen * 1.0 + longVowels * 0.45 + shaddas * 0.55 + tanwin * 0.4 + commaPause + 0.7;
}

function splitTokens(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Maps each token in an Arabic sentence to a [start, end] time window in seconds,
 * guided by real MP3 speech start/end bounds and any detected mid-sentence pause
 * (e.g. across an em-dash "—" separating paired textbook examples).
 */
export function buildKaraokeTimings(
  arabic: ArabicText,
  duration: number,
  envelope: SpeechEnvelope | null
): KaraokeToken[] {
  const harakatParts = splitTokens(arabic.withHarakat);
  const plainParts = splitTokens(arabic.plain);
  const count = harakatParts.length;
  if (count === 0) return [];

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const speechStart =
    envelope && safeDuration > 0
      ? Math.max(0, Math.min(envelope.speechStart, safeDuration * 0.45))
      : safeDuration * 0.04;
  const speechEnd =
    envelope && safeDuration > 0
      ? Math.max(speechStart + 0.15, Math.min(envelope.speechEnd, safeDuration))
      : safeDuration * 0.96;

  // Group into clauses separated by em-dash / middle-dot separators
  const clauses: Array<{
    indices: number[];
    separatorIdxAfter?: number;
  }> = [];
  let currentIndices: number[] = [];

  for (let i = 0; i < count; i++) {
    const isSep = SEPARATOR_REGEX.test(harakatParts[i]);
    if (isSep) {
      clauses.push({ indices: currentIndices, separatorIdxAfter: i });
      currentIndices = [];
    } else {
      currentIndices.push(i);
    }
  }
  if (currentIndices.length > 0 || clauses.length === 0) {
    clauses.push({ indices: currentIndices });
  }

  const timings: Array<{ start: number; end: number }> = Array.from(
    { length: count },
    () => ({ start: 0, end: 0 })
  );

  if (safeDuration > 0) {
    // Check if we can snap clause boundaries onto real detected MP3 silence gaps
    const numGapsNeeded = clauses.length - 1;
    const internalGaps = (envelope?.silenceGaps ?? [])
      .filter(
        (g) =>
          g.start > speechStart + 0.25 &&
          g.end < speechEnd - 0.25 &&
          g.end - g.start >= 0.14
      )
      .sort((a, b) => b.end - b.start - (a.end - a.start));

    let clauseRanges: Array<{ start: number; end: number }> | null = null;
    let sepRanges: Array<{ start: number; end: number }> = [];

    if (numGapsNeeded > 0 && internalGaps.length >= numGapsNeeded) {
      const picked = internalGaps
        .slice(0, numGapsNeeded)
        .sort((a, b) => a.start - b.start);

      clauseRanges = [];
      sepRanges = [];
      let cursor = speechStart;
      for (const gap of picked) {
        clauseRanges.push({ start: cursor, end: gap.start });
        sepRanges.push({ start: gap.start, end: gap.end });
        cursor = gap.end;
      }
      clauseRanges.push({ start: cursor, end: speechEnd });
    }

    if (clauseRanges) {
      clauses.forEach((clause, cIdx) => {
        const range = clauseRanges![cIdx];
        const span = Math.max(0.05, range.end - range.start);
        const weights = clause.indices.map((idx) =>
          arabicPhoneticWeight(harakatParts[idx])
        );
        const totalW = weights.reduce((a, b) => a + b, 0) || 1;
        let cur = range.start;
        clause.indices.forEach((idx, j) => {
          const wSpan = (weights[j] / totalW) * span;
          timings[idx] = { start: cur, end: cur + wSpan };
          cur += wSpan;
        });
        if (
          clause.separatorIdxAfter !== undefined &&
          sepRanges[cIdx]
        ) {
          timings[clause.separatorIdxAfter] = sepRanges[cIdx];
        }
      });
    } else {
      // Single continuous weighted timeline across [speechStart, speechEnd]
      const weights = harakatParts.map((part) =>
        SEPARATOR_REGEX.test(part) ? 2.6 : arabicPhoneticWeight(part)
      );
      const totalW = weights.reduce((a, b) => a + b, 0) || 1;
      const span = Math.max(0.05, speechEnd - speechStart);
      let cur = speechStart;
      for (let i = 0; i < count; i++) {
        const wSpan = (weights[i] / totalW) * span;
        timings[i] = { start: cur, end: cur + wSpan };
        cur += wSpan;
      }
    }
  }

  return harakatParts.map((hPart, i) => ({
    displayWithHarakat: hPart,
    displayPlain: plainParts[i] ?? hPart.replace(ARABIC_DIACRITICS, ""),
    normalized: normalizeArabicWord(hPart),
    isSeparator: SEPARATOR_REGEX.test(hPart),
    start: timings[i].start,
    end: timings[i].end,
  }));
}

export function findActiveKaraokeIndex(
  tokens: KaraokeToken[],
  currentTime: number
): number {
  if (tokens.length === 0) return -1;
  // Slightly look ahead (40ms) so highlight lands crisply with human perception
  const t = currentTime + 0.04;
  for (let i = 0; i < tokens.length; i++) {
    if (t >= tokens[i].start && t < tokens[i].end) {
      return i;
    }
  }
  if (t >= tokens[tokens.length - 1].end && tokens[tokens.length - 1].end > 0) {
    return tokens.length - 1;
  }
  return -1;
}

interface KaraokeArabicTextProps {
  arabic: ArabicText;
  showHarakat: boolean;
  isActive: boolean;
  currentTime: number;
  duration: number;
  speechEnvelope: SpeechEnvelope | null;
  className?: string;
  compact?: boolean;
}

export function KaraokeArabicText({
  arabic,
  showHarakat,
  isActive,
  currentTime,
  duration,
  speechEnvelope,
  className = "",
  compact = false,
}: KaraokeArabicTextProps) {
  const tokens = useMemo(
    () => buildKaraokeTimings(arabic, duration, speechEnvelope),
    [arabic, duration, speechEnvelope]
  );

  const activeIdx =
    isActive && duration > 0 ? findActiveKaraokeIndex(tokens, currentTime) : -1;

  if (!isActive || tokens.length === 0) {
    return (
      <span dir="rtl" className={className}>
        {showHarakat ? arabic.withHarakat : arabic.plain}
      </span>
    );
  }

  return (
    <span dir="rtl" className={className}>
      {tokens.map((tok, i) => {
        const text = showHarakat ? tok.displayWithHarakat : tok.displayPlain;
        const isCurrent = i === activeIdx && !tok.isSeparator;
        const isSpoken = activeIdx > -1 && i < activeIdx && !tok.isSeparator;

        if (tok.isSeparator) {
          return (
            <span
              key={i}
              className="mx-1.5 text-[#9AA6A1] font-normal select-none"
            >
              {text}
            </span>
          );
        }

        return (
          <span key={i}>
            <span
              className={`inline-block rounded-md transition-colors duration-100 ${
                compact ? "px-1 py-0" : "px-1.5 py-0.5"
              } ${
                isCurrent
                  ? "bg-[#0B6E4F] text-white shadow-xs"
                  : isSpoken
                    ? "text-[#0B6E4F]"
                    : "text-[#18221F]/55"
              }`}
            >
              {text}
            </span>
            {i < tokens.length - 1 ? " " : ""}
          </span>
        );
      })}
    </span>
  );
}
