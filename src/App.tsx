/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LiveAudioEngine } from './audio/liveAudio.ts';
import {
  canShareScreen,
  captureJpegFrame,
  requestScreenStream,
  stopMediaStream,
} from './audio/screenCapture.ts';
import {
  loadAvatarBg,
  loadAvatarLighting,
  saveAvatarBg,
  saveAvatarLighting,
} from './avatar/settings.ts';
import { ApiKeyModal } from './components/ApiKeyModal.tsx';
import type { AvatarStudioConfig } from './components/AvatarStudio.tsx';
import { CoWorkingIcon } from './components/Icons.tsx';
import { LanguageToggle } from './components/LanguageToggle.tsx';
import { LiveStage } from './components/LiveStage.tsx';
import { PipHud } from './components/PipHud.tsx';
import { PostStage } from './components/PostStage.tsx';
import { SetupStage } from './components/SetupStage.tsx';
import { canOpenKeyPicker, isApiKeyError, useAiStudioKey } from './lib/aistudioKey.ts';
import {
  BrowserLiveSession,
  type LiveSessionConfig,
} from './lib/browserGemini.ts';
import {
  I18N,
  loadLanguage,
  saveLanguage,
  type AppLanguage,
} from './lib/i18n.ts';
import {
  announceCompletedSpeakerRow,
  appendCaption,
  createCaptionState,
  getFullTranscript,
  getRecentCaptionPair,
  getVisibleRows,
  type CaptionState,
  type TranscriptEntry,
} from './lib/captions.js';
import { mergeSessionSources, type GroundingSource } from './lib/grounding.js';
import { formatClock, type PinnedFrame } from './lib/recapMarkdown.js';
import {
  DEFAULT_FOCUS,
  DEFAULT_VOICE,
  getFocusMode,
  type FocusId,
} from './lib/voices.js';
import {
  buildQaCaptions,
  buildQaPins,
  QA_GEMINI_RULER_LEVELS,
  QA_MINI_RULER_LEVELS,
  QA_SOURCES,
  QA_TAKEAWAYS,
  QA_USER_RULER_LEVELS,
  readQaMode,
} from './qaFixtures.ts';

type Stage = 'setup' | 'live' | 'post';

interface RecapInput {
  focus: FocusId;
  transcript: TranscriptEntry[];
  sources: GroundingSource[];
}

export function App() {
  const qaMode = useMemo(() => readQaMode(), []);

  // Dedicated 360x200 Document PiP HUD standalone preview (?qa=pip-hud)
  if (qaMode === 'pip-hud') {
    const qaCap = buildQaCaptions();
    return (
      <div className="pip-standalone-shell">
        <PipHud
          activeSpeaker="gemini"
          elapsedSec={760}
          rows={getVisibleRows(qaCap)}
          announcements={qaCap.completedAnnouncements}
          muted={false}
          hasScreen
          onToggleMute={() => {}}
          onPinFrame={() => {}}
          onEnd={() => {}}
          qaMiniLevels={QA_MINI_RULER_LEVELS}
        />
      </div>
    );
  }

  return <WorkspaceApp qaMode={qaMode} />;
}

