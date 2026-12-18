/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
// Free, zero-API-key AI client adapted from khanhlx6/aituber-onair
// (demo/mesh-avatar-chat/src/lib/freeAi.ts & useGeminiNano.ts).
// Prefers Chrome's built-in on-device Gemini Nano when available, then falls
// back to the anonymous Pollinations text endpoint directly from the browser.

import type { LiveExpression } from 'mesh-avatar';
import type { TranscriptEntry } from './captions.js';
import type { AppLanguage } from './i18n.ts';
import type { FocusId } from './voices.js';

export const FREE_AI_ENDPOINT = 'https://text.pollinations.ai';
export const FREE_AI_MODEL = 'openai-fast';
export const FREE_AI_TIMEOUT_MS = 30_000;
export const FREE_AI_LABEL = 'Free AI (Gemini Nano / Pollinations)';

export type FreeAiEngineKind = 'gemini-nano' | 'pollinations' | 'local';

export type PartnerEmotion =
  | 'happy'
  | 'sad'
  | 'angry'
  | 'surprised'
  | 'relaxed'
  | 'neutral';

export interface FreeAiTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface FreeAiReply {
  text: string;
  emotion: PartnerEmotion;
  expression: LiveExpression;
  engine: FreeAiEngineKind;
}

interface LanguageModelSession {
  prompt(input: string, options?: { signal?: AbortSignal }): Promise<string>;
  destroy(): void;
}

interface LanguageModelAPI {
  availability(options?: Record<string, unknown>): Promise<string>;
  create(options?: Record<string, unknown>): Promise<LanguageModelSession>;
}

const EMOTION_TO_EXPRESSION: Record<PartnerEmotion, LiveExpression> = {
  happy: 'smile',
  sad: 'sad',
  angry: 'angry',
  surprised: 'surprise',
  relaxed: 'halfLidded',
  neutral: 'neutral',
};

const NANO_SUPPORTED_LANGUAGES = ['de', 'en', 'es', 'fr', 'ja'];

function getLanguageModelApi(): LanguageModelAPI | undefined {
  return (globalThis as Record<string, unknown>).LanguageModel as
    | LanguageModelAPI
    | undefined;
}

export function emotionToExpression(emotion?: string): LiveExpression {
  const key = (emotion || '').toLowerCase() as PartnerEmotion;
  return EMOTION_TO_EXPRESSION[key] ?? 'neutral';
}

export function parseEmotionTaggedReply(raw: string): {
  text: string;
  emotion: PartnerEmotion;
  expression: LiveExpression;
} {
  const cleaned = raw.trim();
  const match = cleaned.match(
    /^\s*\[(happy|sad|angry|surprised|relaxed|neutral)\]\s*/i,
  );
  const emotion = (match?.[1]?.toLowerCase() as PartnerEmotion) || 'neutral';
  const text = (match ? cleaned.slice(match[0].length) : cleaned).trim();
  return {
    text: text || cleaned,
    emotion,
    expression: EMOTION_TO_EXPRESSION[emotion],
  };
}

export function buildPartnerSystemPrompt(
  focus: FocusId,
  language: AppLanguage,
  hasScreen: boolean,
): string {
  const focusNote: Record<FocusId, Record<AppLanguage, string>> = {
    design: {
      vi: 'Tập trung góp ý bố cục, màu sắc, kiểu chữ và trải nghiệm người dùng.',
      ja: 'レイアウト、配色、タイポグラフィ、UXを中心にフィードバックしてください。',
      en: 'Focus on layout, visual hierarchy, color, typography, and UX.',
    },
    slides: {
      vi: 'Tập trung góp ý cấu trúc bài trình bày, độ súc tích và cách kể chuyện.',
      ja: '構成、簡潔さ、ストーリーテリングを中心にフィードバックしてください。',
      en: 'Focus on slide structure, clarity, conciseness, and storytelling.',
    },
    brainstorm: {
      vi: 'Tập trung gợi mở ý tưởng mới, đặt câu hỏi ngắn và mở rộng góc nhìn.',
      ja: '新しいアイデアの提案、短い問いかけ、視点の拡張を行ってください。',
      en: 'Focus on sparking ideas, asking concise questions, and exploring angles.',
    },
  };

  const screenNote: Record<AppLanguage, string> = {
    vi: hasScreen
      ? 'Người dùng đang chia sẻ màn hình trong phòng làm việc.'
      : 'Người dùng đang trò chuyện bằng giọng nói hoặc văn bản.',
    ja: hasScreen
      ? 'ユーザーは画面を共有しながら作業しています。'
      : 'ユーザーは音声またはテキストで会話しています。',
    en: hasScreen
      ? 'The user is sharing their workspace screen.'
      : 'The user is chatting via voice or text.',
  };

  if (language === 'ja') {
    return [
      'あなたは親しみやすく的確なコワーキングパートナー「ミコ」です。',
      '必ず日本語で、1〜3文の自然な話し言葉で簡潔に返答してください。',
      '返答の先頭に必ず感情タグ [happy] [sad] [angry] [surprised] [relaxed] [neutral] のどれかを1つだけ付けてください。',
      'Markdownや箇条書き記号は使わないでください。',
      focusNote[focus].ja,
      screenNote.ja,
    ].join(' ');
  }

  if (language === 'en') {
    return [
      'You are Miko, a friendly and sharp co-working partner.',
      'Always reply in English in 1 to 3 concise, natural spoken sentences.',
      'Start every reply with exactly one emotion tag: [happy], [sad], [angry], [surprised], [relaxed], or [neutral].',
      'Do not use markdown or bullet points.',
      focusNote[focus].en,
      screenNote.en,
    ].join(' ');
  }

  return [
    'Bạn là Miko, đối tác đồng hành làm việc thân thiện và tinh tế.',
    'Luôn trả lời bằng tiếng Việt tự nhiên, ngắn gọn từ 1 đến 3 câu như đang trò chuyện trực tiếp.',
    'Bắt đầu mỗi câu trả lời bằng đúng một thẻ cảm xúc: [happy], [sad], [angry], [surprised], [relaxed] hoặc [neutral].',
    'Không dùng ký hiệu Markdown hay dấu đầu dòng.',
    focusNote[focus].vi,
    screenNote.vi,
  ].join(' ');
}

