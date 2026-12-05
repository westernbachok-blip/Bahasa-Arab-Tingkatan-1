import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ChevronDown,
  MessageSquare,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { ALL_LESSONS } from "../data/lessons";
import {
  USTAZAH_PARTS,
  getUstazahStarterPrompts,
  type UstazahPart,
} from "../data/ustazahScope";
import type { Lesson } from "../types/lesson";
import {
  useUstazahAgent,
  type UstazahNavigationTarget,
} from "../hooks/useUstazahAgent";
import { UstazahAvatarPortrait } from "./UstazahAvatarPortrait";
import type { AppView } from "./TopBar";

interface FloatingUstazahAgentProps {
  activeView: AppView;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  lesson: Lesson;
  part: UstazahPart;
  focusedExcerpt: string | null;
  onChangeLesson: (lessonId: number) => void;
  onChangePart: (part: UstazahPart) => void;
  onClearExcerpt: () => void;
  onNavigate: (target: UstazahNavigationTarget) => void;
}

export function FloatingUstazahAgent({
  activeView,
  isOpen,
  onToggleOpen,
  onClose,
  lesson,
  part,
  focusedExcerpt,
  onChangeLesson,
  onChangePart,
  onClearExcerpt,
  onNavigate,
}: FloatingUstazahAgentProps) {
  const agent = useUstazahAgent({
    lesson,
    part,
    focusedExcerpt,
    onNavigate,
  });
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Only auto-scroll after the conversation has progressed beyond the initial welcome message
  useEffect(() => {
    if (isOpen && (agent.turns.length > 1 || agent.isAskingText || agent.isTranscribingQuestion)) {
      scrollEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [
    isOpen,
    agent.turns.length,
    agent.isAskingText,
    agent.isTranscribingQuestion,
  ]);

  const isLiveActive =
    agent.status === "connected" || agent.status === "connecting";

  // Keep cleanly above AudioPlaybackBar on the Lesson view
  const bottomOffsetClass =
    activeView === "lesson" ? "bottom-24 sm:bottom-24" : "bottom-5";

  const starterPrompts = getUstazahStarterPrompts(lesson, part);

  const handleAvatarIconClick = () => {
    if (isLiveActive) {
      agent.setIsMuted(!agent.isMuted);
    } else {
      void agent.connect();
    }
  };

  return (
    <div
      className={`fixed right-4 sm:right-6 ${bottomOffsetClass} z-50 flex flex-col items-end gap-2.5 pointer-events-none`}
    >
      {/* Optional Expandable Chat Panel (can be hidden anytime while talking) */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Panel Sembang Ustazah Digital"
            className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[404px] max-h-[min(72vh,580px)] bg-white rounded-2xl border border-[#D7DDD5] shadow-[0_18px_48px_rgba(24,34,31,0.16)] flex flex-col overflow-hidden"
          >
            {/* Header with Hide Panel & Expand Controls */}
            <div className="px-4 py-3 border-b border-[#E4E6E1] bg-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-full border-2 shrink-0 transition-shadow duration-200 ${
                    agent.isTutorSpeaking
                      ? "border-[#0B6E4F] shadow-[0_0_0_4px_rgba(11,110,79,0.16)]"
                      : agent.isRecordingQuestion ||
                          (agent.status === "connected" && agent.micLevel > 0.08)
                        ? "border-[#1D4ED8] shadow-[0_0_0_4px_rgba(29,78,216,0.14)]"
                        : "border-[#C7D3C5]"
                  }`}
                >
                  <UstazahAvatarPortrait
                    isSpeaking={agent.isTutorSpeaking}
                    voiceLevel={agent.tutorLevel}
                    roundedClassName="rounded-full"
                    alt="Ustazah Fatimah"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#18221F] truncate">
                      Ustazah Fatimah
                    </h2>
                    {agent.isTutorSpeaking && (
                      <div
                        className="flex items-end gap-0.5 h-3.5"
                        aria-hidden="true"
                      >
                        {[0.55, 0.9, 1, 0.75].map((m, idx) => (
                          <span
                            key={idx}
                            className="w-0.5 rounded-full bg-[#0B6E4F] transition-[height] duration-75"
                            style={{
                              height: `${Math.max(
                                4,
                                Math.round(
                                  (0.3 + agent.tutorLevel * 0.7) * m * 14
                                )
                              )}px`,
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-[#5A6862] truncate">
                    {agent.avatarStateLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  title="Sembunyikan panel ini (kekalkan ikon kecil)"
                  className="px-2.5 h-8 rounded-lg border border-[#E4E6E1] text-xs font-medium text-[#4B5853] hover:text-[#18221F] hover:bg-[#F2F4F0] inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Sembunyi</span>
                </button>
              </div>
            </div>

            {/* Selected Lesson & Part (Bahagian) Scope Bar */}
            <div className="px-3.5 py-2.5 bg-[#FAFAF8] border-b border-[#E4E6E1] space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <label
                    htmlFor="floating-ustazah-lesson"
                    className="block text-[11px] font-medium text-[#5A6862] mb-1"
                  >
                    Pelajaran Dipilih
                  </label>
                  <select
                    id="floating-ustazah-lesson"
                    value={lesson.id}
                    onChange={(e) => onChangeLesson(Number(e.target.value))}
                    className="w-full h-8 px-2 rounded-lg border border-[#D7DDD5] bg-white text-xs font-semibold text-[#18221F] focus:outline-none focus:border-[#0B6E4F] cursor-pointer truncate"
                  >
                    {ALL_LESSONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        Bab {l.id}: {l.titleBm}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="floating-ustazah-part"
                    className="block text-[11px] font-medium text-[#5A6862] mb-1"
                  >
                    Bahagian
                  </label>
                  <select
                    id="floating-ustazah-part"
                    value={part}
                    onChange={(e) =>
                      onChangePart(e.target.value as UstazahPart)
                    }
                    className="w-full h-8 px-2 rounded-lg border border-[#D7DDD5] bg-white text-xs font-semibold text-[#0B6E4F] focus:outline-none focus:border-[#0B6E4F] cursor-pointer truncate"
                  >
                    {USTAZAH_PARTS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortLabelBm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {focusedExcerpt && (
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#0B6E4F]/25 text-xs">
                  <span className="text-[#18221F] truncate">
                    Fokus: {focusedExcerpt}
                  </span>
                  <button
                    type="button"
                    onClick={onClearExcerpt}
                    aria-label="Buang fokus ayat"
                    className="text-[#5A6862] hover:text-[#18221F] shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Transcript Feed */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 min-h-[200px] max-h-[290px] bg-white">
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
                      className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                        isTutor
                          ? "bg-[#F4F7F4] border border-[#E4E6E1] text-[#18221F]"
                          : "bg-[#0B6E4F] text-white"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{turn.text}</p>
                      {isTutor && (
                        <div className="mt-2 pt-1.5 border-t border-[#E4E6E1]/80 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#5A6862]">
                            Ustazah Fatimah
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void agent.speakTurnText(turn.id, turn.text)
                            }
                            className="text-[11px] font-semibold text-[#0B6E4F] hover:text-[#08543C] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {isPlayingThis ? (
                              <>
                                <Square className="w-3 h-3 fill-current" />
                                <span>Henti</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>Dengar</span>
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
                <div className="text-xs text-[#5A6862] px-1">
                  {agent.isTranscribingQuestion
                    ? "Mentranskrip soalan suara anda..."
                    : "Ustazah Fatimah sedang menaip jawapan..."}
                </div>
              )}

              {agent.turns.length <= 1 && !agent.isAskingText && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-medium text-[#5A6862]">
                    Cadangan soalan untuk bahagian ini:
                  </p>
                  {starterPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void agent.sendTextPrompt(prompt)}
                      className="w-full text-left px-3 py-2 rounded-lg border border-[#E4E6E1] bg-[#FAFAF8] hover:border-[#0B6E4F]/50 hover:bg-[#0B6E4F]/5 text-xs text-[#18221F] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {agent.error && (
                <div className="rounded-lg border border-[#BE123C]/25 bg-[#BE123C]/5 px-3 py-2 text-xs text-[#BE123C] flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{agent.error}</span>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Bottom Controls: Live Call Bar + Voice Transcribe + Text Input */}
            <div className="px-3.5 py-2.5 border-t border-[#E4E6E1] bg-[#FAFAF8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {!isLiveActive ? (
                    <button
                      type="button"
                      onClick={() => void agent.connect()}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Bual Suara</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={agent.disconnect}
                        className="px-2.5 py-1.5 rounded-lg bg-[#BE123C] hover:bg-[#9F1239] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <PhoneOff className="w-3.5 h-3.5" />
                        <span>Tamat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => agent.setIsMuted(!agent.isMuted)}
                        aria-label={
                          agent.isMuted
                            ? "Aktifkan mikrofon"
                            : "Senyapkan mikrofon"
                        }
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                          agent.isMuted
                            ? "border-[#BE123C]/40 bg-[#BE123C]/10 text-[#BE123C]"
                            : "border-[#D7DDD5] bg-white text-[#18221F]"
                        }`}
                      >
                        {agent.isMuted ? (
                          <MicOff className="w-3.5 h-3.5" />
                        ) : (
                          <Mic className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </>
                  )}
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4B5853] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agent.autoSpeakReplies}
                    onChange={(e) =>
                      agent.setAutoSpeakReplies(e.target.checked)
                    }
                    className="accent-[#0B6E4F] rounded cursor-pointer"
                  />
                  <span>Baca jawapan</span>
                </label>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void agent.sendTextPrompt(agent.textDraft);
                }}
                className="flex items-center gap-1.5"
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
                  title={
                    agent.isRecordingQuestion
                      ? "Hentikan rakaman soalan"
                      : "Rakam soalan dengan mikrofon"
                  }
                  aria-label={
                    agent.isRecordingQuestion
                      ? "Hentikan rakaman soalan"
                      : "Rakam soalan dengan mikrofon"
                  }
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors disabled:opacity-40 cursor-pointer ${
                    agent.isRecordingQuestion
                      ? "bg-[#BE123C] border-[#BE123C] text-white"
                      : "bg-white border-[#D7DDD5] text-[#0B6E4F] hover:bg-[#0B6E4F]/5"
                  }`}
                >
                  {agent.isRecordingQuestion ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                <input
                  type="text"
                  value={agent.textDraft}
                  onChange={(e) => agent.setTextDraft(e.target.value)}
                  disabled={agent.isAskingText || agent.isTranscribingQuestion}
                  placeholder={`Tanya tentang Bab ${lesson.id}...`}
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg border border-[#D7DDD5] bg-white text-xs text-[#18221F] placeholder:text-[#7A8781] focus:outline-none focus:border-[#0B6E4F]"
                />

                <button
                  type="submit"
                  disabled={
                    !agent.textDraft.trim() ||
                    agent.isAskingText ||
                    agent.isTranscribingQuestion
                  }
                  aria-label="Hantar soalan"
                  className="w-9 h-9 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white flex items-center justify-center shrink-0 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Compact Error Notice when panel is hidden */}
      {!isOpen && agent.error && (
        <div className="pointer-events-auto max-w-[300px] rounded-xl border border-[#BE123C]/30 bg-white shadow-md px-3 py-2 text-xs text-[#BE123C] flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="flex-1">{agent.error}</span>
          <button
            type="button"
            onClick={() => agent.setError(null)}
            aria-label="Tutup ralat"
            className="text-[#5A6862] hover:text-[#18221F] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Always-Small Floating Ustazah Digital Icon Dock (Click Avatar -> Start Talking Immediately!) */}
      <div
        className={`pointer-events-auto flex items-center gap-1.5 rounded-full bg-white p-1 pr-2 border-2 transition-all duration-200 ${
          agent.isTutorSpeaking || isLiveActive
            ? "border-[#0B6E4F] shadow-[0_8px_28px_rgba(11,110,79,0.28)]"
            : "border-[#C7D3C5] hover:border-[#0B6E4F] shadow-[0_10px_28px_rgba(24,34,31,0.16)]"
        }`}
      >
        {/* Primary Click Target: Head-and-Shoulders Ustazah Avatar (Click to Start Talking Directly!) */}
        <button
          type="button"
          onClick={handleAvatarIconClick}
          aria-label={
            isLiveActive
              ? agent.isMuted
                ? "Aktifkan mikrofon Ustazah"
                : "Senyapkan mikrofon Ustazah"
              : "Klik untuk terus bercakap dengan Ustazah Fatimah"
          }
          title={
            isLiveActive
              ? agent.isMuted
                ? "Klik untuk aktifkan mikrofon"
                : "Sedang berbual — klik untuk senyapkan mikrofon"
              : "Klik untuk mula bercakap dengan Ustazah Fatimah"
          }
          className="relative flex items-center gap-2 rounded-full pr-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] focus-visible:ring-offset-1"
        >
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-full shrink-0 overflow-hidden">
            <UstazahAvatarPortrait
              isSpeaking={agent.isTutorSpeaking}
              voiceLevel={agent.tutorLevel}
              roundedClassName="rounded-full"
              alt="Ustazah Fatimah"
            />
          </div>

          <div className="hidden sm:flex flex-col items-start text-left pr-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#18221F] whitespace-nowrap">
                Ustazah
              </span>
              {isLiveActive && (
                <div className="flex items-end gap-0.5 h-3" aria-hidden="true">
                  {[0.5, 0.9, 1, 0.65].map((mult, idx) => {
                    const level = agent.isTutorSpeaking
                      ? Math.max(0.28, agent.tutorLevel) * mult
                      : Math.max(0.18, agent.micLevel) * mult;
                    return (
                      <span
                        key={idx}
                        className={`w-0.5 rounded-full transition-[height] duration-75 ${
                          agent.isTutorSpeaking
                            ? "bg-[#0B6E4F]"
                            : agent.isMuted
                              ? "bg-[#BE123C]/50"
                              : "bg-[#1D4ED8]"
                        }`}
                        style={{
                          height: `${Math.max(3, Math.round(level * 12))}px`,
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </div>
            <span className="text-[11px] font-medium text-[#0B6E4F] whitespace-nowrap">
              {agent.status === "connecting"
                ? "Menyambung..."
                : agent.isTutorSpeaking
                  ? "Bercakap..."
                  : isLiveActive
                    ? agent.isMuted
                      ? "Mikrofon senyap"
                      : "Mendengar..."
                    : "Klik untuk bercakap"}
            </span>
          </div>
        </button>

        {/* Inline Mini Voice Controls when Live Conversation is Active */}
        {isLiveActive && (
          <>
            <button
              type="button"
              onClick={() => agent.setIsMuted(!agent.isMuted)}
              title={
                agent.isMuted ? "Aktifkan mikrofon" : "Senyapkan mikrofon"
              }
              aria-label={
                agent.isMuted ? "Aktifkan mikrofon" : "Senyapkan mikrofon"
              }
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                agent.isMuted
                  ? "bg-[#BE123C]/12 text-[#BE123C]"
                  : "bg-[#F2F4F0] text-[#18221F] hover:bg-[#E4E8E2]"
              }`}
            >
              {agent.isMuted ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={agent.disconnect}
              title="Tamatkan perbualan suara"
              aria-label="Tamatkan perbualan suara"
              className="w-9 h-9 rounded-full bg-[#BE123C] hover:bg-[#9F1239] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Optional Toggle to Show / Hide the Chat Panel */}
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          title={
            isOpen
              ? "Sembunyikan panel sembang"
              : "Buka panel sembang & pilihan bab"
          }
          aria-label={
            isOpen
              ? "Sembunyikan panel sembang"
              : "Buka panel sembang & pilihan bab"
          }
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isOpen
              ? "bg-[#0B6E4F] text-white"
              : "bg-[#F2F4F0] text-[#4B5853] hover:text-[#18221F] hover:bg-[#E4E8E2]"
          }`}
        >
          {isOpen ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <MessageSquare className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
}
