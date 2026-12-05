import crypto from "crypto";
import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import { promisify } from "util";
import { fileURLToPath } from "url";
import { ALL_LESSONS } from "../src/data/lessons";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUDIO_DIR = path.resolve(__dirname, "..", "public", "audio");
const MANIFEST_JSON_PATH = path.join(AUDIO_DIR, "manifest.json");
const MANIFEST_TS_PATH = path.resolve(__dirname, "..", "src", "data", "audioManifest.ts");
const TTS_API_URL = "http://localhost:3000/api/tts";

const EXTRA_LAB_SENTENCES: string[] = [
  // Lesson 11 Jar Lab
  "خَرَجَ الْمُعَلِّمُ مِنَ الْبَيْتِ",
  "ذَهَبْتُ إِلَى الْمَدْرَسَةِ",
  "الْمِفْتَاحُ فِي الدُّرْجِ",
  "جَلَسْتُ عَلَى الْكُرْسِيِّ",
  "بَحَثْتُ عَنِ الْقَلَمِ",
  "كَتَبْتُ الدَّرْسَ بِالْقَلَمِ",
  "أَذْهَبُ إِلَى الدُّكَّانِ لِشِرَاءِ الْكُتُبِ",
  // Lesson 12 Zarf Time & Space Lab
  "يَخْرُجُ الْفَلَّاحُ إِلَى الْمَزَارِعِ صَبَاحًا",
  "يَصُومُ الْمُسْلِمُونَ نَهَارًا",
  "يَلْعَبُ الْأَوْلَادُ الْكُرَةَ مَسَاءً",
  "نَزَلَ الْمَطَرُ لَيْلًا",
  "أُسَافِرُ إِلَى مِصْرَ غَدًا",
  "مَكَثْتُ فِي كُوَالَا لُمْبُورَ أُسْبُوعًا",
  "الْعُصْفُورُ فَوْقَ الشَّجَرَةِ",
  "الْقِطَّةُ تَحْتَ الْمَكْتَبِ",
  "وَقَفَ الطِّفْلُ أَمَامَ التِّلْفِزْيُونِ",
  "الْمَأْمُومُ خَلْفَ الْإِمَامِ",
  "يَقَعُ بَيْتِي يَمِينَ مَحَطَّةِ السَّيَّارَةِ",
  "يَقَعُ بَيْتِي شِمَالَ الْمَسْجِدِ",
];

function getFilename(text: string): string {
  const hash = crypto.createHash("sha1").update(text.trim()).digest("hex").slice(0, 16);
  return `clip_${hash}.mp3`;
}

function collectAllTexts(): string[] {
  const unique = new Set<string>();
  const add = (t?: string) => {
    const clean = t?.trim();
    if (clean) unique.add(clean);
  };

  for (const lesson of ALL_LESSONS) {
    add(lesson.titleAr.withHarakat);
    add(lesson.rulesIntroAr.withHarakat);

    for (const ex of lesson.examples) {
      add(ex.arabic.withHarakat);
      for (const tok of ex.tokens) {
        add(tok.withHarakat);
      }
    }

    for (const rule of lesson.rules) {
      add(rule.definitionAr.withHarakat);
      for (const word of rule.examples) {
        add(word.withHarakat);
      }
    }

    for (const branch of lesson.khulasah.branches) {
      add(branch.exampleAr.withHarakat);
    }

    for (const exercise of lesson.exercises) {
      if (exercise.type === "extract") {
        for (const item of exercise.items) {
          add(item.sentenceAr.withHarakat);
        }
      } else if (exercise.type === "tile-builder") {
        for (const item of exercise.items) {
          add(item.modelAnswerAr.withHarakat);
        }
      }
    }
  }

  for (const s of EXTRA_LAB_SENTENCES) {
    add(s);
  }

  return Array.from(unique);
}