function WorkspaceApp({ qaMode }: { qaMode: ReturnType<typeof readQaMode> }) {
  const initialStage: Stage =
    qaMode === 'live' || qaMode === 'live-pip' || qaMode === 'mobile-live'
      ? 'live'
      : qaMode === 'post' || qaMode === 'post-empty' || qaMode === 'post-loading'
        ? 'post'
        : 'setup';

  const [stage, setStage] = useState<Stage>(initialStage);
  const [stageExiting, setStageExiting] = useState(false);
  const [headerScrolled, setHeaderScrolled] = useState(false);

  // Language & Avatar preferences (persisted in localStorage)
  const [language, setLanguageState] = useState<AppLanguage>(() => loadLanguage());
  const t = I18N[language];

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    saveLanguage(next);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const [avatarConfig, setAvatarConfig] = useState<AvatarStudioConfig>(() => ({
    source: { kind: 'sample' },
    lighting: loadAvatarLighting(),
    background: loadAvatarBg(),
    fit: 'contain',
    expression: 'neutral',
    trackingOptions: {
      mirror: true,
      sensitivity: 1,
      smoothing: 0.35,
      bodyTracking: false,
      armsTracking: false,
    },
  }));

  const handleAvatarConfigChange = useCallback((patch: Partial<AvatarStudioConfig>) => {
    setAvatarConfig((prev) => {
      const next = { ...prev, ...patch };
      if (patch.lighting) saveAvatarLighting(patch.lighting);
      if (patch.background !== undefined) saveAvatarBg(patch.background);
      return next;
    });
  }, []);

  // Setup preferences (persisted across New session in memory)
  const [focus, setFocus] = useState<FocusId>(DEFAULT_FOCUS);
  const [enableSearch, setEnableSearch] = useState(true);

  // Key picker / environment state
  const {
    isAiStudioHost,
    hasKey,
    setHasKey,
    keyError,
    setKeyError,
    clearKeyError,
    openKeyPicker,
  } = useAiStudioKey({
    disabled: Boolean(qaMode),
    initialHasKey:
      qaMode === 'missing-key' || qaMode === 'missing-key-modal'
        ? false
        : qaMode
          ? true
          : null,
  });

  const [keyModalOpen, setKeyModalOpen] = useState(qaMode === 'missing-key-modal');

  const [micBlocked, setMicBlocked] = useState(qaMode === 'mic-blocked');
  const [pickerCancelled, setPickerCancelled] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startingMode, setStartingMode] = useState<'screen' | 'mic' | null>(null);
  const [startingStep, setStartingStep] = useState<'screen' | 'mic' | null>(null);
  const [screenShareSupported, setScreenShareSupported] = useState(() => canShareScreen());

  // Live session state
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [hasScreen, setHasScreen] = useState(() => {
    if (qaMode === 'mobile-live') return false;
    if (qaMode === 'live' || qaMode === 'live-pip') return true;
    return false;
  });
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(() => {
    if (qaMode === 'live' || qaMode === 'live-pip' || qaMode === 'mobile-live') {
      return 760;
    }
    if (qaMode === 'post' || qaMode === 'post-empty' || qaMode === 'post-loading') {
      return 840;
    }
    return 0;
  });
  const [cropFlash, setCropFlash] = useState(qaMode === 'live');
  const [videoFading, setVideoFading] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);
  const [liveKeyError, setLiveKeyError] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null);
  const [activeSpeaker, setActiveSpeaker] = useState<'gemini' | 'you' | 'quiet'>(
    qaMode === 'live' || qaMode === 'mobile-live' ? 'gemini' : 'quiet'
  );

  // Captions, grounded sources, pins, and recap
  const [captionState, setCaptionState] = useState<CaptionState>(() => {
    if (qaMode === 'live' || qaMode === 'live-pip' || qaMode === 'mobile-live') {
      return buildQaCaptions();
    }
    return createCaptionState();
  });
  const [latestSources, setLatestSources] = useState<GroundingSource[]>(() =>
    qaMode === 'live' ? QA_SOURCES : []
  );
  const [sessionSources, setSessionSources] = useState<GroundingSource[]>(() =>
    qaMode === 'post' || qaMode === 'live' ? QA_SOURCES : []
  );
  const [pins, setPins] = useState<PinnedFrame[]>(() => {
    if (qaMode === 'post') return buildQaPins();
    if (qaMode === 'live') return buildQaPins().slice(0, 2);
    return [];
  });
  const [takeaways, setTakeaways] = useState<string[]>(() =>
    qaMode === 'post' ? QA_TAKEAWAYS : []
  );
  const [recapLoading, setRecapLoading] = useState(qaMode === 'post-loading');
  const [recapKeyError, setRecapKeyError] = useState<string | null>(null);

  // Mutable live refs
  const audioRef = useRef<LiveAudioEngine | null>(null);
  const browserLiveRef = useRef<BrowserLiveSession | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const sessionStartMsRef = useRef<number>(Date.now());
  const mountedRef = useRef<boolean>(true);
  const liveReadyRef = useRef<boolean>(false);
  const endingRef = useRef<boolean>(false);
  const mutedRef = useRef<boolean>(muted);
  mutedRef.current = muted;
  const hasScreenRef = useRef<boolean>(hasScreen);
  hasScreenRef.current = hasScreen;
  const captionStateRef = useRef<CaptionState>(captionState);
  captionStateRef.current = captionState;
  const elapsedSecRef = useRef<number>(elapsedSec);
  elapsedSecRef.current = elapsedSec;
  const cropFlashTimerRef = useRef<number>(0);
  const stageTimerRef = useRef<number>(0);
  const switchTimerRef = useRef<number>(0);
  const switchingRef = useRef<boolean>(false);
  const startingRef = useRef<boolean>(false);
  const sessionIdRef = useRef<number>(0);
  const recapAbortRef = useRef<AbortController | null>(null);
  const recapGenRef = useRef<number>(0);
  const lastRecapInputRef = useRef<RecapInput | null>(null);

  // Keep viewport-based screen-share support accurate on resize
  useEffect(() => {
    const onResize = () => setScreenShareSupported(canShareScreen());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Header bottom border only when scrolled
  useEffect(() => {
    const onScroll = () => setHeaderScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const transitionToStage = useCallback((next: Stage) => {
    window.clearTimeout(stageTimerRef.current);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStage(next);
      setStageExiting(false);
      window.scrollTo(0, 0);
      return;
    }
    setStageExiting(true);
    stageTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      setStage(next);
      setStageExiting(false);
      window.scrollTo(0, 0);
    }, 120);
  }, []);

  const triggerCropFlash = useCallback(() => {
    window.clearTimeout(cropFlashTimerRef.current);
    setCropFlash(true);
    cropFlashTimerRef.current = window.setTimeout(() => {
      setCropFlash(false);
    }, 180);
  }, []);

  const sendContextToLive = useCallback((text: string) => {
    if (!liveReadyRef.current) return;
    browserLiveRef.current?.sendContext(text);
  }, []);

  const teardownLiveMedia = useCallback(() => {
    liveReadyRef.current = false;
    window.clearTimeout(switchTimerRef.current);
    switchingRef.current = false;
    setVideoFading(false);

    if (browserLiveRef.current) {
      browserLiveRef.current.close();
      browserLiveRef.current = null;
    }

    if (audioRef.current) {
      audioRef.current.dispose();
      audioRef.current = null;
    }

    if (screenStreamRef.current) {
      stopMediaStream(screenStreamRef.current);
      screenStreamRef.current = null;
    }
    setScreenStream(null);
    window.clearTimeout(cropFlashTimerRef.current);
    setCropFlash(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.clearTimeout(stageTimerRef.current);
      recapAbortRef.current?.abort();
      recapAbortRef.current = null;
      teardownLiveMedia();
    };
  }, [teardownLiveMedia]);

  const bindScreenTrackEnd = useCallback(
    (stream: MediaStream) => {
      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) return;
      videoTrack.addEventListener('ended', () => {
        if (screenStreamRef.current !== stream) return;
        screenStreamRef.current = null;
        setScreenStream(null);
        setHasScreen(false);
        void browserLiveRef.current?.setVideoTrack(null);
        sendContextToLive('The user stopped sharing their screen and is continuing with voice only.');
      });
    },
    [sendContextToLive]
  );

  const openLiveTransport = useCallback(
    (config: LiveSessionConfig, reconnecting = false) => {
      liveReadyRef.current = false;
      if (reconnecting) {
        setConnectionMessage('Reconnecting…');
      } else {
        setConnectionLost(false);
        setLiveKeyError(false);
        setConnectionMessage(null);
      }

      // WebRTC-only live transport signaled via server.js POST /api/live/webrtc/start.
      if (browserLiveRef.current) {
        browserLiveRef.current.close();
      }
      const live = new BrowserLiveSession({
        onReady: () => {
          liveReadyRef.current = true;
          setConnectionLost(false);
          setLiveKeyError(false);
          setConnectionMessage(null);
        },
        onRemoteStream: (stream) => {
          audioRef.current?.attachRemoteStream(stream);
        },
        onAudio: (data) => {
          audioRef.current?.playAudioChunk(data);
          setActiveSpeaker('gemini');
        },
        onInputTranscription: (text, finished) => {
          setActiveSpeaker('you');
          setCaptionState((prev) =>
            appendCaption(prev, {
              speaker: 'you',
              text,
              nowMs: Date.now(),
              sessionStartMs: sessionStartMsRef.current,
            })
          );
          if (finished) {
            setCaptionState((prev) => announceCompletedSpeakerRow(prev, 'you'));
          }
        },
        onOutputTranscription: (text, finished) => {
          setActiveSpeaker('gemini');
          setCaptionState((prev) =>
            appendCaption(prev, {
              speaker: 'gemini',
              text,
              nowMs: Date.now(),
              sessionStartMs: sessionStartMsRef.current,
            })
          );
          if (finished) {
            setCaptionState((prev) => announceCompletedSpeakerRow(prev, 'gemini'));
          }
        },
        onInterrupted: () => {
          audioRef.current?.interruptPlayback();
          setCaptionState((prev) => announceCompletedSpeakerRow(prev, 'gemini'));
          setActiveSpeaker('you');
        },
        onTurnComplete: () => {
          setCaptionState((prev) => announceCompletedSpeakerRow(prev, 'gemini'));
        },
        onGrounding: (sources) => {
          if (sources.length > 0) {
            setLatestSources(sources.slice(0, 3));
            setSessionSources((prev) => mergeSessionSources(prev, sources));
          }
        },
        onError: ({ isKeyError: keyErr, message, code }) => {
          liveReadyRef.current = false;
          audioRef.current?.detachRemoteStream();
          audioRef.current?.interruptPlayback();
          if (code === 'MISSING_KEY') {
            setHasKey(false);
            teardownLiveMedia();
            transitionToStage('setup');
            setKeyModalOpen(true);
            return;
          }
          if (!endingRef.current) {
            setConnectionLost(true);
            setLiveKeyError(keyErr);
            setConnectionMessage(message);
          }
        },
        onClosed: () => {
          liveReadyRef.current = false;
          audioRef.current?.detachRemoteStream();
          audioRef.current?.interruptPlayback();
          if (!endingRef.current) {
            setConnectionLost(true);
            setConnectionMessage((prev) => prev || 'Connection lost. Your transcript is saved.');
          }
        },
      });
      browserLiveRef.current = live;
      void live.connect({
        ...config,
        micTrack: audioRef.current?.getMicTrack() ?? null,
        videoTrack: screenStreamRef.current?.getVideoTracks()[0] ?? null,
      });
    },
    [setHasKey, teardownLiveMedia, transitionToStage]
  );

  const beginLiveSession = useCallback(
    async (withScreen: boolean) => {
      if (startingRef.current) return;

      if (hasKey === false) {
        setKeyModalOpen(true);
        return;
      }

      startingRef.current = true;
      teardownLiveMedia();
      const mySessionId = ++sessionIdRef.current;
      setStarting(true);
      setStartingMode(withScreen ? 'screen' : 'mic');
      setStartingStep(withScreen ? 'screen' : 'mic');
      setMicBlocked(false);
      setPickerCancelled(false);
      clearKeyError();
      endingRef.current = false;

      const isStale = () =>
        !mountedRef.current || endingRef.current || sessionIdRef.current !== mySessionId;

      try {
        let acquiredScreen: MediaStream | null = null;
        if (withScreen) {
          try {
            acquiredScreen = await requestScreenStream();
          } catch {
            acquiredScreen = null;
          }
          if (isStale()) {
            stopMediaStream(acquiredScreen);
            return;
          }
          if (!acquiredScreen) {
            setPickerCancelled(true);
            return;
          }
        }

        setStartingStep('mic');
        const engine = new LiveAudioEngine();
        try {
          await engine.start();
        } catch {
          stopMediaStream(acquiredScreen);
          engine.dispose();
          if (mountedRef.current && sessionIdRef.current === mySessionId) {
            setMicBlocked(true);
          }
          return;
        }
        if (isStale()) {
          stopMediaStream(acquiredScreen);
          engine.dispose();
          return;
        }

        // Discard screen stream if the user clicked the browser's "Stop sharing" bar during the mic prompt.
        if (acquiredScreen && acquiredScreen.getVideoTracks()[0]?.readyState !== 'live') {
          stopMediaStream(acquiredScreen);
          acquiredScreen = null;
        }

        audioRef.current = engine;
        screenStreamRef.current = acquiredScreen;
        setScreenStream(acquiredScreen);
        setHasScreen(Boolean(acquiredScreen));
        if (acquiredScreen) {
          bindScreenTrackEnd(acquiredScreen);
        }

        sessionStartMsRef.current = Date.now();
        setElapsedSec(0);
        setMuted(false);
        setConnectionLost(false);
        setLiveKeyError(false);
        setConnectionMessage(null);
        setActiveSpeaker('quiet');
        setCaptionState(createCaptionState());
        setLatestSources([]);
        setSessionSources([]);
        setPins([]);
        setTakeaways([]);
        setRecapLoading(false);
        setRecapKeyError(null);

        openLiveTransport({
          focus,
          voiceName: DEFAULT_VOICE,
          enableSearch,
          hasScreen: Boolean(acquiredScreen),
          language,
        });

        transitionToStage('live');
      } finally {
        if (sessionIdRef.current === mySessionId) {
          startingRef.current = false;
          if (mountedRef.current) {
            setStarting(false);
            setStartingMode(null);
            setStartingStep(null);
          }
        }
      }
    },
    [
      bindScreenTrackEnd,
      clearKeyError,
      enableSearch,
      focus,
      hasKey,
      language,
      openLiveTransport,
      teardownLiveMedia,
      transitionToStage,
    ]
  );

  // Elapsed session clock on Live stage (pauses while disconnected)
  useEffect(() => {
    if (stage !== 'live' || qaMode || connectionLost || liveKeyError) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, qaMode, connectionLost, liveKeyError]);

  // Screen video streams natively over the negotiated WebRTC RTP video track;
  // pulse the subtle 180ms crop-mark heartbeat at 1 Hz while live streaming.
  useEffect(() => {
    if (stage !== 'live' || qaMode || !hasScreen) return;

    const pulseCropMark = () => {
      if (!hasScreenRef.current || !liveReadyRef.current) return;
      triggerCropFlash();
    };

    const initialTimer = window.setTimeout(pulseCropMark, 350);
    const interval = window.setInterval(pulseCropMark, 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [stage, qaMode, hasScreen, triggerCropFlash]);

  const handleToggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    audioRef.current?.setMuted(next);
  }, []);

  const handleSwitchWindow = useCallback(async () => {
    if (qaMode || switchingRef.current) return;
    switchingRef.current = true;
    const mySessionId = sessionIdRef.current;
    let nextStream: MediaStream | null = null;
    try {
      nextStream = await requestScreenStream();
    } catch {
      switchingRef.current = false;
      return;
    }
    if (!nextStream) {
      switchingRef.current = false;
      return;
    }
    if (
      !mountedRef.current ||
      endingRef.current ||
      mySessionId !== sessionIdRef.current ||
      nextStream.getVideoTracks()[0]?.readyState !== 'live'
    ) {
      stopMediaStream(nextStream);
      switchingRef.current = false;
      return;
    }

    setVideoFading(true);
    window.clearTimeout(switchTimerRef.current);
    switchTimerRef.current = window.setTimeout(() => {
      switchingRef.current = false;
      if (
        !mountedRef.current ||
        endingRef.current ||
        mySessionId !== sessionIdRef.current ||
        nextStream.getVideoTracks()[0]?.readyState !== 'live'
      ) {
        stopMediaStream(nextStream);
        setVideoFading(false);
        return;
      }
      const oldStream = screenStreamRef.current;
      screenStreamRef.current = nextStream;
      setScreenStream(nextStream);
      setHasScreen(true);
      bindScreenTrackEnd(nextStream);
      void browserLiveRef.current?.setVideoTrack(nextStream.getVideoTracks()[0] ?? null);
      stopMediaStream(oldStream);

      sendContextToLive('The user switched to a new window or screen.');
      setVideoFading(false);
    }, 180);
  }, [bindScreenTrackEnd, qaMode, sendContextToLive]);

  const handlePinFrame = useCallback((): string | null => {
    let dataUrl = '';
    if (qaMode) {
      const canvas = document.querySelector<HTMLCanvasElement>('.artboard-video');
      const captured = captureJpegFrame(canvas, 1280, 0.85);
      dataUrl = captured?.dataUrl || '';
    } else {
      const captured = captureJpegFrame(videoRef.current, 1280, 0.85);
      dataUrl = captured?.dataUrl || '';
    }
    if (!dataUrl) return null;

    const recentCaptions = getRecentCaptionPair(captionStateRef.current);
    const nextPin: PinnedFrame = {
      id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      imageUrl: dataUrl,
      timestampSec: elapsedSecRef.current,
      captions: recentCaptions,
    };
    setPins((prev) => [...prev, nextPin]);
    return dataUrl;
  }, [qaMode]);

  const handleReconnect = useCallback(() => {
    if (endingRef.current) return;
    if (qaMode) {
      setConnectionLost(false);
      setLiveKeyError(false);
      setConnectionMessage(null);
      return;
    }
    audioRef.current?.detachRemoteStream();
    audioRef.current?.interruptPlayback();
    if (browserLiveRef.current) {
      browserLiveRef.current.close();
      browserLiveRef.current = null;
    }
    openLiveTransport(
      {
        focus,
        voiceName: DEFAULT_VOICE,
        enableSearch,
        hasScreen: hasScreenRef.current,
        language,
      },
      true
    );
  }, [enableSearch, focus, language, openLiveTransport, qaMode]);

  const runRecapGeneration = useCallback(
    async (input: RecapInput) => {
      recapAbortRef.current?.abort();
      const myGen = ++recapGenRef.current;

      if (input.transcript.length === 0) {
        setTakeaways([]);
        setRecapKeyError(null);
        setRecapLoading(false);
        return;
      }

      const controller = new AbortController();
      recapAbortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), 35_000);

      setTakeaways([]);
      setRecapKeyError(null);
      setRecapLoading(true);

      try {
        const response = await fetch('/api/recap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            focus: input.focus,
            transcript: input.transcript,
            sources: input.sources,
            language,
          }),
        });
        if (!mountedRef.current || myGen !== recapGenRef.current) return;
        const contentType = response.headers.get('content-type') || '';
        if (response.ok && contentType.includes('application/json')) {
          const data = (await response.json()) as {
            takeaways?: string[];
            keyError?: boolean;
            error?: string;
          };
          if (!mountedRef.current || myGen !== recapGenRef.current) return;
          setTakeaways(Array.isArray(data.takeaways) ? data.takeaways : []);
          if (data.keyError) {
            setRecapKeyError(
              canOpenKeyPicker()
                ? 'Could not generate takeaways with the current API key.'
                : data.error || 'Could not generate takeaways. Please try again.'
            );
          }
        } else {
          const errData = contentType.includes('application/json')
            ? ((await response.json().catch(() => null)) as { error?: string } | null)
            : null;
          if (!mountedRef.current || myGen !== recapGenRef.current) return;
          if (canOpenKeyPicker() && isApiKeyError(null, response.status)) {
            setRecapKeyError('Could not generate takeaways with the current API key.');
          } else {
            setRecapKeyError(
              errData?.error || 'Could not generate takeaways right now. Click Retry to try again.'
            );
          }
        }
      } catch (err) {
        if (!mountedRef.current || myGen !== recapGenRef.current) return;
        if (canOpenKeyPicker() && isApiKeyError(err)) {
          setRecapKeyError('Could not generate takeaways with the selected API key.');
        } else {
          const isTimeout = err instanceof DOMException && err.name === 'AbortError';
          setRecapKeyError(
            isTimeout
              ? 'Generating takeaways timed out. Click Retry to try again.'
              : 'Could not generate takeaways. Check your connection and click Retry.'
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (recapAbortRef.current === controller) {
          recapAbortRef.current = null;
        }
        if (mountedRef.current && myGen === recapGenRef.current) {
          setRecapLoading(false);
        }
      }
    },
    [language]
  );

  const handleEndSession = useCallback(async () => {
    if (endingRef.current) return;
    endingRef.current = true;

    if (qaMode) {
      setTakeaways(QA_TAKEAWAYS);
      setRecapLoading(false);
      setRecapKeyError(null);
      transitionToStage('post');
      return;
    }

    const recapInput: RecapInput = {
      focus,
      transcript: getFullTranscript(captionStateRef.current),
      sources: sessionSources,
    };
    lastRecapInputRef.current = recapInput;

    teardownLiveMedia();
    transitionToStage('post');
    await runRecapGeneration(recapInput);
  }, [focus, qaMode, runRecapGeneration, sessionSources, teardownLiveMedia, transitionToStage]);

  const handleRetryRecap = useCallback(() => {
    if (lastRecapInputRef.current) {
      void runRecapGeneration(lastRecapInputRef.current);
    }
  }, [runRecapGeneration]);

  const handleOpenNativePicker = useCallback(async (): Promise<boolean> => {
    if (!canOpenKeyPicker()) return false;
    setKeyModalOpen(false);
    await openKeyPicker(Boolean(hasKey));
    return true;
  }, [hasKey, openKeyPicker]);

  const handleSelectApiKey = useCallback(() => {
    void openKeyPicker(false);
  }, [openKeyPicker]);

  const handleChangeApiKey = useCallback(() => {
    void openKeyPicker(true).then((linked) => {
      if (linked) {
        setKeyError(null);
      }
    });
  }, [openKeyPicker, setKeyError]);

  const handleNewSession = useCallback(() => {
    recapAbortRef.current?.abort();
    recapAbortRef.current = null;
    recapGenRef.current++;
    endingRef.current = false;
    setPickerCancelled(false);
    setMicBlocked(false);
    setConnectionLost(false);
    setLiveKeyError(false);
    setConnectionMessage(null);
    setRecapLoading(false);
    setRecapKeyError(null);
    transitionToStage('setup');
  }, [transitionToStage]);

  const handleSwitchWindowClick = useCallback(() => {
    void handleSwitchWindow();
  }, [handleSwitchWindow]);

  const handleEndSessionClick = useCallback(() => {
    void handleEndSession();
  }, [handleEndSession]);

  const getUserSpectrum = useCallback(() => audioRef.current?.getUserFrequencyData() ?? null, []);
  const getGeminiSpectrum = useCallback(() => audioRef.current?.getGeminiFrequencyData() ?? null, []);

  const focusLabel = t.focusLabels[getFocusMode(focus).id] ?? getFocusMode(focus).label;

  return (
    <div className={`app-shell ${stage === 'live' ? 'app-shell--live' : 'app-shell--studio'}`}>
      {stage === 'live' && (
        <header className={`app-header ${headerScrolled ? 'app-header--scrolled' : ''}`}>
          <div className="header-inner">
            <span className="wordmark">
              <CoWorkingIcon size={26} className="wordmark-icon" />
              <span>{t.appName}</span>
            </span>
            <div className="header-status">
              <LanguageToggle language={language} onChange={setLanguage} t={t} compact />
              <span className="live-meta">
                <span className="live-meta-dot" aria-hidden="true" />
                <span>
                  {focusLabel}
                  {enableSearch ? ` · ${t.searchOn}` : ''} · {formatClock(elapsedSec)}
                </span>
              </span>
            </div>
          </div>
        </header>
      )}

      {stage === 'setup' && (
        <main className={`app-stage ${stageExiting ? 'app-stage--exiting' : 'app-stage--entering'}`}>
          <SetupStage
            language={language}
            onLanguageChange={setLanguage}
            t={t}
            avatarConfig={avatarConfig}
            onAvatarConfigChange={handleAvatarConfigChange}
            focus={focus}
            onFocusChange={setFocus}
            enableSearch={enableSearch}
            onEnableSearchChange={setEnableSearch}
            isAiStudioHost={isAiStudioHost}
            hasKey={hasKey}
            keyError={keyError}
            micBlocked={micBlocked}
            screenShareSupported={screenShareSupported}
            pickerCancelled={pickerCancelled}
            starting={starting}
            startingMode={startingMode}
            startingStep={startingStep}
            onSelectApiKey={handleSelectApiKey}
            onChangeApiKey={handleChangeApiKey}
            onOpenKeyModal={() => setKeyModalOpen(true)}
            onShareScreenAndStart={() => void beginLiveSession(true)}
            onStartMicOnly={() => void beginLiveSession(false)}
          />
        </main>
      )}

      {stage === 'live' && (
        <LiveStage
          t={t}
          avatarConfig={avatarConfig}
          onAvatarConfigChange={handleAvatarConfigChange}
          stageClassName={`app-stage ${stageExiting ? 'app-stage--exiting' : 'app-stage--entering'}`}
          screenStream={screenStream}
          hasScreen={hasScreen}
          muted={muted}
          elapsedSec={elapsedSec}
          pinCount={pins.length}
          cropFlash={cropFlash}
          videoFading={videoFading}
          connectionLost={connectionLost}
          liveKeyError={liveKeyError}
          connectionMessage={connectionMessage}
          isAiStudioHost={isAiStudioHost}
          latestSources={latestSources}
          captionRows={getVisibleRows(captionState)}
          captionAnnouncements={captionState.completedAnnouncements}
          activeSpeaker={activeSpeaker}
          videoRef={videoRef}
          getUserSpectrum={qaMode ? undefined : getUserSpectrum}
          getGeminiSpectrum={qaMode ? undefined : getGeminiSpectrum}
          userSampleRate={audioRef.current?.getUserSampleRate() ?? 16000}
          geminiSampleRate={audioRef.current?.getGeminiSampleRate() ?? 24000}
          qaMockCanvas={
            qaMode === 'live' || qaMode === 'live-pip'
              ? 'pricing-card'
              : null
          }
          qaGeminiLevels={
            qaMode === 'live' || qaMode === 'mobile-live' ? QA_GEMINI_RULER_LEVELS : null
          }
          qaUserLevels={
            qaMode === 'live' || qaMode === 'mobile-live' ? QA_USER_RULER_LEVELS : null
          }
          qaForceInPip={qaMode === 'live-pip'}
          onToggleMute={handleToggleMute}
          onSwitchWindow={handleSwitchWindowClick}
          onPinFrame={handlePinFrame}
          onChangeApiKey={handleChangeApiKey}
          onReconnect={handleReconnect}
          onEnd={handleEndSessionClick}
        />
      )}

      {stage === 'post' && (
        <main className={`app-stage ${stageExiting ? 'app-stage--exiting' : 'app-stage--entering'}`}>
          <PostStage
            language={language}
            onLanguageChange={setLanguage}
            t={t}
            focusLabel={focusLabel}
            durationSec={elapsedSec}
            pins={pins}
            sources={sessionSources}
            takeaways={takeaways}
            recapLoading={recapLoading}
            recapKeyError={recapKeyError}
            isAiStudioHost={isAiStudioHost}
            onChangeApiKey={handleChangeApiKey}
            onRetryRecap={handleRetryRecap}
            onNewSession={handleNewSession}
          />
        </main>
      )}
      <ApiKeyModal
        t={t}
        open={keyModalOpen}
        hasKey={hasKey !== false}
        onClose={() => setKeyModalOpen(false)}
        onOpenKeyPicker={handleOpenNativePicker}
      />
    </div>
  );
}

export default App;
