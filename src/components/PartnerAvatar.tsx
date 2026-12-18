/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
// Second WebGL Mesh Avatar dedicated to the AI conversation partner (defaults to
// miko-qipao.mavatar from khanhlx6/aituber-onair). Automatically animates facial
// expressions from emotion tags and lip-syncs with the free Web Speech envelope.

import {
  LIVE_EXPRESSIONS,
  loadMeshAvatar,
  type LightingSettings,
  type LiveExpression,
  type MeshAvatar,
} from 'mesh-avatar';
import React, { useEffect, useRef, useState, type DragEvent } from 'react';
import { runAvatarLoop } from '../avatar/media.ts';
import { resolveAvatarBgColor } from '../avatar/settings.ts';
import type { TranslationCatalog } from '../lib/i18n.ts';
import { CropMarks } from './CropMarks.tsx';
import { ReplayIcon, StopIcon, UploadIcon } from './Icons.tsx';

export const PARTNER_QIPAO_URL = '/miko-qipao.mavatar';
export const PARTNER_CLASSIC_URL = '/miko.mavatar';
const MIKO_TERMS_URL = 'https://miko.aituberonair.com/#terms';
const MAX_AVATAR_BYTES = 128 * 1024 * 1024;

export type PartnerAvatarSource =
  | { kind: 'qipao' }
  | { kind: 'classic' }
  | { kind: 'file'; file: File };

export interface PartnerAvatarProps {
  t: TranslationCatalog;
  source: PartnerAvatarSource;
  onSourceChange: (source: PartnerAvatarSource) => void;
  lighting: LightingSettings;
  background: string;
  fit: 'contain' | 'cover';
  expression: LiveExpression;
  onExpressionChange?: (expr: LiveExpression) => void;
  speaking: boolean;
  thinking?: boolean;
  speechText?: string;
  hasReplay?: boolean;
  getVoiceLevel?: () => number;
  onReplay?: () => void;
  onStopSpeaking?: () => void;
  variant?: 'setup' | 'hero' | 'companion';
  showControls?: boolean;
}

