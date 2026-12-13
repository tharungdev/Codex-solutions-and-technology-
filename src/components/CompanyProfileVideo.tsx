import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CorporateAmbientAudio,
  REEL_CHAPTERS,
  REEL_DURATION_SEC,
  REEL_HEIGHT,
  REEL_WIDTH,
  renderCompanyReelFrame,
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
  const playingRef = useRef<boolean>(false);
  const userPausedRef = useRef<boolean>(false);
  const inViewRef = useRef<boolean>(false);
  const audioRef = useRef<CorporateAmbientAudio | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingCancelRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const renderSettings = useMemo(
    () => ({ companyEmail, companyPhone, domainCount }),
    [companyEmail, companyPhone, domainCount]
  );

  const activeChapterIdx = Math.min(
    REEL_CHAPTERS.length - 1,
    Math.floor(currentTime / 6)
  );
  const activeChapter = REEL_CHAPTERS[activeChapterIdx] ?? REEL_CHAPTERS[0];

  const drawCurrentFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCompanyReelFrame(ctx, timeRef.current, renderSettings);
  }, [renderSettings]);

  // Ensure initial crisp frame + animation loop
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
        timeRef.current = (timeRef.current + dt) % REEL_DURATION_SEC;
        drawCurrentFrame();

        const sceneIdx = Math.min(5, Math.floor(timeRef.current / 6));
        audioRef.current?.setScene(sceneIdx);

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setCurrentTime(timeRef.current);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    // Auto-play smoothly when visible in viewport (unless reduced motion)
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
        }
      },
      { threshold: 0.28 }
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
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recordingCancelRef.current = true;
        recorderRef.current.stop();
      }
    };
  }, [drawCurrentFrame]);

  const togglePlay = () => {
    if (isExporting) return;
    if (playingRef.current) {
      playingRef.current = false;
      userPausedRef.current = true;
      setIsPlaying(false);
      audioRef.current?.pause();
    } else {
      playingRef.current = true;
      userPausedRef.current = false;
      setIsPlaying(true);
      if (soundEnabled) {
        if (!audioRef.current) audioRef.current = new CorporateAmbientAudio();
        audioRef.current.start();
        audioRef.current.setScene(Math.min(5, Math.floor(timeRef.current / 6)));
      }
    }
  };

  const handleRestart = () => {
    if (isExporting) return;
    timeRef.current = 0;
    setCurrentTime(0);
    drawCurrentFrame();
    playingRef.current = true;
    userPausedRef.current = false;
    setIsPlaying(true);
    if (soundEnabled) {
      audioRef.current?.setScene(0);
    }
  };

  const handleSeek = (targetSec: number) => {
    if (isExporting) return;
    const clamped = Math.max(0, Math.min(REEL_DURATION_SEC - 0.05, targetSec));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    drawCurrentFrame();
    if (soundEnabled) {
      audioRef.current?.setScene(Math.min(5, Math.floor(clamped / 6)));
    }
  };

  const toggleSound = () => {
    if (!soundEnabled) {
      if (!audioRef.current) {
        audioRef.current = new CorporateAmbientAudio();
      }
      audioRef.current.start();
      audioRef.current.setScene(Math.min(5, Math.floor(timeRef.current / 6)));
      setSoundEnabled(true);
      if (!playingRef.current) {
        playingRef.current = true;
        userPausedRef.current = false;
        setIsPlaying(true);
      }
    } else {
      audioRef.current?.pause();
      setSoundEnabled(false);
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
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsExporting(false);
    setExportProgress(0);
  };

  const handleExportVideo = () => {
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
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    try {
      recordingCancelRef.current = false;
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType, videoBitsPerSecond: 6_500_000 } : undefined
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
        onNotify?.('Animated Company Profile video downloaded (.webm HD).');
      };

      // Reset to 00:00 and capture one full clean 36-second loop
      timeRef.current = 0;
      setCurrentTime(0);
      drawCurrentFrame();
      playingRef.current = true;
      userPausedRef.current = false;
      setIsPlaying(true);
      setIsExporting(true);
      setExportProgress(1);
      recorder.start(250);

      const startedAt = performance.now();
      const totalMs = REEL_DURATION_SEC * 1000;
      const progressTimer = window.setInterval(() => {
        if (recordingCancelRef.current || !recorderRef.current) {
          window.clearInterval(progressTimer);
          return;
        }
        const elapsed = performance.now() - startedAt;
        const pct = Math.min(99, Math.round((elapsed / totalMs) * 100));
        setExportProgress(pct);
        if (elapsed >= totalMs) {
          window.clearInterval(progressTimer);
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }
      }, 200);
    } catch {
      setIsExporting(false);
      onNotify?.('Unable to export video right now. Please try again.');
    }
  };

  const progressPct = (currentTime / REEL_DURATION_SEC) * 100;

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
              Watch our 36-second animated corporate profile covering our 8 technology services, global delivery footprint, MSME &amp; StartupTN credentials, and product engineering standards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isExporting ? (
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
                onClick={handleExportVideo}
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

            {/* Subtle Center Play Affordance when Paused */}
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
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#030914]/95 via-[#030914]/75 to-transparent pt-10 pb-3.5 px-4 sm:px-6">
              {/* Interactive Scrubbing Bar */}
              <div className="mb-3">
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

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 sm:gap-3">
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
                    onClick={toggleSound}
                    aria-label={soundEnabled ? 'Mute ambient score' : 'Enable ambient score'}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#38BDF8]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-300" />
                    )}
                    <span className="hidden sm:inline">
                      {soundEnabled ? 'Sound On' : 'Sound Off'}
                    </span>
                  </button>

                  <span className="text-xs font-mono tabular-nums text-slate-200 pl-1">
                    {formatTime(currentTime)} / {formatTime(REEL_DURATION_SEC)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden md:inline text-xs text-slate-300">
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

        {/* 6 Interactive Chapter Jump Controls */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {REEL_CHAPTERS.map((chap, idx) => {
            const isActive = idx === activeChapterIdx;
            const localFill = isActive
              ? Math.max(0, Math.min(100, ((currentTime - chap.startSec) / 6) * 100))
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
                  <span className={isActive ? 'text-[#F5C451] font-bold' : 'text-[#38BDF8]'}>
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
