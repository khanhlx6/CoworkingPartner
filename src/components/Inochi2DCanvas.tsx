/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
// WebGL/WASM Inochi2D 2D mesh avatar renderer for Aka (CC BY 4.0 by seagetch,
// from Inochi2D/example-models via shinshin86/chrome-on-aituber).

import type { LiveExpression } from 'mesh-avatar';
import React, { useEffect, useRef } from 'react';
import {
  createInochi2DController,
  type InochiController,
} from '../inochi2d/inochi_bridge.js';

const INOCHI_WASM_URL = '/inochi2d/runtime/inochi2d_bg.wasm';
const AKA_MANIFEST_URL = '/inochi2d/manifest.json';

const DEFAULT_CAMERA_X = 0;
const DEFAULT_CAMERA_Y = 1450;
const DEFAULT_CAMERA_SCALE = 0.32;

interface InochiManifestModel {
  id: string;
  model: string;
  motion?: string;
  idleAnimations?: string[];
  idleAnimationProfiles?: Record<string, { type?: string; weight?: number }>;
  reactionAnimations?: Record<string, string[]>;
  emotionAnimations?: Record<string, string[]>;
}

interface InochiManifest {
  runtime?: { maxDevicePixelRatio?: number };
  models?: InochiManifestModel[];
}

function expressionToInochiEmotion(expr: LiveExpression, thinking: boolean, speaking: boolean): string {
  if (thinking) return 'thinking';
  if (speaking) return 'speaking';
  switch (expr) {
    case 'smile':
    case 'wink':
      return 'happy';
    case 'sad':
      return 'sad';
    case 'surprise':
      return 'surprised';
    case 'halfLidded':
    case 'shy':
      return 'relaxed';
    default:
      return 'neutral';
  }
}

export interface Inochi2DCanvasProps {
  modelUrl: string;
  motionUrl?: string;
  expression: LiveExpression;
  speaking: boolean;
  thinking: boolean;
  getVoiceLevel?: () => number;
  ariaLabel: string;
  cameraScale?: number;
  onStateChange: (state: 'loading' | 'ready' | 'error') => void;
}

export function Inochi2DCanvas({
  modelUrl,
  motionUrl,
  expression,
  speaking,
  thinking,
  getVoiceLevel,
  ariaLabel,
  cameraScale = DEFAULT_CAMERA_SCALE,
  onStateChange,
}: Inochi2DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<InochiController | null>(null);
  const onStateRef = useRef(onStateChange);
  onStateRef.current = onStateChange;

  const liveRef = useRef({ speaking, thinking, expression, getVoiceLevel });
  liveRef.current = { speaking, thinking, expression, getVoiceLevel };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let rafId = 0;
    let observer: ResizeObserver | null = null;
    let controller: InochiController | null = null;
    let maxDpr = 1.25;

    onStateRef.current('loading');

    const applyResize = () => {
      if (!controller || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      void Promise.resolve(controller.resize(w, h, dpr));
    };

    void (async () => {
      try {
        const manifestRes = await fetch(AKA_MANIFEST_URL).catch(() => null);
        const manifest = manifestRes && manifestRes.ok ? ((await manifestRes.json()) as InochiManifest) : null;
        if (manifest?.runtime?.maxDevicePixelRatio) {
          maxDpr = manifest.runtime.maxDevicePixelRatio;
        }
        const modelMeta = manifest?.models?.[0];

        if (cancelled) return;
        const created = await createInochi2DController({ wasmUrl: INOCHI_WASM_URL });
        if (cancelled) {
          void Promise.resolve(created.unmount());
          return;
        }
        controller = created;
        controllerRef.current = created;

        await Promise.resolve(created.mount(canvas));
        if (cancelled) {
          void Promise.resolve(created.unmount());
          return;
        }

        applyResize();
        observer = new ResizeObserver(applyResize);
        if (canvas.parentElement) observer.observe(canvas.parentElement);

        await created.loadModel(modelUrl, motionUrl);
        if (cancelled) {
          void Promise.resolve(created.unmount());
          return;
        }

        void Promise.resolve(
          created.setCameraTransform(DEFAULT_CAMERA_X, DEFAULT_CAMERA_Y, cameraScale),
        );

        if (motionUrl && modelMeta && typeof created.configureAnimationGroups === 'function') {
          void Promise.resolve(
            created.configureAnimationGroups({
              idleAnimations: modelMeta.idleAnimations,
              idleAnimationProfiles: modelMeta.idleAnimationProfiles,
              reactionAnimations: modelMeta.reactionAnimations,
              emotionAnimations: modelMeta.emotionAnimations,
            }),
          );
          if (modelMeta.idleAnimations?.length && typeof created.playIdleAnimations === 'function') {
            void Promise.resolve(created.playIdleAnimations(modelMeta.idleAnimations, { shuffle: true }));
          }
        }

        onStateRef.current('ready');

        const visemes: ReadonlyArray<'a' | 'i' | 'u' | 'e' | 'o'> = ['a', 'i', 'o', 'e', 'u'];
        let lastLip = -1;
        const tick = (now: number) => {
          if (cancelled || !controllerRef.current) return;
          const cur = liveRef.current;
          const raw = cur.getVoiceLevel ? cur.getVoiceLevel() : 0;
          const val = cur.speaking || raw > 0.04 ? Math.min(1, Math.max(0, raw)) : 0;
          if (Math.abs(val - lastLip) > 0.015 || (val === 0 && lastLip !== 0)) {
            lastLip = val;
            const viseme = val > 0.06 ? visemes[Math.floor(now / 150) % visemes.length] : 'neutral';
            void Promise.resolve(
              controllerRef.current.setLipSyncValue?.(val, {
                viseme,
                immediate: val === 0,
              }),
            );
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch (err) {
        if (cancelled) return;
        console.warn('Could not load Inochi2D avatar:', err);
        onStateRef.current('error');
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      const ctrl = controllerRef.current;
      controllerRef.current = null;
      if (ctrl) {
        void Promise.resolve(ctrl.unmount());
      }
    };
  }, [modelUrl, motionUrl, cameraScale]);

  // Trigger Inochi2D emotion animation whenever expression / speaking / thinking changes
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl?.playEmotionAnimation) return;
    const emotion = expressionToInochiEmotion(expression, thinking, speaking);
    void Promise.resolve(ctrl.playEmotionAnimation(emotion));
  }, [expression, speaking, thinking]);

  return <canvas ref={canvasRef} className="avatar-canvas" aria-label={ariaLabel} />;
}
