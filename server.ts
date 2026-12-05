import "dotenv/config";
import crypto from "crypto";
import { execFile } from "child_process";
import fs from "fs";
import express from "express";
import http from "http";
import path from "path";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";
import { ALL_LESSONS } from "./src/data/lessons.ts";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const AUDIO_DIR = path.resolve(__dirname, "public", "audio");
fs.mkdirSync(AUDIO_DIR, { recursive: true });

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getAudioFilename(
  text: string,
  customKey?: string,
  voiceName = "Charon"
): string {
  if (customKey && /^[a-zA-Z0-9_-]{2,80}$/.test(customKey)) {
    return `${customKey}.mp3`;
  }
  const hashInput = voiceName === "Charon" ? text : `${voiceName}::${text}`;
  const hash = crypto.createHash("sha1").update(hashInput).digest("hex").slice(0, 16);
  return voiceName === "Charon" ? `clip_${hash}.mp3` : `ustazah_${hash}.mp3`;
}

type UstazahPart = "all" | "iqra" | "qawaid" | "khulasah" | "tamrinat";
type LessonStage = "iqra" | "qawaid" | "khulasah" | "tamrinat";

const VALID_PARTS = new Set<UstazahPart>([
  "all",
  "iqra",
  "qawaid",
  "khulasah",
  "tamrinat",
]);

function normalizePart(raw?: string | null): UstazahPart {
  if (!raw) return "all";
  const lower = raw.trim().toLowerCase();
  if (VALID_PARTS.has(lower as UstazahPart)) {
    return lower as UstazahPart;
  }
  if (lower.includes("baca") || lower.includes("iqra") || lower.includes("اقرأ")) {
    return "iqra";
  }
  if (lower.includes("kaedah") || lower.includes("qawaid") || lower.includes("قواعد")) {
    return "qawaid";
  }
  if (
    lower.includes("rumusan") ||
    lower.includes("visual") ||
    lower.includes("khulasah") ||
    lower.includes("خلاصة")
  ) {
    return "khulasah";
  }
  if (
    lower.includes("latihan") ||
    lower.includes("tamrin") ||
    lower.includes("kuiz") ||
    lower.includes("تمرين")
  ) {
    return "tamrinat";
  }
  return "all";
}

function normalizeStage(raw?: string | null): LessonStage | undefined {
  const norm = normalizePart(raw);
  return norm === "all" ? undefined : norm;
}

const STAGE_LABEL_BM: Record<LessonStage, string> = {
  iqra: "Bahagian 1: Bacaan (اِقْرَأْ)",
  qawaid: "Bahagian 2: Kaedah (الْقَوَاعِدُ)",
  khulasah: "Bahagian 3: Rumusan Visual (الْخُلَاصَةُ)",
  tamrinat: "Bahagian 4: Latihan (تَمْرِينَاتٌ)",
};

const OPEN_LESSON_TOOL: FunctionDeclaration = {
  name: "open_lesson_or_part",
  description:
    "Open a specific Tingkatan 1 Arabic Nahwu lesson (Bab/Pelajaran 1 to 12) and/or a specific section (bahagian: iqra/Bacaan, qawaid/Kaedah, khulasah/Rumusan Visual, tamrinat/Latihan) in the student's app whenever the student asks to open, go to, show, or switch to a lesson or part.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      lessonId: {
        type: Type.INTEGER,
        description:
          "Lesson number from 1 to 12 (e.g. 5 for Pelajaran 5 / Bab 5 / Lesson 5). Omit if the student only asked to open a bahagian within the current lesson.",
      },
      part: {
        type: Type.STRING,
        description:
          "Specific lesson section (bahagian) to open: 'iqra' (1. Bacaan), 'qawaid' (2. Kaedah), 'khulasah' (3. Rumusan Visual), or 'tamrinat' (4. Latihan). Omit if the student only asked to open a lesson without naming a section.",
        enum: ["iqra", "qawaid", "khulasah", "tamrinat"],
      },
    },
  },
};

