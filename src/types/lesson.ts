export type GrammarCategory =
  | "ism"
  | "fil"
  | "harf"
  | "mudzakkar"
  | "muannath"
  | "dhahir"
  | "dhamir"
  | "mubtada"
  | "khabar"
  | "fail"
  | "maful"
  | "majrur"
  | "zarf"
  | "neutral";

export interface ArabicText {
  withHarakat: string;
  plain: string;
}

export interface GrammarToken {
  withHarakat: string;
  plain: string;
  bm: string;
  category: GrammarCategory;
  roleAr: string;
  roleBm: string;
  highlight?: boolean;
}

export interface ExampleSentence {
  id: string;
  groupLabelAr?: string;
  groupLabelBm?: string;
  arabic: ArabicText;
  bm: string;
  grammarNoteBm: string;
  tokens: GrammarToken[];
}

export interface GrammarRule {
  id: string;
  titleAr: ArabicText;
  titleBm: string;
  definitionAr: ArabicText;
  definitionBm: string;
  examples: ArabicText[];
  category: GrammarCategory;
}

export interface MorphPair {
  id: string;
  labelBm: string;
  fromLabelAr: string;
  toLabelAr: string;
  from: ArabicText;
  to: ArabicText;
  fromBm: string;
  toBm: string;
  changeNoteBm: string;
}

export interface KhulasahBranch {
  id: string;
  labelAr: ArabicText;
  labelBm: string;
  category: GrammarCategory;
  exampleAr: ArabicText;
  exampleBm: string;
  focusWordAr: ArabicText;
}

export interface KhulasahTree {
  rootAr: ArabicText;
  rootBm: string;
  branches: KhulasahBranch[];
}

export interface ChoiceExerciseItem {
  id: string;
  promptAr: ArabicText;
  promptBm: string;
  options: ArabicText[];
  correctIndex: number;
  explanationBm: string;
}

export interface ExtractExerciseItem {
  id: string;
  sentenceAr: ArabicText;
  sentenceBm: string;
  targetWords: {
    word: ArabicText;
    bucketId: string;
  }[];
}

export interface MatchPair {
  id: string;
  rightAr: ArabicText;
  rightBm: string;
  leftAr: ArabicText;
  leftBm: string;
}

export interface TileBuilderItem {
  id: string;
  promptAr: ArabicText;
  promptBm: string;
  tiles: ArabicText[];
  expectedOrder: number[];
  modelAnswerAr: ArabicText;
  modelAnswerBm: string;
}

export type LessonExercise =
  | {
      id: string;
      type: "choice";
      instructionAr: ArabicText;
      instructionBm: string;
      items: ChoiceExerciseItem[];
    }
  | {
      id: string;
      type: "extract";
      instructionAr: ArabicText;
      instructionBm: string;
      buckets: { id: string; labelAr: ArabicText; labelBm: string; category: GrammarCategory }[];
      items: ExtractExerciseItem[];
    }
  | {
      id: string;
      type: "match";
      instructionAr: ArabicText;
      instructionBm: string;
      pairs: MatchPair[];
    }
  | {
      id: string;
      type: "tile-builder";
      instructionAr: ArabicText;
      instructionBm: string;
      items: TileBuilderItem[];
    };

export interface Lesson {
  id: number;
  pageRef: string;
  chapterLabelAr: string;
  titleAr: ArabicText;
  titleBm: string;
  subtitleBm: string;
  sceneImage: string;
  sceneAlt: string;
  sceneCaptionBm: string;
  examples: ExampleSentence[];
  rulesIntroAr: ArabicText;
  rulesIntroBm: string;
  rules: GrammarRule[];
  morphPairs: MorphPair[];
  khulasah: KhulasahTree;
  specialLab?: "jar" | "zarf";
  exercises: LessonExercise[];
}

export interface LessonProgress {
  completedStages: {
    iqra: boolean;
    qawaid: boolean;
    khulasah: boolean;
    tamrinat: boolean;
  };
  bestScorePct: number;
  stars: 0 | 1 | 2 | 3;
}

export type LessonStage = "iqra" | "qawaid" | "khulasah" | "tamrinat";
