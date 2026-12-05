import {
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  ListMusic,
} from "lucide-react";
import type { LessonAudioController } from "../hooks/useLessonAudio";
import { KaraokeArabicText } from "./KaraokeArabicText";

interface AudioPlaybackBarProps {
  audio: LessonAudioController;
  showHarakat: boolean;
  showBm: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const SPEED_OPTIONS = [0.75, 1, 1.25];

export function AudioPlaybackBar({
  audio,
  showHarakat,
  showBm,
}: AudioPlaybackBarProps) {
  const activeArabicObj = audio.activeAdHocText
    ? audio.activeAdHocText.arabic
    : audio.currentTrack
      ? audio.currentTrack.arabic
      : null;

  const displayBm = audio.activeAdHocText
    ? audio.activeAdHocText.bm
    : audio.currentTrack?.bm ?? "";

  const trackMeta = audio.activeAdHocText
    ? "Sebutan Perkataan"
    : audio.currentTrack
      ? `${audio.currentTrack.sectionLabel} · ${audio.currentIndex + 1}/${audio.tracks.length}`
      : "";

  const progressPct =
    audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;

  return (
    <div
      role="region"
      aria-label="Kawalan Audio Pelajaran"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E6E1] shadow-[0_-4px_20px_rgba(24,34,31,0.06)]"
    >
      {/* Thin interactive seek scrubber across top edge */}
      <div className="relative h-1.5 bg-[#E4E6E1] cursor-pointer group">
        <div
          className="absolute inset-y-0 left-0 bg-[#0B6E4F] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
        <input
          type="range"
          min={0}
          max={audio.duration || 1}
          step={0.1}
          value={audio.currentTime}
          onChange={(e) => audio.seek(Number(e.target.value))}
          aria-label="Laras masa audio"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        {/* Left: Playback transport controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={audio.prevTrack}
            disabled={audio.tracks.length === 0}
            aria-label="Ayat sebelumnya"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4B5853] hover:text-[#18221F] hover:bg-[#F0F2EE] transition-colors disabled:opacity-40 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={audio.togglePlayPause}
            disabled={audio.tracks.length === 0}
            aria-label={audio.isPlaying ? "Jeda audio" : "Mainkan audio"}
            className="w-10 h-10 rounded-lg bg-[#0B6E4F] text-white hover:bg-[#08543C] transition-colors flex items-center justify-center shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {audio.isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : audio.isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 translate-x-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={audio.nextTrack}
            disabled={audio.tracks.length === 0}
            aria-label="Ayat seterusnya"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4B5853] hover:text-[#18221F] hover:bg-[#F0F2EE] transition-colors disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Center: Active Arabic sentence + Bahasa Melayu subtitle */}
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#5A6862] truncate">
              <Volume2 className="w-3.5 h-3.5 text-[#0B6E4F] shrink-0" />
              <span className="truncate">{trackMeta}</span>
              {audio.error && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#BE123C] truncate">
                    {audio.error}
                  </span>
                </>
              )}
            </div>
            <span className="hidden sm:inline font-mono text-xs text-[#5A6862] tabular-nums shrink-0">
              {formatTime(audio.currentTime)} / {formatTime(audio.duration)}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-4 mt-0.5 min-w-0">
            {showBm && (
              <p className="hidden md:block text-xs text-[#4B5853] truncate max-w-[42%]">
                {displayBm}
              </p>
            )}
            <p
              dir="rtl"
              className="font-arabic text-base sm:text-lg text-[#18221F] truncate flex-1 text-right"
            >
              {activeArabicObj ? (
                <KaraokeArabicText
                  arabic={activeArabicObj}
                  showHarakat={showHarakat}
                  isActive={audio.isPlaying || audio.currentTime > 0}
                  currentTime={audio.currentTime}
                  duration={audio.duration}
                  speechEnvelope={audio.speechEnvelope}
                  compact
                />
              ) : (
                "Pilih ayat untuk mendengar bacaan"
              )}
            </p>
          </div>
        </div>

        {/* Right: Speed, Repeat, Auto-advance */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const nextIdx =
                (SPEED_OPTIONS.indexOf(audio.playbackRate) + 1) %
                SPEED_OPTIONS.length;
              audio.setPlaybackRate(SPEED_OPTIONS[nextIdx]);
            }}
            aria-label="Kelajuan bacaan"
            className="h-9 px-2.5 rounded-lg border border-[#E4E6E1] text-xs font-mono font-medium tabular-nums text-[#18221F] hover:bg-[#F0F2EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {audio.playbackRate.toFixed(2).replace(/\.00$/, "")}×
          </button>

          <button
            type="button"
            onClick={() => audio.setRepeatOne(!audio.repeatOne)}
            aria-label="Ulang ayat ini"
            aria-pressed={audio.repeatOne}
            title="Ulang ayat ini"
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              audio.repeatOne
                ? "bg-[#0B6E4F]/12 text-[#0B6E4F]"
                : "text-[#5A6862] hover:bg-[#F0F2EE]"
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => audio.setAutoAdvance(!audio.autoAdvance)}
            aria-label="Main automatik ayat seterusnya"
            aria-pressed={audio.autoAdvance}
            title="Main automatik ayat seterusnya"
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              audio.autoAdvance
                ? "bg-[#0B6E4F]/12 text-[#0B6E4F]"
                : "text-[#5A6862] hover:bg-[#F0F2EE]"
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