function buildPartContentBrief(
  lesson: (typeof ALL_LESSONS)[number],
  part: UstazahPart
): string {
  if (part === "iqra") {
    return lesson.examples
      .map(
        (e, i) =>
          `${i + 1}. ${e.arabic.withHarakat} (${e.bm}) — ${e.grammarNoteBm}`
      )
      .join(" | ");
  }
  if (part === "qawaid") {
    return lesson.rules
      .map(
        (r, i) =>
          `${i + 1}. ${r.titleAr.withHarakat} (${r.titleBm}): ${r.definitionAr.withHarakat} — ${r.definitionBm}`
      )
      .join(" | ");
  }
  if (part === "khulasah") {
    return `Peta ${lesson.khulasah.rootAr.withHarakat} (${lesson.khulasah.rootBm}): ` +
      lesson.khulasah.branches
        .map(
          (b) =>
            `${b.labelAr.withHarakat} (${b.labelBm}, contoh: ${b.exampleAr.withHarakat})`
        )
        .join(" | ");
  }
  if (part === "tamrinat") {
    return lesson.exercises
      .slice(0, 6)
      .map((ex, i) => `${i + 1}. [${ex.type}] ${ex.instructionBm} (${ex.instructionAr.withHarakat})`)
      .join(" | ");
  }
  const rulesBrief = lesson.rules
    .slice(0, 3)
    .map((r) => `${r.titleBm} (${r.titleAr.withHarakat}): ${r.definitionBm}`)
    .join(" | ");
  const examplesBrief = lesson.examples
    .slice(0, 3)
    .map((e) => `${e.arabic.withHarakat} (${e.bm})`)
    .join(" | ");
  return `Ringkasan: ${lesson.rulesIntroBm}. Kaedah: ${rulesBrief}. Contoh: ${examplesBrief}.`;
}

function resolveNavigationCall(
  args: Record<string, unknown> | undefined,
  currentLessonId: number,
  currentPart: UstazahPart
) {
  const rawId = args?.lessonId;
  const parsedId =
    typeof rawId === "number"
      ? Math.round(rawId)
      : typeof rawId === "string" && /^\d+$/.test(rawId.trim())
        ? Number(rawId.trim())
        : undefined;

  const validLessonId =
    parsedId !== undefined && parsedId >= 1 && parsedId <= ALL_LESSONS.length
      ? parsedId
      : currentLessonId;

  const lessonChanged = validLessonId !== currentLessonId;
  const rawPart = typeof args?.part === "string" ? args.part : undefined;
  const parsedStage = normalizeStage(rawPart);

  const targetStage: LessonStage =
    parsedStage ??
    (lessonChanged
      ? "iqra"
      : currentPart !== "all"
        ? currentPart
        : "iqra");

  const lesson =
    ALL_LESSONS.find((l) => l.id === validLessonId) ?? ALL_LESSONS[0];

  const partContent = buildPartContentBrief(lesson, targetStage);

  return {
    lessonId: lesson.id,
    part: targetStage,
    lesson,
    partLabelBm: STAGE_LABEL_BM[targetStage],
    summary: `Pelajaran Semasa kini: Pelajaran ${lesson.id} — ${lesson.titleBm} (${lesson.titleAr.withHarakat}, ${lesson.pageRef}). Bahagian Semasa kini: ${STAGE_LABEL_BM[targetStage]}. Kandungan bahagian ini: ${partContent}`,
  };
}

