/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
// Free browser Web Speech TTS + STT + syllable lip-sync envelope adapted from
// khanhlx6/aituber-onair (demo/mesh-avatar-chat/src/lib/webSpeechVoice.ts,
// useSpeechEnvelope.ts, and useSpeechInput.ts).

import type { AppLanguage } from './i18n.ts';

export const SPEECH_LANG: Record<AppLanguage, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  ja: 'ja-JP',
};

const PREFERRED_VOICES: Record<AppLanguage, RegExp[]> = {
  vi: [
    /hoai\s?my/i,
    /google/i,
    /nam\s?minh/i,
    /\ban\b/i,
    /linh/i,
  ],
  en: [
    /aria/i,
    /google/i,
    /jenny/i,
    /samantha/i,
    /zira/i,
  ],
  ja: [
    /nanami/i,
    /google/i,
    /ayumi/i,
    /sayaka/i,
    /o-?ren/i,
    /kyoko/i,
    /haruka/i,
  ],
};

function getSpeechSynthesisVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || typeof speechSynthesis === 'undefined') {
    return Promise.resolve([]);
  }
  const existing = speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener('voiceschanged', finish);
    window.setTimeout(finish, 1200);
  });
}

export async function pickBestVoice(lang: AppLanguage): Promise<SpeechSynthesisVoice | undefined> {
  const all = await getSpeechSynthesisVoices();
  const matching = all.filter((voice) =>
    voice.lang.toLowerCase().replace('_', '-').startsWith(lang),
  );
  for (const pattern of PREFERRED_VOICES[lang]) {
    const found = matching.find((v) => pattern.test(v.name));
    if (found) return found;
  }
  return matching[0];
}

