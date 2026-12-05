import { useCallback, useEffect, useRef, useState } from "react";
import { AUDIO_MANIFEST } from "../data/audioManifest";
import type { ArabicText } from "../types/lesson";

export interface AudioTrack {
  id: string;
  arabic: ArabicText;
  bm: string;
  sectionLabel: string;
}

export interface SpeechEnvelope {
  speechStart: number;
  speechEnd: number;
  silenceGaps: Array<{ start: number; end: number }>;
}

export interface LessonAudioController {
  tracks: AudioTrack[];
  currentIndex: number;
  currentTrack: AudioTrack | null;
  activeAdHocText: { arabic: ArabicText; bm: string } | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  speechEnvelope: SpeechEnvelope | null;
  playbackRate: number;
  repeatOne: boolean;
  autoAdvance: boolean;
  error: string | null;
  playTrack: (index: number) => void;
  playSingleWord: (arabic: ArabicText, bm: string) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (timeSeconds: number) => void;
  setPlaybackRate: (rate: number) => void;
  setRepeatOne: (v: boolean) => void;
  setAutoAdvance: (v: boolean) => void;
  stop: () => void;
}

// Runtime cache pre-populated synchronously with all 306 pre-computed MP3 files
const audioManifestCache: Record<string, string> = {};
for (const [k, v] of Object.entries(AUDIO_MANIFEST)) {
  audioManifestCache[k] = toRelativeAudioUrl(v);
}

const speechEnvelopeCache = new Map<string, SpeechEnvelope>();
let sharedDecodeCtx: AudioContext | null = null;

function toRelativeAudioUrl(url: string): string {
  const clean = url.replace(/^\/+/, "");
  return `./${clean}`;
}

function getDecodeContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedDecodeCtx || sharedDecodeCtx.state === "closed") {
    sharedDecodeCtx = new Ctor();
  }
  return sharedDecodeCtx;
}

async function analyzeMp3Envelope(mp3Url: string): Promise<SpeechEnvelope | null> {
  const cached = speechEnvelopeCache.get(mp3Url);
  if (cached) return cached;

  const ctx = getDecodeContext();
  if (!ctx) return null;

  try {
    const res = await fetch(mp3Url);
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));
    const channel = audioBuf.getChannelData(0);
    const sampleRate = audioBuf.sampleRate;
    const totalDur = audioBuf.duration;

    // Compute 20ms RMS frames
    const frameSize = Math.max(1, Math.floor(sampleRate * 0.02));
    const numFrames = Math.floor(channel.length / frameSize);
    if (numFrames < 3) return null;

    const rms = new Float32Array(numFrames);
    let peak = 0;
    for (let f = 0; f < numFrames; f++) {
      let sum = 0;
      const offset = f * frameSize;
      for (let j = 0; j < frameSize; j++) {
        const s = channel[offset + j];
        sum += s * s;
      }
      const val = Math.sqrt(sum / frameSize);
      rms[f] = val;
      if (val > peak) peak = val;
    }

    if (peak < 1e-4) return null;

    const speechThreshold = peak * 0.06;
    const gapThreshold = peak * 0.045;

    let firstSpeechFrame = 0;
    while (firstSpeechFrame < numFrames && rms[firstSpeechFrame] < speechThreshold) {
      firstSpeechFrame++;
    }
    let lastSpeechFrame = numFrames - 1;
    while (lastSpeechFrame > firstSpeechFrame && rms[lastSpeechFrame] < speechThreshold) {
      lastSpeechFrame--;
    }

    const speechStart = Math.max(0, (firstSpeechFrame * frameSize) / sampleRate);
    const speechEnd = Math.min(
      totalDur,
      ((lastSpeechFrame + 1) * frameSize) / sampleRate
    );

    // Find internal silence gaps >= 140ms (7 frames of 20ms)
    const silenceGaps: Array<{ start: number; end: number }> = [];
    let gapStart = -1;
    for (let f = firstSpeechFrame; f <= lastSpeechFrame; f++) {
      if (rms[f] < gapThreshold) {
        if (gapStart === -1) gapStart = f;
      } else if (gapStart !== -1) {
        const gapFrames = f - gapStart;
        if (gapFrames >= 7) {
          silenceGaps.push({
            start: (gapStart * frameSize) / sampleRate,
            end: (f * frameSize) / sampleRate,
          });
        }
        gapStart = -1;
      }
    }

    const envelope: SpeechEnvelope = { speechStart, speechEnd, silenceGaps };
    speechEnvelopeCache.set(mp3Url, envelope);
    return envelope;
  } catch {
    return null;
  }
}