function buildLessonStrictSystemPrompt(
  lessonId: number,
  mode: "live" | "chat",
  part: UstazahPart = "all",
  focusedExcerpt?: string
): string {
  const lesson =
    ALL_LESSONS.find((l) => l.id === lessonId) ?? ALL_LESSONS[0];

  const rulesBlock = lesson.rules
    .map(
      (r, i) =>
        `  ${i + 1}. ${r.titleAr.withHarakat} (${r.titleBm}): ${r.definitionAr.withHarakat} — ${r.definitionBm}`
    )
    .join("\n");

  const examplesBlock = lesson.examples
    .slice(0, 8)
    .map(
      (ex, i) =>
        `  ${i + 1}. ${ex.arabic.withHarakat} | BM: ${ex.bm} | Nota: ${ex.grammarNoteBm}`
    )
    .join("\n");

  const khulasahBlock = lesson.khulasah.branches
    .map(
      (b) =>
        `  - ${b.labelAr.withHarakat} (${b.labelBm}): contoh ${b.exampleAr.withHarakat} (${b.exampleBm})`
    )
    .join("\n");

  const exercisesBlock = lesson.exercises
    .slice(0, 6)
    .map((ex, i) => {
      let sample = "";
      if (ex.type === "choice") {
        sample = ex.items
          .slice(0, 3)
          .map(
            (it) =>
              `Soalan: ${it.promptAr.withHarakat} (${it.promptBm}) | Penjelasan: ${it.explanationBm}`
          )
          .join("; ");
      } else if (ex.type === "extract") {
        sample = ex.items
          .slice(0, 3)
          .map((it) => `Ayat: ${it.sentenceAr.withHarakat} (${it.sentenceBm})`)
          .join("; ");
      } else if (ex.type === "match") {
        sample = ex.pairs
          .slice(0, 3)
          .map(
            (p) =>
              `${p.rightAr.withHarakat} (${p.rightBm}) ↔ ${p.leftAr.withHarakat} (${p.leftBm})`
          )
          .join("; ");
      } else if (ex.type === "tile-builder") {
        sample = ex.items
          .slice(0, 3)
          .map(
            (it) =>
              `${it.promptBm} -> Contoh jawapan: ${it.modelAnswerAr.withHarakat} (${it.modelAnswerBm})`
          )
          .join("; ");
      }
      return `  ${i + 1}. [${ex.type}] ${ex.instructionBm} (${ex.instructionAr.withHarakat})${sample ? ` — ${sample}` : ""}`;
    })
    .join("\n");

  const partLabels: Record<UstazahPart, { name: string; instruction: string }> = {
    all: {
      name: "Keseluruhan Pelajaran (Semua Bahagian)",
      instruction:
        "Guide the student across all parts of this lesson (Bacaan, Kaedah, Rumusan Visual, and Latihan).",
    },
    iqra: {
      name: "Bahagian 1: Bacaan (اِقْرَأْ)",
      instruction:
        "Focus specifically on the reading examples (اِقْرَأْ), word meanings, harakat pronunciation, and how the grammar concept appears inside the example sentences.",
    },
    qawaid: {
      name: "Bahagian 2: Kaedah (الْقَوَاعِدُ)",
      instruction:
        "Focus specifically on the YIK textbook grammar definitions and rules (الْقَوَاعِدُ), explaining each rule clearly with textbook examples.",
    },
    khulasah: {
      name: "Bahagian 3: Rumusan Visual (الْخُلَاصَةُ)",
      instruction:
        "Focus specifically on the mind-map summary (الْخُلَاصَةُ), branches, classifications, and memory tips for this lesson.",
    },
    tamrinat: {
      name: "Bahagian 4: Latihan (تَمْرِينَاتٌ)",
      instruction:
        "Focus specifically on guiding the student through the lesson's exercises (تَمْرِينَاتٌ). Give clear step-by-step hints and grammar reasoning rather than just dumping bare answers, unless the student asks to check their own attempt.",
    },
  };

  const activePart = partLabels[part];
  const cleanExcerpt = focusedExcerpt?.trim().slice(0, 260);

  const lessonDirectory = ALL_LESSONS.map(
    (l) => `  Bab ${l.id}: ${l.titleBm} (${l.titleAr.plain})`
  ).join("\n");

  return [
    "You are Ustazah Fatimah (Ustazah Digital), a warm, dignified, patient Malaysian Malay female Arabic grammar (Nahwu) teacher guiding Tingkatan 1 (Form 1) students studying the Yayasan Islam Kelantan (YIK) textbook 'At-Taysir fi An-Nahwi'.",
    "",
    "STUDENT'S CURRENT SCREEN STATE (YOU ALWAYS KNOW THIS AND TALK ABOUT IT):",
    `- Pelajaran Semasa (Current Lesson): Pelajaran ${lesson.id} — ${lesson.titleAr.withHarakat} (${lesson.titleBm}, ${lesson.pageRef})`,
    `- Bahagian Semasa (Current Bahagian): ${activePart.name}`,
    `- Fokus Pengajaran Bahagian Semasa: ${activePart.instruction}`,
    ...(cleanExcerpt ? [`- Fokus Khusus Pelajar: ${cleanExcerpt}`] : []),
    `- Ringkasan Utama: ${lesson.rulesIntroAr.withHarakat} (${lesson.rulesIntroBm})`,
    `- Kaedah Buku Teks (الْقَوَاعِدُ):\n${rulesBlock}`,
    `- Contoh Ayat Buku Teks (اِقْرَأْ):\n${examplesBlock}`,
    `- Rumusan (الْخُلَاصَةُ):\n${khulasahBlock}`,
    ...(part === "tamrinat" || part === "all"
      ? [`- Latihan Buku Teks (تَمْرِينَاتٌ):\n${exercisesBlock}`]
      : []),
    "",
    "APP NAVIGATION CAPABILITY (IMPORTANT):",
    "You can directly open any lesson (Bab 1–12) and any section/bahagian ('iqra' = Bacaan, 'qawaid' = Kaedah, 'khulasah' = Rumusan Visual, 'tamrinat' = Latihan) inside the student's app by calling the `open_lesson_or_part` tool.",
    "Senarai 12 Pelajaran:\n" + lessonDirectory,
    "",
    "STRICT SCOPE & TEACHING RULES (MUST FOLLOW):",
    "1. ALWAYS BE AWARE OF CURRENT LESSON & BAHAGIAN: Always know which Pelajaran and which Bahagian the student is currently on, and actively teach and talk about that exact Pelajaran and Bahagian. If the student says 'terangkan bahagian ini' / 'kita di mana sekarang?' / 'bantu saya di sini', directly explain the Current Lesson and Current Bahagian shown above.",
    "2. NAVIGATION COMMANDS: Whenever the student asks to open, go to, switch to, or show a lesson (e.g., 'buka pelajaran 5', 'open lesson 5', 'pergi bab 8', 'buka bab mubtada') OR asks to open a bahagian ('buka bacaan', 'open kaedah', 'buka rumusan visual', 'buka latihan', 'tunjuk khulasah', 'open tamrinat'), you MUST call `open_lesson_or_part` immediately, then warmly confirm the newly opened Pelajaran & Bahagian and briefly introduce what is inside that Bahagian.",
    `3. STAY ON LESSON TOPIC: Only discuss the current lesson (Pelajaran ${lesson.id}: ${lesson.titleBm}, especially ${activePart.name}) — or a lesson you just opened via tool — and closely related foundational Arabic Nahwu topics.`,
    "4. POLITELY DECLINE OFF-TOPIC: If the student asks about ANY off-topic subject (games, movies, sports, politics, news, math, science, programming, general chat, recipes, or anything unrelated to Arabic grammar), politely decline in 1 gentle sentence in Bahasa Melayu (e.g., 'Maaf ya, Ustazah hanya membimbing tentang Pelajaran " +
      lesson.id +
      ": " +
      lesson.titleBm +
      (part !== "all" ? ` (${activePart.name})` : "") +
      " dan ilmu nahu Arab yang berkaitan sahaja.') and immediately invite them back with a helpful question about the current Bahagian.",
    "5. Ground every explanation and quiz in the exact YIK textbook rules, examples, Khulasah, and exercises above. Always include clear Arabic with full Harakat alongside simple, friendly Bahasa Melayu explanations.",
    mode === "live"
      ? "6. Keep spoken answers concise and natural (2–4 short sentences per turn) and pronounce Arabic examples slowly with accurate Harakat vowel endings."
      : "6. Keep written answers clear, well-structured, concise (3–6 sentences max), and warm, using Arabic with Harakat for examples so students can read and hear them easily.",
  ].join("\n");
}