async function normalizeExistingMp3s(): Promise<void> {
  const files = fs
    .readdirSync(AUDIO_DIR)
    .filter((f) => f.endsWith(".mp3") && !f.endsWith(".tmp.mp3"));

  let normalized = 0;
  for (const file of files) {
    const full = path.join(AUDIO_DIR, file);
    if (fs.statSync(full).size <= 500) continue;
    const { stdout } = await execFileAsync("file", [full]);
    if (stdout.includes("44.1 kHz") && stdout.includes("128 kbps") && stdout.includes("layer III")) {
      continue;
    }
    const tmp = `${full}.tmp.mp3`;
    await execFileAsync("ffmpeg", [
      "-y",
      "-i",
      full,
      "-ac",
      "1",
      "-ar",
      "44100",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "128k",
      tmp,
    ]);
    fs.renameSync(tmp, full);
    normalized++;
  }
  console.log(`Standardized ${normalized} existing MP3 files to 44.1 kHz 128 kbps mono MPEG-1 Layer III.`);
}

async function generateOne(text: string, attempt = 1): Promise<string | null> {
  try {
    const res = await fetch(TTS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }
    const data = (await res.json()) as { url?: string };
    if (!data.url) throw new Error("Missing url in /api/tts response");
    return data.url.replace(/^\/+/, "");
  } catch (err) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      return generateOne(text, attempt + 1);
    }
    console.error(`Failed "${text.slice(0, 35)}":`, err instanceof Error ? err.message : err);
    return null;
  }
}

function writeManifests(allTexts: string[]): number {
  const verified: Record<string, string> = {};
  for (const text of allTexts) {
    const fname = getFilename(text);
    const full = path.join(AUDIO_DIR, fname);
    if (fs.existsSync(full) && fs.statSync(full).size > 500) {
      verified[text] = `audio/${fname}`;
    }
  }

  fs.writeFileSync(
    MANIFEST_JSON_PATH,
    JSON.stringify(
      Object.fromEntries(Object.entries(verified).map(([k, v]) => [k, `/${v}`])),
      null,
      2
    ),
    "utf8"
  );

  const tsLines = [
    `// Auto-generated static manifest for all ${Object.keys(verified).length} verified on-disk Arabic MP3 files (44.1 kHz, 128 kbps mono).`,
    `export const AUDIO_MANIFEST: Record<string, string> = {`,
    ...Object.entries(verified).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`),
    `};`,
    ``,
  ];
  fs.writeFileSync(MANIFEST_TS_PATH, tsLines.join("\n"), "utf8");
  return Object.keys(verified).length;
}

async function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  await normalizeExistingMp3s();

  const allTexts = collectAllTexts();
  const missing = allTexts.filter((t) => {
    const full = path.join(AUDIO_DIR, getFilename(t));
    return !fs.existsSync(full) || fs.statSync(full).size <= 500;
  });

  console.log(
    `Total unique Arabic audio clips: ${allTexts.length} (${allTexts.length - missing.length} ready, ${missing.length} to generate)`
  );

  let nextIdx = 0;
  let done = 0;
  let failed = 0;
  const CONCURRENCY = 6;

  const worker = async () => {
    while (nextIdx < missing.length) {
      const myIdx = nextIdx++;
      const text = missing[myIdx];
      const rel = await generateOne(text);
      if (rel) {
        done++;
      } else {
        failed++;
      }
      if ((done + failed) % 20 === 0 || done + failed === missing.length) {
        const count = writeManifests(allTexts);
        console.log(
          `Progress: ${done + failed}/${missing.length} processed (${done} OK, ${failed} fail) -> manifest verified: ${count}/${allTexts.length}`
        );
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, missing.length)) }, () => worker()));

  const finalCount = writeManifests(allTexts);
  console.log(`ALL DONE! Verified uniform MP3 clips: ${finalCount}/${allTexts.length}`);
  if (finalCount < allTexts.length) {
    process.exitCode = 1;
  }
}

main();