export function getMp3UrlSync(arabicText: string): string | null {
  const key = arabicText.trim();
  return audioManifestCache[key] ?? null;
}

export function invalidateMp3Cache(arabicText: string): void {
  const key = arabicText.trim();
  delete audioManifestCache[key];
}

export async function resolveMp3Url(
  arabicText: string,
  forceRemote = false
): Promise<string> {
  const key = arabicText.trim();
  if (!forceRemote) {
    const syncUrl = getMp3UrlSync(key);
    if (syncUrl) return syncUrl;
  }

  const res = await fetch("./api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: key }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error || `Gagal memuatkan fail MP3 (${res.status})`);
  }

  const data = (await res.json()) as { url?: string };
  if (!data.url) {
    throw new Error("URL audio MP3 tidak diterima daripada pelayan.");
  }

  const relUrl = toRelativeAudioUrl(data.url);
  audioManifestCache[key] = relUrl;
  return relUrl;
}

export function useLessonAudio(tracks: AudioTrack[]): LessonAudioController {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeAdHocText, setActiveAdHocText] = useState<{
    arabic: ArabicText;
    bm: string;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speechEnvelope, setSpeechEnvelope] = useState<SpeechEnvelope | null>(null);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [repeatOne, setRepeatOne] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef(0);
  const repeatOneRef = useRef(repeatOne);
  const autoAdvanceRef = useRef(autoAdvance);
  const playbackRateRef = useRef(playbackRate);
  const tracksRef = useRef(tracks);
  const currentIndexRef = useRef(currentIndex);

  repeatOneRef.current = repeatOne;
  autoAdvanceRef.current = autoAdvance;
  playbackRateRef.current = playbackRate;
  tracksRef.current = tracks;
  currentIndexRef.current = currentIndex;

  // Smooth ~30fps clock loop while playing for crisp karaoke word highlighting
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastReported = -1;

    const tick = () => {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration((prev) => (prev === audio.duration ? prev : audio.duration));
        }
        const t = audio.currentTime;
        if (Math.abs(t - lastReported) >= 0.025) {
          lastReported = t;
          setCurrentTime(t);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
  }, []);

  // Reset index when switching lessons
  useEffect(() => {
    stop();
    setCurrentIndex(0);
    setActiveAdHocText(null);
    setDuration(0);
    setSpeechEnvelope(null);
    setError(null);
  }, [tracks, stop]);

  const playMp3Element = useCallback(
    (
      mp3Url: string,
      reqId: number,
      onComplete?: () => void,
      onLoadFail?: () => void
    ) => {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;

      // Pause cleanly before switching src
      audio.pause();
      let failedHandled = false;

      const handleLoadFailure = (fallbackMsg: string) => {
        if (failedHandled || reqId !== requestIdRef.current) return;
        failedHandled = true;
        if (onLoadFail) {
          onLoadFail();
          return;
        }
        setIsPlaying(false);
        setIsLoading(false);
        setError(fallbackMsg);
      };

      const syncDuration = () => {
        if (reqId !== requestIdRef.current) return;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
      };

      // Attach listeners BEFORE assigning src so cached metadata events are never missed
      audio.onloadedmetadata = syncDuration;
      audio.ondurationchange = syncDuration;
      audio.onplaying = () => {
        if (reqId !== requestIdRef.current) return;
        syncDuration();
        setIsLoading(false);
        setIsPlaying(true);
      };
      audio.ontimeupdate = () => {
        if (reqId !== requestIdRef.current) return;
        setCurrentTime(audio.currentTime);
      };
      audio.onended = () => {
        if (reqId !== requestIdRef.current) return;
        setIsPlaying(false);
        setCurrentTime(0);
        onComplete?.();
      };
      audio.onerror = () => {
        handleLoadFailure("Gagal memainkan fail audio MP3.");
      };

      audio.preload = "auto";
      audio.src = mp3Url;
      audio.playbackRate = playbackRateRef.current;
      audio.load();

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (reqId !== requestIdRef.current) return;
            syncDuration();
            setIsLoading(false);
            setIsPlaying(true);

            // Analyze speech envelope lazily AFTER audio starts so it never blocks playback
            const cachedEnv = speechEnvelopeCache.get(mp3Url);
            if (cachedEnv) {
              setSpeechEnvelope(cachedEnv);
            } else {
              void analyzeMp3Envelope(mp3Url).then((env) => {
                if (reqId === requestIdRef.current && env) {
                  setSpeechEnvelope(env);
                }
              });
            }
          })
          .catch((err) => {
            if (reqId !== requestIdRef.current) return;
            const msg =
              err instanceof Error
                ? err.message
                : "Audio MP3 tidak dapat dimainkan.";
            handleLoadFailure(msg);
          });
      }
    },
    []
  );

  const fetchAndPlayText = useCallback(
    (arabicText: string, onComplete?: () => void) => {
      const reqId = ++requestIdRef.current;
      setError(null);
      setIsLoading(true);
      setCurrentTime(0);
      setDuration(0);
      setSpeechEnvelope(null);

      const generateAndPlayRemote = () => {
        invalidateMp3Cache(arabicText);
        setIsLoading(true);
        void resolveMp3Url(arabicText, true)
          .then((mp3Url) => {
            if (reqId !== requestIdRef.current) return;
            playMp3Element(mp3Url, reqId, onComplete);
          })
          .catch((err) => {
            if (reqId !== requestIdRef.current) return;
            const msg =
              err instanceof Error
                ? err.message
                : "Audio MP3 tidak dapat dimainkan.";
            setError(msg);
            setIsPlaying(false);
            setIsLoading(false);
          });
      };

      // Fast synchronous path: play directly inside click gesture for pre-computed MP3s,
      // with automatic /api/tts generation fallback if the file is missing on disk.
      const syncUrl = getMp3UrlSync(arabicText);
      if (syncUrl) {
        const cachedEnv = speechEnvelopeCache.get(syncUrl);
        if (cachedEnv) setSpeechEnvelope(cachedEnv);
        playMp3Element(syncUrl, reqId, onComplete, generateAndPlayRemote);
        return;
      }

      // Async path for any uncached phrase
      generateAndPlayRemote();
    },
    [playMp3Element]
  );

  const playTrack = useCallback(
    (index: number) => {
      const list = tracksRef.current;
      if (index < 0 || index >= list.length) return;
      setCurrentIndex(index);
      setActiveAdHocText(null);
      const track = list[index];

      fetchAndPlayText(track.arabic.withHarakat, () => {
        if (repeatOneRef.current) {
          playTrack(index);
        } else if (autoAdvanceRef.current && index + 1 < tracksRef.current.length) {
          playTrack(index + 1);
        }
      });
    },
    [fetchAndPlayText]
  );

  const playSingleWord = useCallback(
    (arabic: ArabicText, bm: string) => {
      setActiveAdHocText({ arabic, bm });
      fetchAndPlayText(arabic.withHarakat);
    },
    [fetchAndPlayText]
  );

  const togglePlayPause = useCallback(() => {
    if (isLoading) return;
    if (isPlaying) {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      return;
    }

    if (
      audioRef.current &&
      audioRef.current.src &&
      audioRef.current.currentTime > 0 &&
      !audioRef.current.ended
    ) {
      audioRef.current.playbackRate = playbackRateRef.current;
      setIsPlaying(true);
      audioRef.current.play().catch(() => {
        playTrack(currentIndexRef.current);
      });
      return;
    }

    playTrack(currentIndexRef.current);
  }, [isLoading, isPlaying, playTrack]);

  const nextTrack = useCallback(() => {
    const list = tracksRef.current;
    if (list.length === 0) return;
    const next = (currentIndexRef.current + 1) % list.length;
    playTrack(next);
  }, [playTrack]);

  const prevTrack = useCallback(() => {
    const list = tracksRef.current;
    if (list.length === 0) return;
    const prev = (currentIndexRef.current - 1 + list.length) % list.length;
    playTrack(prev);
  }, [playTrack]);

  const seek = useCallback((timeSeconds: number) => {
    if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
      const clamped = Math.max(0, Math.min(timeSeconds, audioRef.current.duration));
      audioRef.current.currentTime = clamped;
      setCurrentTime(clamped);
    }
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    setPlaybackRateState(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  return {
    tracks,
    currentIndex,
    currentTrack: tracks[currentIndex] ?? null,
    activeAdHocText,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    speechEnvelope,
    playbackRate,
    repeatOne,
    autoAdvance,
    error,
    playTrack,
    playSingleWord,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    setPlaybackRate,
    setRepeatOne,
    setAutoAdvance,
    stop,
  };
}