export async function isGeminiNanoReady(): Promise<boolean> {
  const api = getLanguageModelApi();
  if (!api || typeof api.availability !== 'function') return false;
  try {
    const state = await api.availability();
    return state === 'available' || state === 'readily';
  } catch {
    return false;
  }
}

async function completeWithGeminiNano(
  system: string,
  prompt: string,
  language: AppLanguage,
): Promise<string> {
  const api = getLanguageModelApi();
  if (!api) throw new Error('Gemini Nano unavailable');
  const langCodes = NANO_SUPPORTED_LANGUAGES.includes(language)
    ? [language, 'en']
    : ['en', 'ja'];
  const session = await api.create({
    initialPrompts: [{ role: 'system', content: system }],
    expectedInputs: [{ type: 'text', languages: langCodes }],
    expectedOutputs: [{ type: 'text', languages: langCodes }],
  });
  try {
    const out = await session.prompt(prompt, {
      signal: AbortSignal.timeout(FREE_AI_TIMEOUT_MS),
    });
    const text = String(out || '').trim();
    if (!text) throw new Error('Gemini Nano returned empty text');
    return text;
  } finally {
    try {
      session.destroy();
    } catch {
      // Ignore destroy error.
    }
  }
}

function sanitizePollinationsError(status: number, body: string): Error {
  const lower = body.toLowerCase();
  if (status === 402 || status === 429 || lower.includes('free limit reached')) {
    const secMatch = body.match(/wait\s+(\d+)\s*sec/i);
    const waitSec = secMatch ? Number(secMatch[1]) : 30;
    const err = new Error(`RATE_LIMIT:${waitSec}`);
    return err;
  }
  return new Error(`free AI HTTP ${status}`);
}

/**
 * Pollinations free text completion directly adapted from
 * khanhlx6/aituber-onair/demo/mesh-avatar-chat/src/lib/freeAi.ts.
 * Flattens newlines in the GET path (since Pollinations returns 404 on %0A)
 * and falls back to POST { messages } if GET rejects.
 */
