import { useEffect, useState } from "react";
import { ALL_LESSONS } from "./data/lessons";
import type { LessonProgress, LessonStage } from "./types/lesson";
import type { UstazahPart } from "./data/ustazahScope";
import type { AppView } from "./components/TopBar";
import { HomeMenu } from "./components/HomeMenu";
import { JourneyMap } from "./components/JourneyMap";
import { LessonTemplate } from "./components/LessonTemplate";
import { RecitationStudio } from "./components/RecitationStudio";
import { ProgressView } from "./components/ProgressView";
import { FloatingUstazahAgent } from "./components/FloatingUstazahAgent";
import type { UstazahNavigationTarget } from "./hooks/useUstazahAgent";

const STORAGE_KEY = "at_taysir_t1_progress_v1";

function loadInitialProgress(): Record<number, LessonProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<number, LessonProgress>;
  } catch {
    // ignore storage read error
  }
  return {};
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>("home");
  const [currentLessonId, setCurrentLessonId] = useState<number>(1);
  const [activeStage, setActiveStage] = useState<LessonStage>("iqra");
  const [reciteSentenceIdx, setReciteSentenceIdx] = useState<number>(0);

  // Floating Ustazah Digital state (shared across all pages)
  const [isUstazahOpen, setIsUstazahOpen] = useState<boolean>(false);
  const [ustazahLessonId, setUstazahLessonId] = useState<number>(1);
  const [ustazahPart, setUstazahPart] = useState<UstazahPart>("iqra");
  const [ustazahExcerpt, setUstazahExcerpt] = useState<string | null>(null);

  // Persistent learning preferences across the lesson template
  const [showHarakat, setShowHarakat] = useState<boolean>(true);
  const [showBm, setShowBm] = useState<boolean>(true);
  const [showGrammarColors, setShowGrammarColors] = useState<boolean>(true);
  const [progressMap, setProgressMap] = useState<Record<number, LessonProgress>>(
    loadInitialProgress
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore storage write error
    }
  }, [progressMap]);

  const currentLesson =
    ALL_LESSONS.find((l) => l.id === currentLessonId) ?? ALL_LESSONS[0];
  const ustazahLesson =
    ALL_LESSONS.find((l) => l.id === ustazahLessonId) ?? currentLesson;

  const openLessonAtStage = (lessonId: number, stage: LessonStage) => {
    setCurrentLessonId(lessonId);
    setActiveStage(stage);
    setUstazahLessonId(lessonId);
    setUstazahPart(stage);
    setUstazahExcerpt(null);
    setActiveView("lesson");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectLesson = (lessonId: number) => {
    openLessonAtStage(lessonId, "iqra");
  };

  const handleChangeStage = (stage: LessonStage) => {
    setActiveStage(stage);
    setUstazahLessonId(currentLessonId);
    setUstazahPart(stage);
    setUstazahExcerpt(null);
  };

  const handleAskUstazah = (opts?: {
    lessonId?: number;
    part?: UstazahPart;
    excerpt?: string | null;
  }) => {
    if (opts?.lessonId !== undefined) {
      setUstazahLessonId(opts.lessonId);
    } else {
      setUstazahLessonId(currentLessonId);
    }
    if (opts?.part !== undefined) {
      setUstazahPart(opts.part);
    } else if (activeView === "lesson") {
      setUstazahPart(activeStage);
    } else {
      setUstazahPart("all");
    }
    setUstazahExcerpt(opts?.excerpt ?? null);
    setIsUstazahOpen(true);
  };

  const handleUstazahNavigate = (target: UstazahNavigationTarget) => {
    const nextLessonId = target.lessonId ?? currentLessonId;
    const lessonChanged = nextLessonId !== currentLessonId;
    const nextStage: LessonStage =
      target.part ?? (lessonChanged ? "iqra" : activeStage);

    openLessonAtStage(nextLessonId, nextStage);
  };

  const handleRecordScore = (lessonId: number, pct: number) => {
    const stars: 0 | 1 | 2 | 3 =
      pct >= 90 ? 3 : pct >= 65 ? 2 : pct >= 35 ? 1 : 0;
    setProgressMap((prev) => {
      const existing = prev[lessonId];
      const bestScorePct = Math.max(existing?.bestScorePct ?? 0, pct);
      const bestStars = Math.max(existing?.stars ?? 0, stars) as 0 | 1 | 2 | 3;
      return {
        ...prev,
        [lessonId]: {
          completedStages: {
            iqra: true,
            qawaid: true,
            khulasah: true,
            tamrinat: true,
          },
          bestScorePct,
          stars: bestStars,
        },
      };
    });
  };

  return (
    <div className="min-h-screen bg-[#CBEBFF] text-[#18221F] flex flex-col">
      <div className="flex-1">
        {activeView === "home" && (
          <HomeMenu
            currentLessonId={currentLessonId}
            progressMap={progressMap}
            showHarakat={showHarakat}
            onToggleHarakat={() => setShowHarakat((v) => !v)}
            showBm={showBm}
            onToggleBm={() => setShowBm((v) => !v)}
            showGrammarColors={showGrammarColors}
            onToggleGrammarColors={() => setShowGrammarColors((v) => !v)}
            onOpenKandungan={() => {
              setActiveView("map");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenExercises={() => openLessonAtStage(currentLessonId, "tamrinat")}
            onOpenReview={() => openLessonAtStage(currentLessonId, "khulasah")}
            onOpenProgress={() => {
              setActiveView("progress");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenRecite={() => {
              setActiveView("recite");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onStartLesson={() => openLessonAtStage(currentLessonId, activeStage)}
          />
        )}

        {activeView === "map" && (
          <JourneyMap
            currentLessonId={currentLessonId}
            showHarakat={showHarakat}
            progressMap={progressMap}
            onSelectLesson={handleSelectLesson}
            onGoHome={() => {
              setActiveView("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenRecite={() => {
              setActiveView("recite");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeView === "lesson" && (
          <LessonTemplate
            lesson={currentLesson}
            activeStage={activeStage}
            onChangeStage={handleChangeStage}
            showHarakat={showHarakat}
            onToggleHarakat={() => setShowHarakat((v) => !v)}
            showBm={showBm}
            onToggleBm={() => setShowBm((v) => !v)}
            showGrammarColors={showGrammarColors}
            onToggleGrammarColors={() => setShowGrammarColors((v) => !v)}
            onSelectLesson={handleSelectLesson}
            onGoHome={() => {
              setActiveView("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenKandungan={() => {
              setActiveView("map");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenRecite={(idx = 0) => {
              setReciteSentenceIdx(idx);
              setActiveView("recite");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenLiveTutor={(part, excerpt) =>
              handleAskUstazah({
                lessonId: currentLesson.id,
                part: part ?? activeStage,
                excerpt: excerpt ?? null,
              })
            }
            onRecordScore={handleRecordScore}
          />
        )}

        {activeView === "recite" && (
          <RecitationStudio
            lesson={currentLesson}
            initialSentenceIndex={reciteSentenceIdx}
            showHarakat={showHarakat}
            showBm={showBm}
            onToggleHarakat={() => setShowHarakat((v) => !v)}
            onSelectLesson={(id) => {
              setCurrentLessonId(id);
              setUstazahLessonId(id);
            }}
            onNavigate={(view) => {
              setActiveView(view);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {activeView === "progress" && (
          <ProgressView
            currentLessonId={currentLessonId}
            showHarakat={showHarakat}
            progressMap={progressMap}
            onSelectLesson={handleSelectLesson}
            onStartExercise={(id) => openLessonAtStage(id, "tamrinat")}
            onGoHome={() => {
              setActiveView("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onOpenKandungan={() => {
              setActiveView("map");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </div>

      {/* Floating Malay Ustazah Digital Avatar — present on ALL pages */}
      <FloatingUstazahAgent
        activeView={activeView}
        isOpen={isUstazahOpen}
        onToggleOpen={() => setIsUstazahOpen((v) => !v)}
        onClose={() => setIsUstazahOpen(false)}
        lesson={ustazahLesson}
        part={ustazahPart}
        focusedExcerpt={ustazahExcerpt}
        onChangeLesson={(id) => {
          setCurrentLessonId(id);
          setUstazahLessonId(id);
          setUstazahExcerpt(null);
        }}
        onChangePart={(p) => {
          setUstazahPart(p);
          if (p !== "all") {
            setActiveStage(p);
          }
          setUstazahExcerpt(null);
        }}
        onClearExcerpt={() => setUstazahExcerpt(null)}
        onNavigate={handleUstazahNavigate}
      />
    </div>
  );
}
