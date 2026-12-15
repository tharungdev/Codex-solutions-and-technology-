import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Captions,
  Download,
  Film,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CorporateAmbientAudio,
  CorporateVoiceoverDirector,
  loadReelBrandAssets,
  REEL_CHAPTERS,
  REEL_DURATION_SEC,
  REEL_HEIGHT,
  REEL_WIDTH,
  renderCompanyReelFrame,
  SCENE_DURATION_SEC,
  STUDIO_VOICE_OPTIONS,
  type ReelBrandAssets,
  type StudioVoicePersona,
} from '../utils/companyReelRenderer';
import { ScrollReveal } from './ScrollReveal';

interface CompanyProfileVideoProps {
  companyEmail: string;
  companyPhone: string;
  domainCount: number;
  variant?: 'homepage' | 'profile';
  onStartProject: () => void;
  onOpenCompanyProfile?: () => void;
  onNotify?: (msg: string) => void;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.min(REEL_DURATION_SEC, Math.floor(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CompanyProfileVideo({
  companyEmail,
  companyPhone,
  domainCount,
  variant = 'profile',
  onStartProject,
  onOpenCompanyProfile,
  onNotify,
}: CompanyProfileVideoProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerShellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const timeRef = useRef<number>(0);
  const ambientClockRef = useRef<number>(0);
  const playingRef = useRef<boolean>(false);
  const userPausedRef = useRef<boolean>(false);
  const inViewRef = useRef<boolean>(false);
  const assetsRef = useRef<ReelBrandAssets>({
    worldMap: null,
    msmeLogo: null,
    startupTnLogo: null,
  });
  const audioRef = useRef<CorporateAmbientAudio | null>(null);
  const voiceRef = useRef<CorporateVoiceoverDirector | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingCancelRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voicePersona, setVoicePersona] = useState<StudioVoicePersona>('kore');
  const [isNarrating, setIsNarrating] = useState(false);
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPreparingExport, setIsPreparingExport] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const musicEnabledRef = useRef(false);
  const voiceEnabledRef = useRef(false);
  const isNarratingRef = useRef(false);
  const isVoiceLoadingRef = useRef(false);
  const voiceErrorRef = useRef(false);
  const completedVoiceSceneRef = useRef<number>(-1);
  const speechCompletedAtRef = useRef<number>(0);

  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
  }, [musicEnabled]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const renderSettings = useMemo(
    () => ({ companyEmail, companyPhone, domainCount, showCaptions }),
    [companyEmail, companyPhone, domainCount, showCaptions]
  );

  const activeChapterIdx = Math.min(
    REEL_CHAPTERS.length - 1,
    Math.floor(currentTime / SCENE_DURATION_SEC)
  );
  const activeChapter = REEL_CHAPTERS[activeChapterIdx] ?? REEL_CHAPTERS[0];