export async function freeAiComplete(
  system: string,
  prompt: string,
  signal?: AbortSignal,
): Promise<string> {
  const singleLinePrompt = prompt.replace(/\r?\n+/g, ' | ').trim().slice(0, 1800);
  const url =
    `${FREE_AI_ENDPOINT}/${encodeURIComponent(singleLinePrompt)}` +
    `?model=${FREE_AI_MODEL}&system=${encodeURIComponent(system)}`;

  const timeoutSignal = signal
    ? AbortSignal.any([signal, AbortSignal.timeout(FREE_AI_TIMEOUT_MS)])
    : AbortSignal.timeout(FREE_AI_TIMEOUT_MS);

  const res = await fetch(url, {
    method: 'GET',
    signal: timeoutSignal,
  });

  if (res.ok) {
    const text = (await res.text()).trim();
    if (!text) throw new Error('free AI returned nothing');
    return text;
  }

  const errBody = await res.text().catch(() => '');
  if (res.status === 402 || res.status === 429 || /free limit/i.test(errBody)) {
    throw sanitizePollinationsError(res.status, errBody);
  }

  // Fallback to POST without hardcoded model alias when GET path fails (e.g. long prompts)
  const postRes = await fetch(`${FREE_AI_ENDPOINT}/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: timeoutSignal,
    body: JSON.stringify({
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt.slice(0, 4000) },
      ],
    }),
  });
  const postBody = (await postRes.text().catch(() => '')).trim();
  if (!postRes.ok) {
    throw sanitizePollinationsError(postRes.status, postBody);
  }
  if (!postBody) throw new Error('free AI returned nothing');
  return postBody;
}

export function buildGreetingLine(language: AppLanguage, focus: FocusId): FreeAiReply {
  const lines: Record<AppLanguage, Record<FocusId, string>> = {
    vi: {
      design: 'Chào bạn! Mình là Miko. Bạn đang chỉnh bố cục hay màu sắc nào hôm nay, kể mình nghe nhé!',
      slides: 'Chào bạn! Mình là Miko. Hãy nói về slide bạn đang làm, mình sẽ góp ý cấu trúc và câu chữ.',
      brainstorm: 'Chào bạn! Mình là Miko. Hôm nay chúng ta cùng nghĩ ý tưởng gì nào?',
    },
    ja: {
      design: 'こんにちは！ミコです。今日はどのデザインやレイアウトを見ていきましょうか？',
      slides: 'こんにちは！ミコです。作っているスライドの相談、なんでも話してくださいね。',
      brainstorm: 'こんにちは！ミコです。今日はどんなアイデアを一緒に広げましょうか？',
    },
    en: {
      design: "Hi! I'm Miko. Tell me what layout or interface you're working on today.",
      slides: "Hi! I'm Miko. Share your slide topic and we can sharpen the structure together.",
      brainstorm: "Hi! I'm Miko. What idea would you like to bounce around today?",
    },
  };
  return {
    text: lines[language][focus],
    emotion: 'happy',
    expression: 'smile',
    engine: 'local',
  };
}

export async function freeAiChatReply(params: {
  system: string;
  history: FreeAiTurn[];
  input: string;
  language: AppLanguage;
  signal?: AbortSignal;
}): Promise<FreeAiReply> {
  const { system, history, input, language, signal } = params;
  const turns = history
    .slice(-6)
    .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text}`)
    .join(' | ');
  const prompt = turns
    ? `${turns} | User: ${input} | Assistant:`
    : `User: ${input} | Assistant:`;

  // 1. Prefer Chrome built-in Gemini Nano (100% free, local, zero latency)
  if (await isGeminiNanoReady()) {
    try {
      const raw = await completeWithGeminiNano(system, prompt, language);
      const parsed = parseEmotionTaggedReply(raw);
      return { ...parsed, engine: 'gemini-nano' };
    } catch {
      // Fall through to Pollinations free API.
    }
  }

  // 2. Call Pollinations anonymous free text API
  const raw = await freeAiComplete(system, prompt, signal);
  const parsed = parseEmotionTaggedReply(raw);
  return { ...parsed, engine: 'pollinations' };
}

function buildLocalFallbackTakeaways(
  transcript: TranscriptEntry[],
  language: AppLanguage,
): string[] {
  const userLines = transcript
    .filter((entry) => entry.speaker === 'you' && entry.text.trim().length > 0)
    .map((entry) => entry.text.trim());
  const partnerLines = transcript
    .filter((entry) => entry.speaker === 'gemini' && entry.text.trim().length > 0)
    .map((entry) => entry.text.trim());

  const items: string[] = [];
  if (userLines.length > 0) {
    const label =
      language === 'ja'
        ? '主な話題'
        : language === 'en'
          ? 'Topics discussed'
          : 'Chủ đề đã trao đổi';
    items.push(`${label}: ${userLines.slice(0, 3).join(' · ')}`);
  }
  const latestSuggestions = partnerLines.slice(-3);
  for (const s of latestSuggestions) {
    if (items.length >= 5) break;
    items.push(s.length > 180 ? `${s.slice(0, 177)}…` : s);
  }
  return items;
}

export async function generateFreeRecap(params: {
  focus: FocusId;
  language: AppLanguage;
  transcript: TranscriptEntry[];
  signal?: AbortSignal;
}): Promise<string[]> {
  const { focus, language, transcript, signal } = params;
  if (transcript.length === 0) return [];

  const compact = transcript
    .slice(-16)
    .map((t) => `${t.speaker === 'you' ? 'User' : 'Miko'}: ${t.text.trim()}`)
    .join(' | ')
    .slice(0, 1600);

  const system =
    language === 'ja'
      ? `コワーキングのまとめ役です(${focus})。会話から重要なポイントを3〜5個の短い文にまとめ、改行(|)で区切って出力してください。記号は使わないでください。`
      : language === 'en'
        ? `You summarize co-working sessions (${focus}). Output 3 to 5 concise key takeaways separated by " | ". No bullets or markdown.`
        : `Bạn tóm tắt phiên làm việc (${focus}). Xuất ra 3 đến 5 ý chính ngắn gọn bằng tiếng Việt, phân tách bằng dấu " | ". Không dùng markdown hay dấu đầu dòng.`;

  try {
    let raw = '';
    if (await isGeminiNanoReady()) {
      raw = await completeWithGeminiNano(system, compact, language);
    } else {
      raw = await freeAiComplete(system, compact, signal);
    }
    const bullets = raw
      .split(/\s*\|\s*|\r?\n+/)
      .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter((line) => line.length >= 4 && !line.startsWith('http'))
      .slice(0, 5);
    if (bullets.length > 0) return bullets;
  } catch {
    // Fall through to deterministic transcript summary so recap never fails.
  }

  return buildLocalFallbackTakeaways(transcript, language);
}