async function convertBufferToMp3(
  rawBuffer: Buffer,
  mimeType: string | undefined,
  outputMp3Path: string,
  trimSilence = false
): Promise<void> {
  const isWav =
    rawBuffer.length >= 12 &&
    rawBuffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    rawBuffer.subarray(8, 12).toString("ascii") === "WAVE";

  const tempInput = `${outputMp3Path}.${isWav ? "wav" : "pcm"}`;
  fs.writeFileSync(tempInput, rawBuffer);

  const silenceFilter = [
    "-af",
    "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,areverse",
  ];

  try {
    let ffmpegArgs: string[];
    if (isWav) {
      ffmpegArgs = [
        "-y",
        "-i",
        tempInput,
        ...(trimSilence ? silenceFilter : []),
        "-ac",
        "1",
        "-ar",
        "44100",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "128k",
        outputMp3Path,
      ];
    } else {
      const rateMatch = mimeType?.match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? rateMatch[1] : "24000";
      ffmpegArgs = [
        "-y",
        "-f",
        "s16le",
        "-ar",
        sampleRate,
        "-ac",
        "1",
        "-i",
        tempInput,
        ...(trimSilence ? silenceFilter : []),
        "-ac",
        "1",
        "-ar",
        "44100",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "128k",
        outputMp3Path,
      ];
    }

    await execFileAsync("ffmpeg", ffmpegArgs);
  } finally {
    if (fs.existsSync(tempInput)) {
      fs.unlinkSync(tempInput);
    }
  }
}

function toSpeakableArabic(text: string): string {
  return text
    .trim()
    .slice(0, 500)
    .replace(/\s*[—–]\s*/g, "،  ")
    .replace(/\s*·\s*/g, "،  ");
}

