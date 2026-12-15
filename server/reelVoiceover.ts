import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

export type StudioVoiceId = 'kore' | 'charon';

export interface ReelVoiceSceneScript {
  sceneIndex: number;
  id: string;
  spokenText: string;
}

/**
 * Pronunciation-tuned, unhurried studio scripts matching each 8-second scene
 * of the Codex Solutions and Technologies corporate profile film.
 */
export const REEL_VOICE_SCRIPTS: ReelVoiceSceneScript[] = [
  {
    sceneIndex: 0,
    id: 'vision',
    spokenText:
      'Welcome to Codex Solutions and Technologies, where precision engineering builds digital systems made to scale.',
  },
  {
    sceneIndex: 1,
    id: 'capabilities',
    spokenText:
      'From custom websites and Android apps to AI automation and cloud platforms, we deliver eight complete technology services.',
  },
  {
    sceneIndex: 2,
    id: 'craft',
    spokenText:
      'Every product is built for fast performance, secure cloud architecture, smooth payments, and an effortless mobile experience.',
  },
  {
    sceneIndex: 3,
    id: 'global',
    spokenText:
      'From our headquarters in Kanchipuram, Tamil Nadu, our engineering team delivers production software across ten global markets.',
  },
  {
    sceneIndex: 4,
    id: 'trust',
    spokenText:
      'Officially M.S.M.E. registered and Startup T.N. recognized, Codex pairs verified enterprise trust with industry-ready technical training.',
  },
  {
    sceneIndex: 5,
    id: 'action',
    spokenText:
      'Ready to launch your next website, mobile app, or digital platform? Partner with Codex Solutions and Technologies today.',
  },
];

const VOICE_PROFILES: Record<
  StudioVoiceId,
  { voiceName: 'Kore' | 'Charon'; style: string }
> = {
  kore: {
    voiceName: 'Kore',
    style:
      'Warm, articulate, crystal-clear corporate brand narrator. Speak naturally at a calm, unhurried pace with crisp English diction so business customers understand every word effortlessly.',
  },
  charon: {
    voiceName: 'Charon',
    style:
      'Confident, warm, authoritative executive documentary narrator. Speak smoothly at a steady, clear broadcast pace with clean pauses and natural human phrasing.',
  },
};

// Module-scope singleton client configured with apiVersion: "v1beta"
// (required for speechMetadata and speechConfig on @google/genai >= 3.x).
let cachedTtsClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getTtsClient(): GoogleGenAI {
  const apiKey = (
    process.env.CODEX_GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();
  if (!apiKey) {
    throw new Error(
      'Voiceover API key is not configured yet. Please add CODEX_GEMINI_API_KEY (or link GEMINI_API_KEY) in Settings > Secrets.'
    );
  }
  if (!cachedTtsClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsClient;
}

const wavMemoryCache = new Map<string, Buffer>();
const inflightGenerations = new Map<string, Promise<Buffer>>();

export function parseStudioVoiceId(raw: unknown): StudioVoiceId {
  const normalized = String(raw || '').trim().toLowerCase();
  if (normalized === 'charon' || normalized === 'male') return 'charon';
  return 'kore';
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (/limit:\s*0|free_tier|billing|quota.*exceeded/i.test(msg)) {
    return false;
  }
  const status = (err as { status?: number })?.status;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return /ECONNRESET|ETIMEDOUT|UNAVAILABLE|DEADLINE_EXCEEDED|503|502|500/i.test(msg);
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateSceneWav(
  sceneIndex: number,
  voiceId: StudioVoiceId
): Promise<Buffer> {
  const script = REEL_VOICE_SCRIPTS[sceneIndex];
  if (!script) {
    throw new Error(`Invalid scene index: ${sceneIndex}`);
  }

  const profile = VOICE_PROFILES[voiceId];
  const ttsAi = getTtsClient();

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: script.spokenText,
                speechMetadata: {
                  style: profile.style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: profile.voiceName,
              },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find(
        (part) => typeof part?.inlineData?.data === 'string' && part.inlineData.data.length > 0
      );
      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        throw new Error('Studio voiceover service returned no audio data.');
      }

      // Unary Gemini 3.8 TTS returns a complete 24kHz mono 16-bit RIFF WAV file directly.
      const wavBuffer = Buffer.from(base64Audio, 'base64');
      if (wavBuffer.length <= 44) {
        throw new Error('Generated studio voiceover audio was empty.');
      }

      return wavBuffer;
    } catch (err) {
      lastErr = err;
      if (attempt < 2 && isRetryableError(err)) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      break;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error('Unable to generate studio voiceover audio.');
}

const DISK_CACHE_DIR = path.join(os.tmpdir(), 'codex-reel-voiceover-v1');

function getDiskCachePath(voiceId: StudioVoiceId, sceneIndex: number): string {
  return path.join(DISK_CACHE_DIR, `${voiceId}_scene_${sceneIndex}.wav`);
}

function readDiskCache(voiceId: StudioVoiceId, sceneIndex: number): Buffer | null {
  try {
    const filePath = getDiskCachePath(voiceId, sceneIndex);
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    return buf.length > 44 ? buf : null;
  } catch {
    return null;
  }
}

function writeDiskCache(
  voiceId: StudioVoiceId,
  sceneIndex: number,
  buf: Buffer
): void {
  try {
    fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    fs.writeFileSync(getDiskCachePath(voiceId, sceneIndex), buf);
  } catch {
    // Non-fatal in read-only serverless environments
  }
}

export async function getOrGenerateReelVoiceoverWav(
  sceneIndex: number,
  voiceId: StudioVoiceId
): Promise<Buffer> {
  const cacheKey = `${voiceId}:${sceneIndex}`;
  const cached = wavMemoryCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const diskCached = readDiskCache(voiceId, sceneIndex);
  if (diskCached) {
    wavMemoryCache.set(cacheKey, diskCached);
    return diskCached;
  }

  const inflight = inflightGenerations.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const task = generateSceneWav(sceneIndex, voiceId)
    .then((buf) => {
      wavMemoryCache.set(cacheKey, buf);
      writeDiskCache(voiceId, sceneIndex, buf);
      return buf;
    })
    .finally(() => {
      inflightGenerations.delete(cacheKey);
    });

  inflightGenerations.set(cacheKey, task);
  return task;
}
