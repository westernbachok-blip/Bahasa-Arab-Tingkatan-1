import { useEffect, useRef } from "react";
import {
  AlertCircle,
  BookOpen,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Square,
  Volume2,
} from "lucide-react";
import { ALL_LESSONS, getArabic } from "../data/lessons";
import {
  USTAZAH_PARTS,
  getUstazahPartMeta,
  getUstazahStarterPrompts,
  type UstazahPart,
} from "../data/ustazahScope";
import type { Lesson } from "../types/lesson";
import {
  useUstazahAgent,
  type UstazahNavigationTarget,
} from "../hooks/useUstazahAgent";
import { UstazahAvatarPortrait } from "./UstazahAvatarPortrait";

interface LiveVoiceTutorProps {
  lesson: Lesson;
  part: UstazahPart;
  showHarakat: boolean;
  onSelectLesson: (lessonId: number) => void;
  onSelectPart: (part: UstazahPart) => void;
  onNavigate: (target: UstazahNavigationTarget) => void;
}

export function LiveVoiceTutor({
  lesson,
  part,
  showHarakat,
  onSelectLesson,
  onSelectPart,
  onNavigate,
}: LiveVoiceTutorProps) {
  const agent = useUstazahAgent({ lesson, part, onNavigate });
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [agent.turns, agent.isAskingText, agent.isTranscribingQuestion]);

  const partMeta = getUstazahPartMeta(part);
  const starterPrompts = getUstazahStarterPrompts(lesson, part);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6">
      {/* Header & Dual Lesson + Bahagian Lock Selectors */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E6E1]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5A6862]">
            <span>Pelajaran {lesson.id}</span>
            <span aria-hidden="true">·</span>
            <span>{partMeta.labelBm}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#18221F]">
            Ustazah Digital · Ustazah Fatimah
          </h1>
          <p className="text-sm text-[#4B5853]">
            Bimbingan khusus tentang{" "}
            <span
              dir="rtl"
              className="font-arabic text-base font-bold text-[#0B6E4F]"
            >
              {getArabic(lesson.titleAr, showHarakat)}
            </span>{" "}
            ({lesson.titleBm}) — {partMeta.descriptionBm}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="ustazah-lesson-select"
              className="text-[11px] font-medium text-[#5A6862]"
            >
              Pilih Pelajaran
            </label>
            <select
              id="ustazah-lesson-select"
              value={lesson.id}
              onChange={(e) => onSelectLesson(Number(e.target.value))}
              className="h-10 px-3 rounded-lg border border-[#0B6E4F]/35 bg-white text-xs font-semibold text-[#18221F] cursor-pointer"
            >
              {ALL_LESSONS.map((l) => (
                <option key={l.id} value={l.id}>
                  Bab {l.id}: {l.titleBm}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="ustazah-part-select"
              className="text-[11px] font-medium text-[#5A6862]"
            >
              Pilih Bahagian
            </label>
            <select
              id="ustazah-part-select"
              value={part}
              onChange={(e) => onSelectPart(e.target.value as UstazahPart)}
              className="h-10 px-3 rounded-lg border border-[#0B6E4F]/35 bg-white text-xs font-semibold text-[#0B6E4F] cursor-pointer"
            >
              {USTAZAH_PARTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.labelBm}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Split Stage: Head-and-Shoulders Malay Ustazah Avatar + Interactive Lesson Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Head-and-Shoulders Animated Malay Ustazah Avatar (Static Background) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E4E6E1] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="relative mx-auto w-full max-w-[290px]">
              <div
                className={`relative aspect-square rounded-full overflow-hidden border-2 transition-all duration-300 bg-[#D9E0CD] ${
                  agent.isTutorSpeaking
                    ? "border-[#0B6E4F] shadow-[0_0_0_6px_rgba(11,110,79,0.14)]"
                    : agent.isRecordingQuestion ||
                        (agent.status === "connected" && agent.micLevel > 0.08)
                      ? "border-[#1D4ED8] shadow-[0_0_0_6px_rgba(29,78,216,0.14)]"
                      : agent.isTranscribingQuestion || agent.isAskingText
                        ? "border-[#C68B2C] shadow-[0_0_0_6px_rgba(198,139,44,0.14)]"
                        : "border-[#D7DDD5]"
                }`}
              >
                <UstazahAvatarPortrait
                  isSpeaking={agent.isTutorSpeaking}
                  voiceLevel={agent.tutorLevel}
                  roundedClassName="rounded-full"
                  alt="Avatar Ustazah Fatimah (Ustazah Digital)"
                />
              </div>

              {/* Real-Time Voice Activity Bar beneath Portrait */}
              <div className="mt-4 flex flex-col items-center gap-2 text-center">
                <div className="flex items-end justify-center gap-1 h-5" aria-hidden="true">
                  {[0.45, 0.8, 1, 0.75, 0.5].map((mult, idx) => {
                    const activeEnergy = agent.isTutorSpeaking
                      ? Math.max(0.25, agent.tutorLevel) * mult
                      : agent.status === "connected"
                        ? Math.max(0.15, agent.micLevel) * mult
                        : 0.14;
                    const barColor = agent.isTutorSpeaking
                      ? "bg-[#0B6E4F]"
                      : agent.status === "connected" && agent.micLevel > 0.08
                        ? "bg-[#1D4ED8]"
                        : "bg-[#C7D1CA]";
                    return (
                      <span
                        key={idx}
                        className={`w-1 rounded-full transition-[height,background-color] duration-75 ${barColor}`}
                        style={{
                          height: `${Math.max(4, Math.round(activeEnergy * 20))}px`,
                        }}
                      />
                    );
                  })}
                </div>
                <p className="text-xs font-semibold text-[#18221F]">
                  {agent.avatarStateLabel}
                </p>
              </div>
            </div>

            {/* Locked Scope Summary */}
            <div className="rounded-xl bg-[#F7F7F4] border border-[#E4E6E1] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6E4F]">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Skop Terkunci: Bab {lesson.id} · {partMeta.shortLabelBm}
                </span>
              </div>
              <p className="text-xs text-[#4B5853] leading-relaxed">
                Ustazah Fatimah hanya menjawab perkara berkaitan{" "}
                <strong className="text-[#18221F]">{lesson.titleBm}</strong>{" "}
                ({partMeta.labelBm}) serta asas nahu Arab yang berkait rapat.
              </p>
            </div>
          </div>

          {/* Primary Live Voice Call Controls */}
          <div className="space-y-3 pt-2 border-t border-[#F0F2EE]">
            <div className="flex items-center gap-2">
              {agent.status !== "connected" && agent.status !== "connecting" ? (
                <button
                  type="button"
                  onClick={() => void agent.connect()}
                  className="flex-1 px-4 py-3 rounded-xl bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Mulakan Bual Suara Langsung</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={agent.disconnect}
                    className="flex-1 px-4 py-3 rounded-xl bg-[#BE123C] hover:bg-[#9F1239] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>Tamatkan Sesi Suara</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => agent.setIsMuted(!agent.isMuted)}
                    aria-label={
                      agent.isMuted ? "Aktifkan mikrofon" : "Senyapkan mikrofon"
                    }
                    className={`px-3.5 py-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      agent.isMuted
                        ? "border-[#BE123C]/40 bg-[#BE123C]/10 text-[#BE123C]"
                        : "border-[#D7DDD5] bg-white text-[#18221F] hover:bg-[#F7F7F4]"
                    }`}
                  >
                    {agent.isMuted ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                    <span>{agent.isMuted ? "Senyap" : "Mikrofon"}</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-[#5A6862]">
              <span>Mainkan suara jawapan secara automatik</span>
              <input
                type="checkbox"
                checked={agent.autoSpeakReplies}
                onChange={(e) => agent.setAutoSpeakReplies(e.target.checked)}
                aria-label="Mainkan suara jawapan secara automatik"
                className="accent-[#0B6E4F] w-4 h-4 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right: Lesson & Bahagian Q&A Transcript + Mic Question Transcriber */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4E6E1] flex flex-col min-h-[520px] max-h-[680px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E6E1] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#18221F]">
                Ruang Soal Jawab Pelajaran {lesson.id}
              </h2>
              <p className="text-xs text-[#5A6862]">
                {partMeta.labelBm} · {partMeta.labelAr}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#5A6862]">
              {lesson.pageRef}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
            {agent.turns.map((turn) => {
              const isTutor = turn.role === "tutor";
              const isPlayingThis = agent.speakingTurnId === turn.id;
              return (
                <div
                  key={turn.id}
                  className={`flex flex-col ${
                    isTutor ? "items-start" : "items-end"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isTutor
                        ? "bg-[#F4F7F4] border border-[#E4E6E1] text-[#18221F]"
                        : "bg-[#0B6E4F] text-white"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{turn.text}</p>
                    {isTutor && (
                      <div className="mt-2.5 pt-2 border-t border-[#E4E6E1] flex items-center justify-between gap-3">
                        <span className="text-xs text-[#5A6862]">
                          Ustazah Fatimah
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void agent.speakTurnText(turn.id, turn.text)
                          }
                          className="text-xs font-semibold text-[#0B6E4F] hover:text-[#08543C] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {isPlayingThis ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-current" />
                              <span>Hentikan Suara</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Dengar Suara Ustazah</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {(agent.isAskingText || agent.isTranscribingQuestion) && (
              <div className="flex items-center gap-2 text-xs text-[#5A6862] px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B6E4F]" />
                <span>
                  {agent.isTranscribingQuestion
                    ? "Mentranskrip soalan suara anda..."
                    : "Ustazah Fatimah sedang menyediakan penerangan..."}
                </span>
              </div>
            )}

            {agent.turns.length <= 1 && !agent.isAskingText && (
              <div className="pt-2 space-y-2">
                <p className="text-xs font-medium text-[#5A6862]">
                  Cuba tanya Ustazah tentang bahagian ini:
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {starterPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void agent.sendTextPrompt(prompt)}
                      className="text-left px-3.5 py-2.5 rounded-xl border border-[#E4E6E1] bg-[#FAFAF8] hover:border-[#0B6E4F]/50 hover:bg-[#0B6E4F]/5 text-xs sm:text-sm text-[#18221F] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {agent.error && (
              <div className="rounded-xl border border-[#BE123C]/25 bg-[#BE123C]/5 px-3.5 py-2.5 text-xs text-[#BE123C] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{agent.error}</span>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input Bar: Push-to-Talk Transcribe + Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void agent.sendTextPrompt(agent.textDraft);
            }}
            className="p-4 border-t border-[#E4E6E1] bg-[#FAFAF8] flex items-center gap-2"
          >
            <button
              type="button"
              disabled={
                agent.isTranscribingQuestion ||
                agent.isAskingText ||
                agent.status === "connected"
              }
              onClick={() => {
                if (agent.isRecordingQuestion) {
                  agent.stopVoiceQuestionRecording();
                } else {
                  void agent.startVoiceQuestionRecording();
                }
              }}
              className={`h-11 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-40 cursor-pointer ${
                agent.isRecordingQuestion
                  ? "bg-[#BE123C] border-[#BE123C] text-white"
                  : "bg-white border-[#D7DDD5] text-[#0B6E4F] hover:bg-[#0B6E4F]/5"
              }`}
            >
              {agent.isRecordingQuestion ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Henti</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span className="hidden sm:inline">Tanya Suara</span>
                </>
              )}
            </button>

            <input
              type="text"
              value={agent.textDraft}
              onChange={(e) => agent.setTextDraft(e.target.value)}
              disabled={agent.isAskingText || agent.isTranscribingQuestion}
              placeholder={`Taip soalan tentang Bab ${lesson.id} (${partMeta.shortLabelBm})...`}
              className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-[#D7DDD5] bg-white text-sm text-[#18221F] placeholder:text-[#7A8781] focus:outline-none focus:border-[#0B6E4F]"
            />

            <button
              type="submit"
              disabled={
                !agent.textDraft.trim() ||
                agent.isAskingText ||
                agent.isTranscribingQuestion
              }
              aria-label="Hantar soalan"
              className="h-11 px-4 rounded-xl bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Hantar</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