  const drawCurrentFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCompanyReelFrame(
      ctx,
      timeRef.current,
      renderSettings,
      assetsRef.current,
      ambientClockRef.current
    );
  }, [renderSettings]);

  // Preload MSME, StartupTN, and World Map assets for crisp canvas compositing
  useEffect(() => {
    const cancelLoad = loadReelBrandAssets((loaded) => {
      assetsRef.current = loaded;
      drawCurrentFrame();
    });
    return cancelLoad;
  }, [drawCurrentFrame]);

  // Initialize studio voiceover director connected to the shared Web Audio mixer
  useEffect(() => {
    voiceRef.current = new CorporateVoiceoverDirector(
      {
        onSpeakingChange: (speaking) => {
          isNarratingRef.current = speaking;
          setIsNarrating(speaking);
          audioRef.current?.setDucking(speaking);
        },
        onStatusChange: (status) => {
          isVoiceLoadingRef.current = status.state === 'loading';
          setIsVoiceLoading(status.state === 'loading');
          if (status.state === 'error' && status.error) {
            voiceErrorRef.current = true;
            setVoiceError(status.error);
          } else if (status.state === 'speaking' || status.state === 'loading') {
            voiceErrorRef.current = false;
            setVoiceError(null);
          }
        },
        onSceneCompleted: (sceneIdx) => {
          completedVoiceSceneRef.current = sceneIdx;
          speechCompletedAtRef.current = performance.now();
        },
      },
      () => {
        if (!audioRef.current) {
          audioRef.current = new CorporateAmbientAudio();
        }
        return audioRef.current.getSharedNodes();
      }
    );

    return () => {
      voiceRef.current?.dispose();
      voiceRef.current = null;
    };
  }, []);

  // Main 60 FPS render loop + Viewport IntersectionObserver
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    drawCurrentFrame();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (playingRef.current) {
        ambientClockRef.current += dt;

        const prevSec = timeRef.current;
        const currentSceneIdx = Math.min(
          5,
          Math.floor(prevSec / SCENE_DURATION_SEC)
        );
        const sceneStartSec = currentSceneIdx * SCENE_DURATION_SEC;
        const sceneEndSec = sceneStartSec + SCENE_DURATION_SEC;
        const holdThresholdSec = sceneEndSec - 0.8;

        let nextSec = prevSec + dt;

        if (voiceEnabledRef.current && !voiceErrorRef.current) {
          const speechDoneForScene =
            completedVoiceSceneRef.current === currentSceneIdx;
          const postSpeechPauseDone =
            speechDoneForScene && now - speechCompletedAtRef.current >= 450;

          if (!speechDoneForScene) {
            // Keep the current scene alive & smoothly animated until the narrator
            // completes the final word (never cut off mid-sentence!)
            if (nextSec > holdThresholdSec) {
              nextSec = holdThresholdSec;
            }
          } else if (postSpeechPauseDone) {
            // Once the narrator finishes + a natural 0.45s breath, smoothly
            // guide into the 0.55s transition so there is never dead silence
            const transitionLeadSec = sceneEndSec - 0.62;
            if (
              prevSec >= sceneStartSec + 4.2 &&
              prevSec < transitionLeadSec
            ) {
              nextSec = transitionLeadSec;
            }
          } else if (nextSec > holdThresholdSec) {
            nextSec = holdThresholdSec;
          }
        }

        const wrappedAround = nextSec >= REEL_DURATION_SEC;
        timeRef.current = wrappedAround ? nextSec % REEL_DURATION_SEC : nextSec;
        drawCurrentFrame();

        const nextSceneIdx = Math.min(
          5,
          Math.floor(timeRef.current / SCENE_DURATION_SEC)
        );

        if (nextSceneIdx !== currentSceneIdx || wrappedAround) {
          completedVoiceSceneRef.current = -1;
          speechCompletedAtRef.current = 0;
        }

        if (wrappedAround) {
          voiceRef.current?.resetSceneTracking();
          // If recording HD video, stop cleanly right when all 6 narrated scenes finish
          if (
            recorderRef.current &&
            recorderRef.current.state !== 'inactive'
          ) {
            setExportProgress(100);
            recorderRef.current.stop();
          }
        }

        if (musicEnabledRef.current) {
          audioRef.current?.setScene(nextSceneIdx);
        }
        if (voiceEnabledRef.current && !voiceErrorRef.current) {
          void voiceRef.current?.speakScene(nextSceneIdx);
        }

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setCurrentTime(timeRef.current);
          if (
            recorderRef.current &&
            recorderRef.current.state !== 'inactive'
          ) {
            setExportProgress(
              Math.min(
                99,
                Math.max(1, Math.round((timeRef.current / REEL_DURATION_SEC) * 100))
              )
            );
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        inViewRef.current = visible;
        if (visible && !prefersReduced && !userPausedRef.current) {
          playingRef.current = true;
          setIsPlaying(true);
        } else if (!visible && !recorderRef.current) {
          playingRef.current = false;
          setIsPlaying(false);
          audioRef.current?.pause();
          voiceRef.current?.stop();
        }
      },
      { threshold: 0.25 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      audioRef.current?.dispose();
      audioRef.current = null;
      voiceRef.current?.stop();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recordingCancelRef.current = true;
        recorderRef.current.stop();
      }
    };
  }, [drawCurrentFrame]);

  const startMusicIfNeeded = (sceneIdx: number) => {
    if (!audioRef.current) {
      audioRef.current = new CorporateAmbientAudio();
    }
    audioRef.current.start();
    audioRef.current.setScene(sceneIdx);
  };

  const resetVoiceCompletionTracking = () => {
    completedVoiceSceneRef.current = -1;
    speechCompletedAtRef.current = 0;
    voiceErrorRef.current = false;
  };

  const handleEnableFullExperience = () => {
    // Restart cleanly if near the very end or mid-opening so the client hears the full intro
    if (timeRef.current > REEL_DURATION_SEC - 4 || timeRef.current < 3) {
      timeRef.current = 0;
      setCurrentTime(0);
      drawCurrentFrame();
    } else {
      const activeIdx = Math.min(
        5,
        Math.floor(timeRef.current / SCENE_DURATION_SEC)
      );
      if (timeRef.current - activeIdx * SCENE_DURATION_SEC > 2.2) {
        timeRef.current = activeIdx * SCENE_DURATION_SEC;
        setCurrentTime(timeRef.current);
        drawCurrentFrame();
      }
    }
    const targetScene = Math.min(
      5,
      Math.floor(timeRef.current / SCENE_DURATION_SEC)
    );

    playingRef.current = true;
    userPausedRef.current = false;
    setIsPlaying(true);

    startMusicIfNeeded(targetScene);
    setMusicEnabled(true);
    musicEnabledRef.current = true;

    if (voiceRef.current?.isSupported()) {
      resetVoiceCompletionTracking();
      setVoiceError(null);
      setVoiceEnabled(true);
      voiceEnabledRef.current = true;
      voiceRef.current.setEnabled(true, targetScene);
    } else {
      onNotify?.('Studio soundtrack enabled (Web Audio playback unavailable).');
    }
  };

  const togglePlay = () => {
    if (isExporting || isPreparingExport) return;
    const sceneIdx = Math.min(5, Math.floor(timeRef.current / SCENE_DURATION_SEC));
    if (playingRef.current) {
      playingRef.current = false;
      userPausedRef.current = true;
      setIsPlaying(false);
      audioRef.current?.pause();
      voiceRef.current?.stop();
    } else {
      playingRef.current = true;
      userPausedRef.current = false;
      setIsPlaying(true);
      if (musicEnabledRef.current) {
        startMusicIfNeeded(sceneIdx);
      }
      if (voiceEnabledRef.current) {
        resetVoiceCompletionTracking();
        voiceRef.current?.setEnabled(true, sceneIdx);
      }
    }
  };

  const handleRestart = () => {
    if (isExporting || isPreparingExport) return;
    timeRef.current = 0;
    setCurrentTime(0);
    drawCurrentFrame();
    playingRef.current = true;
    userPausedRef.current = false;
    setIsPlaying(true);
    if (musicEnabledRef.current) {
      startMusicIfNeeded(0);
    }
    if (voiceEnabledRef.current) {
      resetVoiceCompletionTracking();
      setVoiceError(null);
      voiceRef.current?.setEnabled(true, 0);
    }
  };

  const handleSeek = (targetSec: number) => {
    if (isExporting || isPreparingExport) return;
    const clamped = Math.max(0, Math.min(REEL_DURATION_SEC - 0.05, targetSec));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    drawCurrentFrame();
    resetVoiceCompletionTracking();
    const sceneIdx = Math.min(5, Math.floor(clamped / SCENE_DURATION_SEC));
    if (musicEnabledRef.current) {
      audioRef.current?.setScene(sceneIdx);
    }
    if (voiceEnabledRef.current && playingRef.current) {
      void voiceRef.current?.speakScene(sceneIdx, true);
    }
  };

  const toggleVoice = () => {
    if (!voiceRef.current?.isSupported()) {
      onNotify?.('Studio voiceover playback is not supported in this browser.');
      return;
    }
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceEnabledRef.current = next;

    const sceneIdx = Math.min(5, Math.floor(timeRef.current / SCENE_DURATION_SEC));
    if (next) {
      if (timeRef.current - sceneIdx * SCENE_DURATION_SEC > 2.2) {
        timeRef.current = sceneIdx * SCENE_DURATION_SEC;
        setCurrentTime(timeRef.current);
        drawCurrentFrame();
      }
      resetVoiceCompletionTracking();
      setVoiceError(null);
      if (!playingRef.current) {
        playingRef.current = true;
        userPausedRef.current = false;
        setIsPlaying(true);
      }
      // Softly activate studio music bed alongside real voiceover for balanced cinema mix
      if (!musicEnabledRef.current) {
        startMusicIfNeeded(sceneIdx);
        setMusicEnabled(true);
        musicEnabledRef.current = true;
      }
      voiceRef.current.setEnabled(true, sceneIdx);
    } else {
      resetVoiceCompletionTracking();
      setVoiceError(null);
      voiceRef.current.setEnabled(false);
    }
  };

  const handleSwitchVoicePersona = () => {
    if (isExporting || isPreparingExport) return;
    const nextVoice: StudioVoicePersona =
      voicePersona === 'kore' ? 'charon' : 'kore';
    setVoicePersona(nextVoice);
    resetVoiceCompletionTracking();
    setVoiceError(null);
    const sceneIdx = Math.min(5, Math.floor(timeRef.current / SCENE_DURATION_SEC));
    if (voiceEnabledRef.current) {
      timeRef.current = sceneIdx * SCENE_DURATION_SEC;
      setCurrentTime(timeRef.current);
      drawCurrentFrame();
    }
    voiceRef.current?.setVoice(nextVoice, playingRef.current ? sceneIdx : undefined);
  };

  const handleRetryVoice = () => {
    const sceneIdx = Math.min(5, Math.floor(timeRef.current / SCENE_DURATION_SEC));
    timeRef.current = sceneIdx * SCENE_DURATION_SEC;
    setCurrentTime(timeRef.current);
    drawCurrentFrame();
    resetVoiceCompletionTracking();
    setVoiceError(null);
    setVoiceEnabled(true);
    voiceEnabledRef.current = true;
    if (!playingRef.current) {
      playingRef.current = true;
      userPausedRef.current = false;
      setIsPlaying(true);
    }
    voiceRef.current?.setEnabled(true, sceneIdx);
  };

  const toggleMusic = () => {
    const next = !musicEnabled;
    const sceneIdx = Math.min(5, Math.floor(timeRef.current / SCENE_DURATION_SEC));
    setMusicEnabled(next);
    musicEnabledRef.current = next;

    if (next) {
      startMusicIfNeeded(sceneIdx);
      if (!playingRef.current) {
        playingRef.current = true;
        userPausedRef.current = false;
        setIsPlaying(true);
      }
    } else {
      audioRef.current?.pause();
    }
  };

  const toggleFullscreen = async () => {
    const shell = playerShellRef.current;
    if (!shell) return;
    try {
      if (!document.fullscreenElement) {
        await shell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      onNotify?.('Fullscreen mode is not supported in this browser view.');
    }
  };

  const handleCancelExport = () => {
    recordingCancelRef.current = true;
    setIsPreparingExport(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsExporting(false);
    setExportProgress(0);
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof MediaRecorder === 'undefined' ||
      typeof canvas.captureStream !== 'function'
    ) {
      onNotify?.(
        'Direct video download is not supported on this browser. Please open in Chrome or Edge on desktop.'
      );
      return;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    try {
      recordingCancelRef.current = false;
      setIsPreparingExport(true);

      // Initialize shared Web Audio mixer so exported HD video captures BOTH studio voiceover & music
      startMusicIfNeeded(0);
      setMusicEnabled(true);
      musicEnabledRef.current = true;

      const voiceReady = (await voiceRef.current?.preloadAllScenes()) ?? false;
      setIsPreparingExport(false);
      if (recordingCancelRef.current) return;

      if (voiceReady) {
        setVoiceError(null);
        setVoiceEnabled(true);
        voiceEnabledRef.current = true;
      }

      const videoStream = canvas.captureStream(30);
      const audioStream = audioRef.current?.getAudioStream();
      const combinedTracks: MediaStreamTrack[] = [
        ...videoStream.getVideoTracks(),
        ...(audioStream ? audioStream.getAudioTracks() : []),
      ];
      const combinedStream = new MediaStream(combinedTracks);

      const recorder = new MediaRecorder(
        combinedStream,
        mimeType ? { mimeType, videoBitsPerSecond: 7_500_000 } : undefined
      );
      recorderRef.current = recorder;

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        recorderRef.current = null;
        setIsExporting(false);
        setExportProgress(0);
        if (recordingCancelRef.current || chunks.length === 0) return;

        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'Codex-Company-Profile-Film.webm';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        onNotify?.(
          voiceReady
            ? 'Narrated Company Profile HD video downloaded (.webm).'
            : 'Animated Company Profile HD video downloaded (.webm).'
        );
      };

      timeRef.current = 0;
      setCurrentTime(0);
      resetVoiceCompletionTracking();
      drawCurrentFrame();
      playingRef.current = true;
      userPausedRef.current = false;
      setIsPlaying(true);
      setIsExporting(true);
      setExportProgress(1);

      if (voiceReady) {
        voiceRef.current?.setEnabled(true, 0);
      }
      recorder.start(250);

      // Safety fallback timeout (90s) in case recorder doesn't receive wrap-around stop
      window.setTimeout(() => {
        if (
          !recordingCancelRef.current &&
          recorderRef.current === recorder &&
          recorder.state !== 'inactive'
        ) {
          recorder.stop();
        }
      }, (REEL_DURATION_SEC + 30) * 1000);
    } catch {
      setIsPreparingExport(false);
      setIsExporting(false);
      onNotify?.('Unable to export video right now. Please try again.');
    }
  };

  const progressPct = (currentTime / REEL_DURATION_SEC) * 100;
  const audioPromptVisible =
    !voiceEnabled && !musicEnabled && !isExporting && !isPreparingExport;
  const currentVoiceMeta =
    STUDIO_VOICE_OPTIONS.find((v) => v.id === voicePersona) ??
    STUDIO_VOICE_OPTIONS[0];

  return (
    <section
      ref={containerRef}
      id={variant === 'homepage' ? 'company-film' : 'company-profile-video'}
      aria-label="Codex Solutions and Technologies Animated Company Profile Video"
      className={
        variant === 'homepage'
          ? 'py-18 sm:py-22 bg-gradient-to-b from-[#06101F] via-[#091A32] to-[#06101F] text-white border-y border-[#1D6FA5]/30'
          : 'py-14 sm:py-16 bg-gradient-to-b from-[#06101F] via-[#0A1D37] to-[#071426] text-white border-b border-[#1D6FA5]/30'
      }
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        {/* Editorial Section Header */}
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-9">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#38BDF8] font-semibold mb-2.5">
              <Film className="w-3.5 h-3.5 text-[#F5C451]" />
              <span>Animated Company Profile Film · 60 FPS HD Showreel</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
              See how Codex engineers{' '}
              <span className="text-[#BAE6FD]">client-ready digital systems.</span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Watch our 60-second studio-narrated corporate profile covering our 8 technology services, global delivery footprint, MSME &amp; StartupTN credentials, and product engineering standards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isPreparingExport ? (
              <button
                type="button"
                onClick={handleCancelExport}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#38BDF8]/60 bg-[#0F4C81]/35 text-[#BAE6FD] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Preparing Studio Voice…</span>
              </button>
            ) : isExporting ? (
              <button
                type="button"
                onClick={handleCancelExport}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#F5C451]/60 bg-[#F5C451]/15 text-[#FDE68A] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>Recording HD ({exportProgress}%) · Cancel</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleExportVideo()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#BAE6FD]/30 bg-white/[0.06] hover:bg-white/[0.12] hover:border-[#38BDF8]/70 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#38BDF8]" />
                <span>Download HD Video</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartProject}
              className="codex-cta-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0F4C81] hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#0284C7]/25 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Start a Project</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </ScrollReveal>

        {/* Cinema 16:9 Video Theater Shell */}
        <div
          ref={playerShellRef}
          className="relative rounded-2xl overflow-hidden border border-[#38BDF8]/30 bg-[#040B16] shadow-[0_28px_70px_rgba(2,12,27,0.72)]"
        >
          {/* Real-time 1920x1080 Canvas Stage */}
          <div className="relative w-full aspect-video bg-[#040B16]">
            <canvas
              ref={canvasRef}
              width={REEL_WIDTH}
              height={REEL_HEIGHT}
              onClick={togglePlay}
              role="img"
              aria-label={`Animated company profile video — currently showing ${activeChapter.title}: ${activeChapter.subtitle}`}
              className="w-full h-full block cursor-pointer select-none"
            />

            {/* One-Click Voiceover & Studio Audio Activation Button (respects browser autoplay policy) */}
            {audioPromptVisible && (
              <button
                type="button"
                onClick={handleEnableFullExperience}
                className="absolute right-3.5 top-3.5 sm:right-5 sm:top-5 z-20 inline-flex items-center gap-2 rounded-xl border border-[#F5C451]/65 bg-[#06101F]/90 hover:bg-[#0F274A] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#FEF08A] shadow-[0_10px_28px_rgba(2,8,23,0.65)] backdrop-blur-md transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#F5C451] shrink-0" />
                <span>Enable Voice &amp; Sound</span>
              </button>
            )}

            {/* Center Play Button when Paused */}
            {!isPlaying && !isExporting && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play company profile video"
                className="absolute inset-0 flex items-center justify-center bg-[#040B16]/35 hover:bg-[#040B16]/25 transition-colors cursor-pointer group"
              >
                <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0F4C81]/90 border border-[#BAE6FD]/60 text-white flex items-center justify-center shadow-[0_12px_36px_rgba(2,132,199,0.5)] transition-transform duration-200 group-hover:scale-105">
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 ml-1 fill-white" />
                </span>
              </button>
            )}

            {/* Measured Bottom Gradient Scrim & Interactive Player Controls */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#030914]/95 via-[#030914]/75 to-transparent pt-8 pb-3 px-4 sm:px-6">
              {/* Interactive Scrubbing Bar */}
              <div className="mb-2.5">
                <input
                  type="range"
                  min={0}
                  max={REEL_DURATION_SEC}
                  step={0.1}
                  value={currentTime}
                  disabled={isExporting}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="Seek company profile video timeline"
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#38BDF8] bg-white/20"
                  style={{
                    background: `linear-gradient(to right, #38BDF8 0%, #F5C451 ${progressPct}%, rgba(255,255,255,0.2) ${progressPct}%, rgba(255,255,255,0.2) 100%)`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    disabled={isExporting}
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRestart}
                    disabled={isExporting}
                    aria-label="Restart video from beginning"
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleVoice}
                    disabled={isExporting || isPreparingExport}
                    aria-label={
                      voiceEnabled
                        ? 'Mute studio voiceover narration'
                        : 'Enable studio voiceover narration'
                    }
                    className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      voiceEnabled
                        ? 'bg-[#F5C451]/20 border-[#F5C451]/60 text-[#FEF08A]'
                        : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                    }`}
                  >
                    {isVoiceLoading ? (
                      <Loader2 className="w-4 h-4 text-[#F5C451] animate-spin" />
                    ) : voiceEnabled ? (
                      <Mic className="w-4 h-4 text-[#F5C451]" />
                    ) : (
                      <MicOff className="w-4 h-4 text-slate-300" />
                    )}
                    <span className="hidden sm:inline">
                      {isVoiceLoading
                        ? 'Loading Voice…'
                        : voiceEnabled
                          ? isNarrating
                            ? 'Studio Voice'
                            : 'Voice On'
                          : 'Voice Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSwitchVoicePersona}
                    disabled={isExporting || isPreparingExport}
                    title={`Switch studio narrator (currently ${currentVoiceMeta.label})`}
                    aria-label={`Switch studio narrator voice, currently ${currentVoiceMeta.label}`}
                    className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <UserRound className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span className="hidden md:inline">
                      {currentVoiceMeta.shortLabel}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleMusic}
                    aria-label={
                      musicEnabled ? 'Mute studio music' : 'Enable studio music'
                    }
                    className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      musicEnabled
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8]/55 text-[#BAE6FD]'
                        : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                    }`}
                  >
                    {musicEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#38BDF8]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-300" />
                    )}
                    <span className="hidden sm:inline">
                      {musicEnabled ? 'Music On' : 'Music Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCaptions((prev) => !prev)}
                    aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
                    className={`inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      showCaptions
                        ? 'bg-white/15 border-white/30 text-white'
                        : 'bg-white/5 hover:bg-white/15 border-white/10 text-slate-400'
                    }`}
                  >
                    <Captions className="w-4 h-4" />
                    <span className="hidden md:inline">CC</span>
                  </button>

                  <span className="text-xs font-mono tabular-nums text-slate-200 pl-1">
                    {formatTime(currentTime)} / {formatTime(REEL_DURATION_SEC)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden lg:inline text-xs text-slate-300">
                    Scene {activeChapter.number} ·{' '}
                    <strong className="text-white font-semibold">
                      {activeChapter.title}
                    </strong>
                  </span>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={
                      isFullscreen ? 'Exit fullscreen' : 'Watch in fullscreen'
                    }
                    className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Error Recovery Notice if Studio Voiceover API returns an error */}
        {voiceError && (
          <div
            role="alert"
            className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs sm:text-sm text-amber-100"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="leading-snug">{voiceError}</span>
            </div>
            <button
              type="button"
              onClick={handleRetryVoice}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/50 bg-amber-400/15 hover:bg-amber-400/25 px-3 py-1.5 text-xs font-bold text-amber-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Studio Voice</span>
            </button>
          </div>
        )}

        {/* 6 Interactive Chapter Jump Controls */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {REEL_CHAPTERS.map((chap, idx) => {
            const isActive = idx === activeChapterIdx;
            const localFill = isActive
              ? Math.max(
                  0,
                  Math.min(
                    100,
                    ((currentTime - chap.startSec) / SCENE_DURATION_SEC) * 100
                  )
                )
              : idx < activeChapterIdx
                ? 100
                : 0;
            return (
              <button
                key={chap.id}
                type="button"
                disabled={isExporting}
                onClick={() => handleSeek(chap.startSec + 0.05)}
                className={`text-left rounded-xl p-3 border transition-all cursor-pointer disabled:opacity-60 ${
                  isActive
                    ? 'bg-[#0F4C81]/35 border-[#38BDF8]/70 text-white'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                  <span
                    className={
                      isActive ? 'text-[#F5C451] font-bold' : 'text-[#38BDF8]'
                    }
                  >
                    {chap.number}
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    0:{String(chap.startSec).padStart(2, '0')}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate">
                  {chap.title}
                </div>
                <div className="mt-2 h-0.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#38BDF8] to-[#F5C451] transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${localFill / 100})` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Subtle Client Conversion Footer Row */}
        {variant === 'homepage' && onOpenCompanyProfile && (
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-slate-300">
            <span>
              Want the full executive dossier, MSME Udyam details, and division breakdown?
            </span>
            <button
              type="button"
              onClick={onOpenCompanyProfile}
              className="inline-flex items-center gap-1.5 font-semibold text-[#BAE6FD] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Open Full Company Profile</span>
              <ArrowRight className="w-4 h-4 text-[#38BDF8]" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
