/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
// Compact 360x200 floating Mini PiP HUD (used inside Document PiP portal and ?qa=pip-hud).

import React from 'react';
import type { CaptionAnnouncement, CaptionRow } from '../lib/captions.js';
import type { TranslationCatalog } from '../lib/i18n.ts';
import { formatClock } from '../lib/recapMarkdown.js';
import { MicIcon, MicOffIcon, PinIcon } from './Icons.tsx';
import { RollingCaptions } from './RollingCaptions.tsx';
import { MiniRulerCanvas } from './RulerCanvas.tsx';

export interface PipHudProps {
  t?: TranslationCatalog;
  activeSpeaker: 'gemini' | 'you' | 'quiet';
  elapsedSec: number;
  rows: CaptionRow[];
  announcements: CaptionAnnouncement[];
  muted: boolean;
  hasScreen: boolean;
  hasLiveError?: boolean;
  onToggleMute: () => void;
  onPinFrame: () => void;
  onReconnect?: () => void;
  onEnd: () => void;
  getActiveSpectrum?: () => Uint8Array | null;
  activeSampleRate?: number;
  qaMiniLevels?: number[] | null;
}

export function PipHud({
  t,
  activeSpeaker,
  elapsedSec,
  rows,
  announcements,
  muted,
  hasScreen,
  hasLiveError = false,
  onToggleMute,
  onPinFrame,
  onReconnect,
  onEnd,
  getActiveSpectrum,
  activeSampleRate = 24000,
  qaMiniLevels = null,
}: PipHudProps) {
  const speakerText = hasLiveError
    ? (t?.disconnected ?? 'Disconnected')
    : activeSpeaker === 'gemini'
      ? (t?.gemini ?? 'Gemini')
      : activeSpeaker === 'you'
        ? (t?.you ?? 'You')
        : (t?.ready ?? 'Ready');
  const speakerClass = hasLiveError
    ? 'pip-speaker--error'
    : activeSpeaker === 'gemini'
      ? 'pip-speaker--gemini'
      : activeSpeaker === 'you'
        ? 'pip-speaker--you'
        : 'pip-speaker--quiet';

  const muteLabel = muted ? (t?.unmute ?? 'Unmute') : (t?.mute ?? 'Mute');

  return (
    <div className="pip-hud">
      <header className="pip-topbar">
        <div className="pip-speaker-group">
          {!hasLiveError && (
            <MiniRulerCanvas
              speaker={activeSpeaker}
              getSpectrum={getActiveSpectrum}
              sampleRate={activeSampleRate}
              qaLevels={qaMiniLevels}
            />
          )}
          <span className={`pip-speaker-name ${speakerClass}`}>{speakerText}</span>
        </div>
        <span className="pip-clock">{formatClock(elapsedSec)}</span>
      </header>

      <div className="pip-divider" />

      <div className="pip-captions-wrap">
        <RollingCaptions
          rows={rows}
          announcements={announcements}
          density="compact"
          youLabel={t?.you ?? 'You'}
          geminiLabel={t?.gemini ?? 'Gemini'}
          emptyText={t?.captionsPlaceholder ?? 'Captions appear here.'}
        />
      </div>

      <div className="pip-divider" />

      <footer className="pip-controls">
        <div className="pip-icon-actions">
          <button
            type="button"
            className={`pip-icon-btn ${muted ? 'pip-icon-btn--pressed' : ''}`}
            aria-pressed={muted}
            aria-label={muteLabel}
            title={muteLabel}
            onClick={onToggleMute}
          >
            {muted ? <MicOffIcon size={16} /> : <MicIcon size={16} />}
          </button>

          {hasScreen && (
            <button
              type="button"
              className="pip-icon-btn"
              aria-label={t?.saveSnapshot ?? 'Save snapshot'}
              title={t?.saveSnapshotTitle ?? 'Save screen snapshot + captions to your session recap'}
              onClick={onPinFrame}
            >
              <PinIcon size={16} />
            </button>
          )}
        </div>

        <div className="pip-right-actions">
          {hasLiveError && onReconnect && (
            <button type="button" className="btn-secondary pip-reconnect-btn" onClick={onReconnect}>
              {t?.reconnect ?? 'Reconnect'}
            </button>
          )}
          <button type="button" className="btn-primary pip-end-btn" onClick={onEnd}>
            {t?.end ?? 'End'}
          </button>
        </div>
      </footer>
    </div>
  );
}