function toSpokenText(text: string): string {
  return text
    .replace(/^\s*\[[a-z]+\]\s*/i, '')
    .replace(/[*_`#>~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isWebSpeechTtsAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Plays partner replies via the browser Web Speech API while generating a
 * syllable-like loudness envelope (0..1) and FFT-like spectrum array for both
 * the partner mesh avatar's mouth and the top voice ruler.
 */
export class FreeVoiceSpeaker {
  private seq = 0;
  private active = false;
  private startedAt = 0;
  private lastText = '';
  private lastLang: AppLanguage = 'vi';
  private volume = 1;
  private rate = 1.05;
  private spectrum = new Uint8Array(64);
  private onStateChange?: (speaking: boolean) => void;

  constructor(onStateChange?: (speaking: boolean) => void) {
    this.onStateChange = onStateChange;
  }

  public setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
  }

  public setRate(r: number): void {
    this.rate = Math.min(1.8, Math.max(0.6, r));
  }

  public getLastMessage(): { text: string; lang: AppLanguage } | null {
    return this.lastText ? { text: this.lastText, lang: this.lastLang } : null;
  }

  public isSpeaking(): boolean {
    return this.active;
  }

  /** Returns normalized lip-sync level (0..1) driven by a synthetic syllable envelope. */
  public getLevel(nowMs = performance.now()): number {
    if (!this.active) return 0;
    const t = Math.max(0, (nowMs - this.startedAt) / 1000);
    const syllable = Math.floor(t * 6.5);
    const phase = (t * 6.5) % 1;
    const loud = Math.abs(Math.sin(syllable * 12.9898) * 43758.5453) % 1;
    const pause = t % 1.65 > 1.38 ? 0 : 1;
    return Math.sin(phase * Math.PI) * (0.35 + loud * 0.65) * pause;
  }

  /** Produces a 64-bin spectrum for RulerCanvas matching the syllable envelope. */
  public getSpectrum(nowMs = performance.now()): Uint8Array {
    const level = this.getLevel(nowMs);
    if (level <= 0.01) {
      this.spectrum.fill(0);
      return this.spectrum;
    }
    const t = nowMs * 0.01;
    for (let i = 0; i < this.spectrum.length; i++) {
      const shape = Math.sin((i / this.spectrum.length) * Math.PI);
      const ripple = 0.65 + 0.35 * Math.sin(t + i * 0.55);
      this.spectrum[i] = Math.min(255, Math.round(level * shape * ripple * 220));
    }
    return this.spectrum;
  }

  public stop(): void {
    this.seq += 1;
    this.active = false;
    this.spectrum.fill(0);
    this.onStateChange?.(false);
    if (isWebSpeechTtsAvailable()) {
      try {
        speechSynthesis.cancel();
      } catch {
        // Ignore.
      }
    }
  }

  public async replay(): Promise<void> {
    if (!this.lastText) return;
    await this.speak(this.lastText, this.lastLang);
  }

  public async speak(text: string, lang: AppLanguage): Promise<void> {
    const spoken = toSpokenText(text);
    if (!spoken) return;
    this.lastText = spoken;
    this.lastLang = lang;
    this.stop();

    if (!isWebSpeechTtsAvailable()) return;

    const mySeq = this.seq;
    const voice = await pickBestVoice(lang);
    if (mySeq !== this.seq) return;

    this.active = true;
    this.startedAt = performance.now();
    this.onStateChange?.(true);

    // Fallback timeout so browsers that swallow `onend` never trap the mouth open
    const maxMs = Math.max(3500, Math.min(35000, 3500 + spoken.length * 260));
    let timer = 0;

    try {
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve();
        };

        timer = window.setTimeout(() => {
          if (mySeq === this.seq) {
            try {
              speechSynthesis.cancel();
            } catch {
              // Ignore.
            }
          }
          finish();
        }, maxMs);

        const utterance = new SpeechSynthesisUtterance(spoken);
        utterance.lang = SPEECH_LANG[lang];
        if (voice) utterance.voice = voice;
        utterance.volume = this.volume;
        utterance.rate = this.rate;
        utterance.pitch = 1.04;
        utterance.onend = finish;
        utterance.onerror = finish;

        try {
          speechSynthesis.resume();
        } catch {
          // Ignore.
        }
        speechSynthesis.speak(utterance);
      });
    } finally {
      window.clearTimeout(timer);
      if (mySeq === this.seq) {
        this.active = false;
        this.spectrum.fill(0);
        this.onStateChange?.(false);
      }
    }
  }
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

/**
 * Continuous browser Web Speech STT session for hands-free conversation
 * in Vietnamese, Japanese, or English with automatic restart.
 */
export class FreeSpeechRecognizer {
  private recognition: SpeechRecognitionLike | null = null;
  private wantListening = false;
  private lang: AppLanguage = 'vi';
  private restartTimer = 0;
  private onInterim: (text: string) => void;
  private onFinal: (text: string) => void;
  private onState: (listening: boolean, error?: string) => void;

  constructor(callbacks: {
    onInterim: (text: string) => void;
    onFinal: (text: string) => void;
    onState: (listening: boolean, error?: string) => void;
  }) {
    this.onInterim = callbacks.onInterim;
    this.onFinal = callbacks.onFinal;
    this.onState = callbacks.onState;
  }

  public isListening(): boolean {
    return this.wantListening;
  }

  public setLanguage(lang: AppLanguage): void {
    this.lang = lang;
    if (this.wantListening) {
      this.stop();
      this.start(lang);
    }
  }

  public start(lang: AppLanguage): boolean {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      this.onState(false, 'unsupported');
      return false;
    }
    this.lang = lang;
    this.wantListening = true;
    this.launch();
    return true;
  }

  private launch(): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || !this.wantListening) return;

    this.teardownInstance();
    const rec = new Ctor();
    rec.lang = SPEECH_LANG[this.lang];
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const phrase = res?.[0]?.transcript || '';
        if (res.isFinal) {
          finalText += phrase;
        } else {
          interim += phrase;
        }
      }
      if (interim.trim()) this.onInterim(interim.trim());
      if (finalText.trim()) {
        this.onInterim('');
        this.onFinal(finalText.trim());
      }
    };

    rec.onerror = (event) => {
      const code = event?.error || '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        this.wantListening = false;
        this.teardownInstance();
        this.onState(false, 'blocked');
        return;
      }
      if (code === 'no-speech' || code === 'aborted') {
        return;
      }
      this.onState(this.wantListening, code);
    };

    rec.onend = () => {
      if (!this.wantListening) {
        this.onState(false);
        return;
      }
      window.clearTimeout(this.restartTimer);
      this.restartTimer = window.setTimeout(() => {
        if (this.wantListening) this.launch();
      }, 280);
    };

    this.recognition = rec;
    try {
      rec.start();
      this.onState(true);
    } catch {
      this.onState(false, 'start-failed');
    }
  }

  private teardownInstance(): void {
    const rec = this.recognition;
    this.recognition = null;
    if (!rec) return;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.stop();
    } catch {
      // Ignore.
    }
  }

  public stop(): void {
    this.wantListening = false;
    window.clearTimeout(this.restartTimer);
    this.teardownInstance();
    this.onInterim('');
    this.onState(false);
  }
}