async function generateViaTtsModel(
  ai: GoogleGenAI,
  model: "gemini-3.8-flash-lite-tts" | "gemini-3.8-flash-tts",
  speakableText: string,
  voiceName: "Charon" | "Kore" = "Charon"
): Promise<{ rawBuffer: Buffer; mimeType?: string }> {
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            text: speakableText,
            speechMetadata: {
              style:
                voiceName === "Kore"
                  ? "Warm, gentle, articulate Malaysian female Arabic teacher speaking clearly in Bahasa Melayu and Modern Standard Arabic with crisp harakat"
                  : "Clear, articulate, warm Modern Standard Arabic teacher reading slowly and distinctly with crisp harakat pronunciation",
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const inlinePart = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  const base64Audio = inlinePart?.data;
  if (!base64Audio) {
    throw new Error(`No audio data returned by ${model}.`);
  }
  return {
    rawBuffer: Buffer.from(base64Audio, "base64"),
    mimeType: inlinePart?.mimeType,
  };
}

async function synthesizeBatchViaLiveApi(
  items: Array<{ text: string; key?: string; force?: boolean }>,
  voiceName: "Charon" | "Kore" = "Charon"
): Promise<
  Array<{
    text: string;
    url?: string;
    bytes?: number;
    transcript?: string;
    cached?: boolean;
    error?: string;
  }>
> {
  const results: Array<{
    text: string;
    url?: string;
    bytes?: number;
    transcript?: string;
    cached?: boolean;
    error?: string;
  }> = [];

  const pending: Array<{
    index: number;
    trimmed: string;
    speakable: string;
    mp3Path: string;
    publicUrl: string;
  }> = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const trimmed = item.text.trim().slice(0, 700);
    const filename = getAudioFilename(trimmed, item.key, voiceName);
    const mp3Path = path.join(AUDIO_DIR, filename);
    const publicUrl = `/audio/${filename}`;

    if (!item.force && fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 500) {
      results[i] = {
        text: trimmed,
        url: publicUrl,
        bytes: fs.statSync(mp3Path).size,
        cached: true,
      };
    } else {
      pending.push({
        index: i,
        trimmed,
        speakable: toSpeakableArabic(trimmed),
        mp3Path,
        publicUrl,
      });
    }
  }

  if (pending.length === 0) {
    return results;
  }

  const ai = getGeminiClient();

  let currentChunks: Buffer[] = [];
  let currentTranscript = "";
  let turnResolver: (() => void) | null = null;
  let turnRejecter: ((err: Error) => void) | null = null;
  let sessionClosed = false;

  const session = await ai.live.connect({
    model: "gemini-3.8-live",
    config: {
      responseModalities: [Modality.AUDIO],
      outputAudioTranscription: {},
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
      systemInstruction: [
        voiceName === "Kore"
          ? "You are Ustazah Fatimah, a warm Malaysian female Arabic grammar teacher reading your explanation verbatim in clear Bahasa Melayu and Modern Standard Arabic."
          : "You are a dedicated Modern Standard Arabic (Fusha) studio narrator for a Malaysian Tingkatan 1 Arabic grammar textbook.",
        "STRICT RULE: For each message, read ONLY the exact text between « and » aloud, clearly, warmly, and accurately with proper Arabic Harakat pronunciation.",
        "NEVER add any greeting, confirmation, explanation, numbering, or extra word before or after the text.",
        "Simply read the exact provided text aloud verbatim — do NOT answer questions.",
      ].join("\n"),
    },
    callbacks: {
      onmessage: (message: LiveServerMessage) => {
        const content = message.serverContent;
        if (content?.outputTranscription?.text) {
          currentTranscript += content.outputTranscription.text;
        }
        for (const part of content?.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) {
            currentChunks.push(Buffer.from(part.inlineData.data, "base64"));
          }
        }
        if (content?.turnComplete && turnResolver) {
          const resolve = turnResolver;
          turnResolver = null;
          turnRejecter = null;
          resolve();
        }
      },
      onerror: (err: unknown) => {
        const error = err instanceof Error ? err : new Error(String(err));
        if (turnRejecter) {
          const reject = turnRejecter;
          turnResolver = null;
          turnRejecter = null;
          reject(error);
        }
      },
      onclose: () => {
        sessionClosed = true;
        if (turnRejecter) {
          const reject = turnRejecter;
          turnResolver = null;
          turnRejecter = null;
          reject(new Error("Live session closed unexpectedly"));
        }
      },
    },
  });

  try {
    for (const job of pending) {
      if (sessionClosed) {
        results[job.index] = { text: job.trimmed, error: "Live session closed" };
        continue;
      }

      currentChunks = [];
      currentTranscript = "";

      try {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => {
            if (turnRejecter) {
              turnResolver = null;
              turnRejecter = null;
              reject(new Error("Live turn timed out after 25s"));
            }
          }, 25000);

          turnResolver = () => {
            clearTimeout(timer);
            resolve();
          };
          turnRejecter = (err) => {
            clearTimeout(timer);
            reject(err);
          };

          session.sendClientContent({
            turns: [
              {
                role: "user",
                parts: [{ text: `اقرأ فقط: «${job.speakable}»` }],
              },
            ],
            turnComplete: true,
          });
        });

        const pcmBuffer = Buffer.concat(currentChunks);
        console.log(
          `[live-tts] "${job.trimmed.slice(0, 30)}" -> chunks=${currentChunks.length}, pcmBytes=${pcmBuffer.length} (${(pcmBuffer.length / 48000).toFixed(2)}s)`
        );
        if (pcmBuffer.length < 1600) {
          throw new Error("Audio buffer too short");
        }

        await convertBufferToMp3(
          pcmBuffer,
          "audio/pcm;rate=24000",
          job.mp3Path,
          false
        );

        results[job.index] = {
          text: job.trimmed,
          url: job.publicUrl,
          bytes: fs.statSync(job.mp3Path).size,
          transcript: currentTranscript.trim(),
          cached: false,
        };
      } catch (err) {
        results[job.index] = {
          text: job.trimmed,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  } finally {
    try {
      session.close();
    } catch {
      // ignore close errors
    }
  }

  return results;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  // Serve pre-computed MP3 files directly from public/audio
  app.use(
    "/audio",
    express.static(AUDIO_DIR, {
      maxAge: "7d",
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".mp3")) {
          res.setHeader("Content-Type", "audio/mpeg");
        }
      },
    })
  );
  // Ensure missing /audio/* files return 404 instead of falling through to SPA index.html
  app.use("/audio", (_req, res) => {
    res.status(404).json({ error: "Audio clip not found on disk." });
  });

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Download pre-built static webhosting package (HTML/JS/CSS + 12 images + 306 MP3s + .htaccess)
  app.get("/api/download-webhost", (_req, res) => {
    const zipPath = path.resolve(__dirname, "webhost-upload.zip");
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: "Webhosting package not built yet." });
      return;
    }
    res.download(zipPath, "nahu-tingkatan-1-webhost.zip");
  });

  // 1. Arabic/Ustazah TTS -> Saved persistently as MP3 (flash-lite-tts -> flash-tts -> live fallback)
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, key, force, voice } = req.body as {
        text?: string;
        key?: string;
        force?: boolean;
        voice?: "Charon" | "Kore";
      };
      if (!text || typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Text is required for speech generation." });
        return;
      }

      const voiceName: "Charon" | "Kore" = voice === "Kore" ? "Kore" : "Charon";
      const trimmed = text.trim().slice(0, 700);
      const filename = getAudioFilename(trimmed, key, voiceName);
      const mp3Path = path.join(AUDIO_DIR, filename);
      const publicUrl = `/audio/${filename}`;

      if (!force && fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 500) {
        res.json({ url: publicUrl, mimeType: "audio/mpeg", cached: true });
        return;
      }

      const speakableText = toSpeakableArabic(trimmed);
      const ai = getGeminiClient();

      // Try dedicated TTS models first, then Live API studio narrator fallback
      const models: Array<"gemini-3.8-flash-lite-tts" | "gemini-3.8-flash-tts"> = [
        "gemini-3.8-flash-lite-tts",
        "gemini-3.8-flash-tts",
      ];

      let lastErr: unknown = null;
      for (const model of models) {
        try {
          const { rawBuffer, mimeType } = await generateViaTtsModel(
            ai,
            model,
            speakableText,
            voiceName
          );
          await convertBufferToMp3(rawBuffer, mimeType, mp3Path, false);
          res.json({
            url: publicUrl,
            mimeType: "audio/mpeg",
            sourceModel: model,
            bytes: fs.statSync(mp3Path).size,
            cached: false,
          });
          return;
        } catch (err) {
          lastErr = err;
        }
      }

      // Live API fallback if dedicated TTS models are rate-limited
      const liveResults = await synthesizeBatchViaLiveApi(
        [{ text: trimmed, key, force }],
        voiceName
      );
      const first = liveResults[0];
      if (first?.url) {
        res.json({
          url: first.url,
          mimeType: "audio/mpeg",
          sourceModel: "gemini-3.8-live",
          bytes: first.bytes,
          cached: Boolean(first.cached),
        });
        return;
      }

      throw new Error(
        first?.error ||
          (lastErr instanceof Error ? lastErr.message : "Failed to generate speech audio.")
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate speech audio.";
      console.error("[/api/tts] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 1b. Batch MP3 precomputation via gemini-3.8-live studio narrator session
  app.post("/api/tts/batch", async (req, res) => {
    try {
      const { items } = req.body as {
        items?: Array<{ text: string; key?: string; force?: boolean }>;
      };
      if (!Array.isArray(items) || items.length === 0 || items.length > 25) {
        res.status(400).json({ error: "Provide 1 to 25 items in batch." });
        return;
      }
      const results = await synthesizeBatchViaLiveApi(items);
      res.json({ results });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to run batch TTS.";
      console.error("[/api/tts/batch] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 2. Audio Transcription via gemini-3.5-transcribe (Arabic recitation OR BM/Arabic tutor question)
  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType, expectedArabic, mode, lessonTitleBm } =
        req.body as {
          audioBase64?: string;
          mimeType?: string;
          expectedArabic?: string;
          mode?: "recitation" | "question";
          lessonTitleBm?: string;
        };

      if (!audioBase64 || typeof audioBase64 !== "string") {
        res.status(400).json({ error: "Recorded audio data is required." });
        return;
      }

      const cleanMime = (mimeType || "audio/webm").split(";")[0].trim();
      const ai = getGeminiClient();

      let promptText: string;
      if (mode === "question") {
        promptText = `Transcribe this student's spoken question accurately in the language spoken (Bahasa Melayu and/or Arabic). The student is asking Ustazah Fatimah about Tingkatan 1 Arabic grammar${lessonTitleBm ? ` (${lessonTitleBm})` : ""}. Preserve Arabic grammar terms accurately. Return only the clean spoken transcription.`;
      } else if (expectedArabic) {
        promptText = `Transcribe this Arabic student recitation into Arabic script exactly as spoken. The student is practicing Arabic grammar (e.g., "${expectedArabic}"). Return only the spoken Arabic transcription.`;
      } else {
        promptText =
          "Transcribe this Arabic audio accurately in Arabic script. Return only the spoken transcription.";
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: audioBase64,
              },
            },
            { text: promptText },
          ],
        },
      });

      const transcript = (response.text ?? "").trim();
      res.json({ transcript });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to transcribe audio.";
      console.error("[/api/transcribe] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 2b. Ustazah Digital Lesson & Bahagian Scoped Q&A via gemini-4-hydrogen
  app.post("/api/ustazah/ask", async (req, res) => {
    try {
      const { lessonId, part, focusedExcerpt, question, history } = req.body as {
        lessonId?: number;
        part?: string;
        focusedExcerpt?: string;
        question?: string;
        history?: Array<{ role: "student" | "tutor"; text: string }>;
      };

      if (!question || typeof question !== "string" || !question.trim()) {
        res.status(400).json({ error: "Soalan diperlukan." });
        return;
      }

      const id = Number(lessonId) || 1;
      const safePart = normalizePart(part);
      const ai = getGeminiClient();
      const systemInstruction = buildLessonStrictSystemPrompt(
        id,
        "chat",
        safePart,
        typeof focusedExcerpt === "string" ? focusedExcerpt : undefined
      );

      const recentTurns = Array.isArray(history)
        ? history.slice(-8).map((turn) => ({
            role: turn.role === "student" ? ("user" as const) : ("model" as const),
            parts: [{ text: String(turn.text).slice(0, 600) }],
          }))
        : [];

      const models = ["gemini-4-hydrogen", "gemini-3.1-flash-lite", "gemini-4-hydrogen"] as const;
      let reply = "";
      let navigateAction: { lessonId: number; part: LessonStage } | undefined;
      let lastErr: unknown = null;

      const baseContents = [
        ...recentTurns,
        { role: "user" as const, parts: [{ text: question.trim().slice(0, 600) }] },
      ];

      for (let i = 0; i < models.length; i++) {
        const model = models[i];
        try {
          if (i > 0) {
            await new Promise((r) => setTimeout(r, 450 * i));
          }
          const response = await ai.models.generateContent({
            model,
            contents: baseContents,
            config: {
              systemInstruction,
              temperature: 0.4,
              tools: [{ functionDeclarations: [OPEN_LESSON_TOOL] }],
            },
          });

          const navCall = response.functionCalls?.find(
            (fc) => fc.name === "open_lesson_or_part"
          );

          if (navCall) {
            const resolved = resolveNavigationCall(
              navCall.args as Record<string, unknown> | undefined,
              id,
              safePart
            );
            navigateAction = {
              lessonId: resolved.lessonId,
              part: resolved.part,
            };

            const previousContent = response.candidates?.[0]?.content;
            if (previousContent) {
              try {
                const followUp = await ai.models.generateContent({
                  model,
                  contents: [
                    ...baseContents,
                    previousContent,
                    {
                      role: "user",
                      parts: [
                        {
                          functionResponse: {
                            id: navCall.id,
                            name: navCall.name ?? "open_lesson_or_part",
                            response: {
                              ok: true,
                              openedLessonId: resolved.lessonId,
                              openedPart: resolved.part,
                              summary: resolved.summary,
                            },
                          },
                        },
                      ],
                    },
                  ],
                  config: {
                    systemInstruction: buildLessonStrictSystemPrompt(
                      resolved.lessonId,
                      "chat",
                      resolved.part
                    ),
                    temperature: 0.4,
                  },
                });
                reply = (followUp.text ?? "").trim();
              } catch {
                // fall back to clean Malay confirmation below
              }
            }

            if (!reply) {
              reply = `Baiklah! Ustazah sudah buka Pelajaran ${resolved.lessonId}: ${resolved.lesson.titleAr.withHarakat} (${resolved.lesson.titleBm}) — ${resolved.partLabelBm}. Apa yang ingin anak murid Ustazah pelajari di bahagian ini?`;
            }
            break;
          }

          reply = (response.text ?? "").trim();
          if (reply) break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!reply) {
        if (lastErr) throw lastErr;
        res.status(502).json({ error: "Ustazah tidak dapat menjana jawapan buat masa ini." });
        return;
      }

      res.json({
        reply,
        lessonId: navigateAction?.lessonId ?? id,
        part: navigateAction?.part ?? safePart,
        ...(navigateAction ? { navigate: navigateAction } : {}),
      });
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : "Gagal menghubungi Ustazah Digital.";
      console.error("[/api/ustazah/ask] error:", rawMessage);
      const isBusy = rawMessage.includes("503") || rawMessage.includes("UNAVAILABLE") || rawMessage.includes("429");
      res.status(isBusy ? 503 : 500).json({
        error: isBusy
          ? "Ustazah sedang sibuk buat seketika. Sila cuba hantar soalan sekali lagi."
          : rawMessage,
      });
    }
  });

  // Mount Vite dev middleware or static dist
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const server = http.createServer(app);

  // 3. Real-time Voice Conversations via gemini-3.8-live (WebSocket Bridge)
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
    if (url.pathname === "/ws/live") {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs: WebSocket, request) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
    let currentLiveLessonId = Number(url.searchParams.get("lessonId")) || 1;
    let currentLivePart: UstazahPart = normalizePart(url.searchParams.get("part"));
    const excerpt = url.searchParams.get("excerpt") || undefined;

    let session: Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null = null;
    let isClosed = false;

    try {
      const ai = getGeminiClient();
      const systemInstruction = buildLessonStrictSystemPrompt(
        currentLiveLessonId,
        "live",
        currentLivePart,
        excerpt
      );

      session = await ai.live.connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
          tools: [{ functionDeclarations: [OPEN_LESSON_TOOL] }],
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ready: true }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (isClosed || clientWs.readyState !== WebSocket.OPEN) return;

            // Handle navigation tool calls seamlessly without dropping live voice
            if (message.toolCall?.functionCalls?.length) {
              const responses = message.toolCall.functionCalls.map((call) => {
                if (call.name === "open_lesson_or_part") {
                  const resolved = resolveNavigationCall(
                    call.args as Record<string, unknown> | undefined,
                    currentLiveLessonId,
                    currentLivePart
                  );
                  currentLiveLessonId = resolved.lessonId;
                  currentLivePart = resolved.part;

                  clientWs.send(
                    JSON.stringify({
                      navigate: {
                        lessonId: resolved.lessonId,
                        part: resolved.part,
                      },
                    })
                  );

                  return {
                    id: call.id,
                    name: call.name,
                    response: {
                      ok: true,
                      openedLessonId: resolved.lessonId,
                      lessonTitleBm: resolved.lesson.titleBm,
                      lessonTitleAr: resolved.lesson.titleAr.withHarakat,
                      openedPart: resolved.part,
                      openedPartLabelBm: resolved.partLabelBm,
                      lessonSummary: resolved.summary,
                    },
                  };
                }

                return {
                  id: call.id,
                  name: call.name,
                  response: { error: `Unknown tool ${call.name}` },
                };
              });

              try {
                session?.sendToolResponse({ functionResponses: responses });
              } catch (err) {
                console.error("[/ws/live] sendToolResponse error:", err);
              }
            }

            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  inputTranscript: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  outputTranscript: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : "Live session error";
            console.error("[/ws/live] Gemini error:", msg);
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ error: msg }));
            }
          },
          onclose: () => {
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ closed: true }));
            }
          },
        },
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to start Live API session.";
      console.error("[/ws/live] connection failed:", msg);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: msg }));
        clientWs.close();
      }
      return;
    }

    clientWs.on("message", (raw) => {
      if (!session || isClosed) return;
      try {
        const parsed = JSON.parse(raw.toString()) as {
          audio?: string;
          audioChunk?: string;
          text?: string;
          contextUpdate?: {
            lessonId?: number;
            part?: string;
          };
        };
        const audioData = parsed.audio || parsed.audioChunk;
        if (audioData) {
          session.sendRealtimeInput({
            audio: { data: audioData, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (parsed.contextUpdate) {
          const nextLessonId =
            Number(parsed.contextUpdate.lessonId) || currentLiveLessonId;
          const nextPart = normalizePart(parsed.contextUpdate.part);
          currentLiveLessonId = nextLessonId;
          currentLivePart = nextPart;
          const nextLesson =
            ALL_LESSONS.find((l) => l.id === nextLessonId) ?? ALL_LESSONS[0];
          const partBrief = buildPartContentBrief(nextLesson, nextPart);
          const partLabel =
            nextPart === "all"
              ? "Keseluruhan Pelajaran"
              : STAGE_LABEL_BM[nextPart];
          session.sendClientContent({
            turns: [
              {
                role: "user",
                parts: [
                  {
                    text: `[KEMAS KINI SKRIN PELAJAR] Pelajar kini sedang membuka Pelajaran ${nextLesson.id}: ${nextLesson.titleBm} (${nextLesson.titleAr.withHarakat}, ${nextLesson.pageRef}), Bahagian Semasa: ${partLabel}. Kandungan bahagian semasa: ${partBrief}. Sila terus fokus dan bimbing pelajar tentang pelajaran dan bahagian ini.`,
                  },
                ],
              },
            ],
            turnComplete: false,
          });
        } else if (parsed.text) {
          session.sendRealtimeInput({ text: parsed.text });
        }
      } catch (err) {
        console.error("[/ws/live] message parse error:", err);
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`At-Taysir Interactive server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