export function PartnerAvatar({
  t,
  source,
  onSourceChange,
  lighting,
  background,
  fit,
  expression,
  onExpressionChange,
  speaking,
  thinking = false,
  speechText = '',
  hasReplay = false,
  getVoiceLevel,
  onReplay,
  onStopSpeaking,
  variant = 'hero',
  showControls = true,
}: PartnerAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarRef = useRef<MeshAvatar | null>(null);
  const loopRef = useRef<ReturnType<typeof runAvatarLoop> | null>(null);
  const goodSourceRef = useRef<PartnerAvatarSource>(source);

  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [notice, setNotice] = useState<'avatarLoadError' | 'avatarTooLarge' | null>(null);
  const [dragging, setDragging] = useState(false);

  const stateRef = useRef({ speaking, getVoiceLevel, lighting, expression });
  stateRef.current = { speaking, getVoiceLevel, lighting, expression };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let instance: MeshAvatar | undefined;
    setLoadState('loading');

    const target =
      source.kind === 'qipao'
        ? PARTNER_QIPAO_URL
        : source.kind === 'classic'
          ? PARTNER_CLASSIC_URL
          : source.file;

    void loadMeshAvatar(canvas, target, {
      manual: true,
      fit,
      preserveMouthForm: true,
    })
      .then((value) => {
        if (cancelled) {
          value.destroy();
          return;
        }
        instance = value;
        avatarRef.current = value;
        goodSourceRef.current = source;
        value.setLighting(stateRef.current.lighting);
        value.setExpression(stateRef.current.expression);
        value.setAutoIdle(true);
        value.setAutoMotion(true);

        let lastSpeaking = false;
        loopRef.current = runAvatarLoop(value, canvas, () => {
          const cur = stateRef.current;
          const level = cur.getVoiceLevel ? cur.getVoiceLevel() : 0;
          const isSpeaking = cur.speaking || level > 0.04;
          if (isSpeaking !== lastSpeaking) {
            lastSpeaking = isSpeaking;
            value.setSpeaking(isSpeaking);
          }
          value.setVoiceLevel(isSpeaking ? Math.min(1, Math.max(0, level)) : 0);
        });
        setLoadState('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.warn('Could not load partner avatar:', err);
        setNotice('avatarLoadError');
        if (source.kind !== 'qipao') {
          onSourceChange(
            goodSourceRef.current.kind === 'file'
              ? goodSourceRef.current
              : { kind: 'qipao' },
          );
        } else {
          setLoadState('error');
        }
      });

    return () => {
      cancelled = true;
      loopRef.current?.stop();
      loopRef.current = null;
      instance?.destroy();
      avatarRef.current = null;
    };
  }, [source, fit, onSourceChange]);

  useEffect(() => {
    avatarRef.current?.setLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    avatarRef.current?.setExpression(expression);
  }, [expression]);

  const openFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) {
      setNotice('avatarTooLarge');
      return;
    }
    setNotice(null);
    onSourceChange({ kind: 'file', file });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    openFile(e.dataTransfer.files?.[0]);
  };

  const bgCss = resolveAvatarBgColor(background);
  const stageStyle: React.CSSProperties =
    background === 'transparent'
      ? { backgroundColor: 'transparent' }
      : { backgroundColor: bgCss, backgroundImage: 'none' };

  const isCompact = variant === 'companion';
  const sourceLabel =
    source.kind === 'qipao'
      ? t.partnerQipao
      : source.kind === 'classic'
        ? t.partnerClassic
        : source.file.name;

  const statusText = thinking
    ? t.thinking
    : speaking
      ? t.speaking
      : t.ready;

  return (
    <div
      className={`avatar-studio partner-avatar partner-avatar--${variant}`}
      onDragEnter={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <div className="avatar-role-header">
        <span className="avatar-role-title">{t.partnerAvatarTitle}</span>
        <span className={`avatar-role-status ${speaking || thinking ? 'avatar-role-status--active' : ''}`}>
          {statusText}
        </span>
      </div>

      <div className="avatar-frame-wrap">
        <CropMarks state={speaking || thinking ? 'flash' : 'idle'} />
        <div
          className={`avatar-viewport ${background === 'transparent' ? 'avatar-viewport--checker' : ''} ${speaking ? 'partner-viewport--speaking' : ''}`}
          style={stageStyle}
        >
          <canvas
            ref={canvasRef}
            className="avatar-canvas"
            aria-label={`${t.partnerName} · ${sourceLabel}`}
          />

          {loadState === 'loading' && (
            <div className="avatar-loading-overlay">
              <span>{t.avatarLoading}</span>
            </div>
          )}

          {loadState === 'error' && (
            <div className="avatar-loading-overlay">
              <span>{t.avatarLoadError}</span>
            </div>
          )}

          {dragging && (
            <div className="avatar-drop-overlay" aria-hidden="true">
              {t.avatarDropHere}
            </div>
          )}

          {speechText && !isCompact && (
            <div className="partner-caption-bubble" role="status" aria-live="polite">
              {speechText}
            </div>
          )}

          {!isCompact && (
            <div className="avatar-corner-meta">
              <span>{sourceLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{t.expressions[expression]}</span>
            </div>
          )}
        </div>
      </div>

      {showControls && (
        <div className={`avatar-quick-bar ${isCompact ? 'avatar-quick-bar--compact' : ''}`}>
          {onStopSpeaking && speaking ? (
            <button
              type="button"
              className="avatar-action-btn avatar-action-btn--active"
              onClick={onStopSpeaking}
            >
              <StopIcon size={14} />
              <span>{t.stopSpeaking}</span>
            </button>
          ) : (
            onReplay && hasReplay && (
              <button
                type="button"
                className="avatar-action-btn"
                onClick={onReplay}
              >
                <ReplayIcon size={14} />
                <span>{t.replay}</span>
              </button>
            )
          )}

          {!isCompact && (
            <>
              <button
                type="button"
                className={`avatar-action-btn ${source.kind === 'qipao' ? 'avatar-action-btn--active' : ''}`}
                onClick={() => onSourceChange({ kind: 'qipao' })}
              >
                <span>{t.partnerQipao}</span>
              </button>
              <button
                type="button"
                className={`avatar-action-btn ${source.kind === 'classic' ? 'avatar-action-btn--active' : ''}`}
                onClick={() => onSourceChange({ kind: 'classic' })}
              >
                <span>{t.partnerClassic}</span>
              </button>
              <button
                type="button"
                className="avatar-action-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadIcon size={14} />
                <span>{t.avatarOpenFile}</span>
              </button>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".mavatar"
            hidden
            onChange={(e) => {
              openFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {!isCompact && onExpressionChange && (
        <div className="avatar-expressions" role="group" aria-label={t.expression}>
          {LIVE_EXPRESSIONS.slice(0, 6).map((expr) => (
            <button
              key={expr}
              type="button"
              aria-pressed={expression === expr}
              className={`avatar-expr-btn ${expression === expr ? 'avatar-expr-btn--active' : ''}`}
              onClick={() => onExpressionChange(expr)}
            >
              <span>{t.expressions[expr]}</span>
            </button>
          ))}
        </div>
      )}

      {notice && (
        <p className="avatar-alert" role="alert">
          {t[notice]}
        </p>
      )}

      {!isCompact && variant === 'setup' && (
        <p className="avatar-credit-line">
          <span>{t.noKeyNeeded}</span>
          {source.kind !== 'file' && (
            <>
              <span aria-hidden="true"> · </span>
              <span>{t.avatarCredit} </span>
              <a href={MIKO_TERMS_URL} target="_blank" rel="noopener noreferrer">
                {t.avatarTerms}
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}
