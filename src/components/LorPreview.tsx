import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scan,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from 'pdfjs-dist/types/src/display/api';
import {
  generateRecommendationLetterPdfDocument,
  savePdfBytes,
} from '../utils/pdfGenerator';
import type {
  RecommendationLetter,
  TaskSubmission,
  WebsiteSettings,
} from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface LorPreviewProps {
  lor: RecommendationLetter;
  settings?: Partial<WebsiteSettings>;
  tasks?: TaskSubmission[];
  onNotify?: (msg: string) => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
const MAX_CANVAS_SIDE_PX = 4096;
const MAX_CANVAS_PIXELS = 12_000_000;

export function LorPreview({ lor, settings, tasks, onNotify }: LorPreviewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const pagesHostRef = useRef<HTMLDivElement>(null);
  const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const renderTasksRef = useRef<RenderTask[]>([]);
  const pdfBytesRef = useRef<{ bytes: Uint8Array; filename: string } | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [rendering, setRendering] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [naturalPageSize, setNaturalPageSize] = useState<{
    width: number;
    height: number;
    pageCount: number;
  } | null>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [usingFallbackFullscreen, setUsingFallbackFullscreen] = useState(false);

  // Build a stable key so parent re-renders don't regenerate the PDF unnecessarily
  const documentKey = useMemo(() => {
    const taskSig = (tasks || [])
      .map((t) => `${t.submissionId}:${t.status}:${t.title}`)
      .join('|');
    return JSON.stringify([
      lor.lorCode,
      lor.status,
      lor.studentName,
      lor.studentCode,
      lor.college,
      lor.internshipDomain,
      lor.internshipStartDate,
      lor.internshipEndDate,
      lor.issuedDate,
      lor.certificateId,
      lor.purpose,
      lor.performanceSummary,
      (lor.approvedTaskTitles || []).join('|'),
      settings?.companyPhone,
      settings?.companyEmail,
      settings?.companyAddress,
      settings?.companyWebsite,
      settings?.signatoryName,
      settings?.signatoryTitle,
      taskSig,
      reloadNonce,
    ]);
  }, [lor, settings, tasks, reloadNonce]);

  // Step 1: Generate the exact same PDF used for download & load it into PDF.js
  useEffect(() => {
    let cancelled = false;

    const cleanupActive = async () => {
      for (const task of renderTasksRef.current) {
        try {
          task.cancel();
        } catch {
          // ignore already-completed task
        }
      }
      renderTasksRef.current = [];
      pdfDocRef.current = null;
      if (loadingTaskRef.current) {
        const oldTask = loadingTaskRef.current;
        loadingTaskRef.current = null;
        try {
          await oldTask.destroy();
        } catch {
          // ignore destroy error
        }
      }
    };

    const loadPdf = async () => {
      if (lor.status !== 'approved') {
        setStatus('error');
        setErrorMsg(
          'This Letter of Recommendation is not yet unlocked and verified.'
        );
        return;
      }

      setStatus('loading');
      setErrorMsg(null);
      setNaturalPageSize(null);
      await cleanupActive();

      try {
        const generated = await generateRecommendationLetterPdfDocument(
          lor,
          settings,
          tasks
        );
        if (cancelled) return;

        pdfBytesRef.current = {
          bytes: generated.bytes,
          filename: generated.filename,
        };

        // Pass a copy because PDF.js transfers the ArrayBuffer to its worker
        const loadingTask = pdfjsLib.getDocument({
          data: generated.bytes.slice(),
          useSystemFonts: true,
        });
        loadingTaskRef.current = loadingTask;
        const pdfDoc = await loadingTask.promise;

        if (cancelled) {
          if (loadingTaskRef.current === loadingTask) {
            loadingTaskRef.current = null;
          }
          await loadingTask.destroy().catch(() => {});
          return;
        }

        pdfDocRef.current = pdfDoc;
        const firstPage = await pdfDoc.getPage(1);
        const naturalViewport = firstPage.getViewport({ scale: 1 });

        if (cancelled) return;

        setNaturalPageSize({
          width: naturalViewport.width,
          height: naturalViewport.height,
          pageCount: pdfDoc.numPages,
        });
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        console.error('LOR PDF preview render error:', err);
        setStatus('error');
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to render the Letter of Recommendation preview.'
        );
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      void cleanupActive();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentKey]);

  // Step 2: Track available container width for proportional Fit-to-Width scaling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX =
        (parseFloat(style.paddingLeft) || 0) +
        (parseFloat(style.paddingRight) || 0);
      const innerWidth = Math.max(0, el.clientWidth - padX);
      if (innerWidth > 0) {
        setAvailableWidth(innerWidth);
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isFullscreen, status]);

  // Compute exact Fit-to-Width scale preserving the PDF's native aspect ratio
  const fitScale = useMemo(() => {
    if (!naturalPageSize || availableWidth <= 0) return 1;
    return availableWidth / naturalPageSize.width;
  }, [naturalPageSize, availableWidth]);

  const effectiveScale = useMemo(
    () => Math.max(0.25, fitScale * zoomMultiplier),
    [fitScale, zoomMultiplier]
  );

  // Step 3: Render every PDF page onto high-DPI canvases at the uniform scale
  useEffect(() => {
    const pdfDoc = pdfDocRef.current;
    const host = pagesHostRef.current;
    if (status !== 'ready' || !pdfDoc || !naturalPageSize || !host) return;
    if (availableWidth <= 0) return;

    let cancelled = false;

    const cancelPending = () => {
      for (const task of renderTasksRef.current) {
        try {
          task.cancel();
        } catch {
          // ignore
        }
      }
      renderTasksRef.current = [];
    };

    const renderPages = async () => {
      cancelPending();
      setRendering(true);

      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 3);

      // Build canvases off-screen inside a fragment so zoom changes never flash blank
      const stagedPages: HTMLDivElement[] = [];

      try {
        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) return;

          const cssViewport = page.getViewport({ scale: effectiveScale });
          const cssWidth = Math.max(1, Math.round(cssViewport.width));
          const cssHeight = Math.max(1, Math.round(cssViewport.height));

          // Cap backing bitmap size to stay within mobile GPU limits
          let renderDpr = dpr;
          const maxSideScale =
            MAX_CANVAS_SIDE_PX / Math.max(cssWidth, cssHeight);
          const maxAreaScale = Math.sqrt(
            MAX_CANVAS_PIXELS / Math.max(1, cssWidth * cssHeight)
          );
          renderDpr = Math.max(1, Math.min(renderDpr, maxSideScale, maxAreaScale));

          const renderViewport = page.getViewport({
            scale: effectiveScale * renderDpr,
          });

          const pageCard = document.createElement('div');
          pageCard.className = 'codex-lor-page-card';
          pageCard.style.width = `${cssWidth}px`;
          pageCard.style.height = `${cssHeight}px`;

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(renderViewport.width));
          canvas.height = Math.max(1, Math.floor(renderViewport.height));
          canvas.style.width = `${cssWidth}px`;
          canvas.style.height = `${cssHeight}px`;
          canvas.setAttribute(
            'aria-label',
            `Letter of Recommendation page ${pageNum}`
          );
          canvas.setAttribute('role', 'img');

          pageCard.appendChild(canvas);
          stagedPages.push(pageCard);

          const task = page.render({
            canvas,
            viewport: renderViewport,
          });
          renderTasksRef.current.push(task);
          await task.promise;
          if (cancelled) return;
        }

        if (cancelled) return;
        host.replaceChildren(...stagedPages);
        setRendering(false);
      } catch (err) {
        if (cancelled) return;
        const name = (err as { name?: string } | null)?.name;
        if (name === 'RenderingCancelledException') return;
        console.error('PDF.js page render failed:', err);
        setRendering(false);
        setStatus('error');
        setErrorMsg(
          'Unable to display the PDF document on this device. Please retry or download the PDF directly.'
        );
      }
    };

    void renderPages();

    return () => {
      cancelled = true;
      cancelPending();
    };
  }, [status, naturalPageSize, effectiveScale, availableWidth]);

  // Step 4: Fullscreen state sync (native API + iOS Safari fallback)
  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === wrapperRef.current;
      setIsFullscreen(active);
      if (!active) {
        setUsingFallbackFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && usingFallbackFullscreen) {
        setUsingFallbackFullscreen(false);
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [usingFallbackFullscreen]);

  // Lock page scroll while in fallback fullscreen overlay on mobile/iOS
  useEffect(() => {
    if (!usingFallbackFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [usingFallbackFullscreen]);

  const handleToggleFullscreen = useCallback(async () => {
    const el = wrapperRef.current;
    if (!el) return;

    if (isFullscreen) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // ignore
        }
      }
      setUsingFallbackFullscreen(false);
      setIsFullscreen(false);
      return;
    }

    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // Fall through to in-app fullscreen overlay (e.g. iOS Safari / iframe restrictions)
      }
    }
    setUsingFallbackFullscreen(true);
    setIsFullscreen(true);
  }, [isFullscreen]);

  const handleZoomIn = () => {
    setZoomMultiplier((prev) =>
      Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100)
    );
  };

  const handleZoomOut = () => {
    setZoomMultiplier((prev) =>
      Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100)
    );
  };

  const handleFitToWidth = () => {
    setZoomMultiplier(1);
    if (viewportRef.current) {
      viewportRef.current.scrollLeft = 0;
    }
  };

  const handleDownloadExactPdf = async () => {
    try {
      const cached = pdfBytesRef.current;
      if (cached) {
        savePdfBytes(cached.bytes, cached.filename);
      } else {
        const generated = await generateRecommendationLetterPdfDocument(
          lor,
          settings,
          tasks
        );
        pdfBytesRef.current = {
          bytes: generated.bytes,
          filename: generated.filename,
        };
        savePdfBytes(generated.bytes, generated.filename);
      }
      onNotify?.('Official A4 Letter of Recommendation PDF downloaded.');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Unable to download LOR PDF.'
      );
    }
  };

  const handleRetry = () => {
    setReloadNonce((n) => n + 1);
  };

  const zoomPercent = Math.round(zoomMultiplier * 100);

  return (
    <div
      ref={wrapperRef}
      className={`codex-lor-preview-scope w-full rounded-2xl border border-[#E5DCE6] bg-[#EAE6EC] shadow-sm flex flex-col overflow-hidden ${
        usingFallbackFullscreen
          ? 'fixed inset-0 z-[9999] rounded-none border-none bg-[#121520]'
          : ''
      }`}
    >
      {/* Preview Controls Toolbar */}
      <div
        className={`codex-no-print flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4 border-b ${
          isFullscreen
            ? 'bg-[#171B2A] border-white/10 text-white'
            : 'bg-white border-[#E5DCE6] text-[#0D1326]'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={status !== 'ready' || zoomMultiplier <= MIN_ZOOM}
            title="Zoom Out"
            aria-label="Zoom Out"
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
              isFullscreen
                ? 'border-white/15 bg-white/5 hover:bg-white/15 text-white'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#FCE7F3] text-[#0D1326]'
            }`}
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span
            className={`min-w-[48px] text-center text-xs font-mono font-bold tabular-nums select-none ${
              isFullscreen ? 'text-slate-100' : 'text-[#0D1326]'
            }`}
          >
            {zoomPercent}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={status !== 'ready' || zoomMultiplier >= MAX_ZOOM}
            title="Zoom In"
            aria-label="Zoom In"
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
              isFullscreen
                ? 'border-white/15 bg-white/5 hover:bg-white/15 text-white'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#FCE7F3] text-[#0D1326]'
            }`}
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFitToWidth}
            disabled={status !== 'ready'}
            title="Fit to Width"
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
              isFullscreen
                ? 'border-white/15 bg-white/5 hover:bg-white/15 text-white'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#FCE7F3] text-[#0D1326]'
            }`}
          >
            <Scan className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Fit to Width</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {rendering && status === 'ready' && (
            <Loader2
              className={`w-3.5 h-3.5 animate-spin mr-1 ${
                isFullscreen ? 'text-amber-300' : 'text-[#9A144A]'
              }`}
              aria-label="Updating preview resolution"
            />
          )}

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              isFullscreen
                ? 'border-white/15 bg-white/10 hover:bg-white/20 text-white'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#FCE7F3] text-[#0D1326]'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadExactPdf()}
            disabled={lor.status !== 'approved'}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#9A144A] hover:bg-[#7E103C] text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50 cursor-pointer border border-[#D4A024]/50"
          >
            <Download className="w-3.5 h-3.5 text-[#E2BE5B]" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Scrollable PDF Canvas Viewport */}
      <div
        ref={viewportRef}
        className={`relative w-full overflow-auto p-2 sm:p-4 ${
          isFullscreen
            ? 'flex-1 bg-[#121520]'
            : 'max-h-[82vh] sm:max-h-none bg-[#EAE6EC]'
        }`}
        style={{
          WebkitOverflowScrolling: 'touch',
          touchAction: zoomMultiplier > 1 ? 'pan-x pan-y' : 'pan-y pinch-zoom',
        }}
      >
        {status === 'loading' && (
          <div className="min-h-[360px] sm:min-h-[480px] flex flex-col items-center justify-center gap-3 text-center px-4">
            <Loader2
              className={`w-7 h-7 animate-spin ${
                isFullscreen ? 'text-amber-300' : 'text-[#9A144A]'
              }`}
            />
            <div>
              <div
                className={`text-sm font-bold ${
                  isFullscreen ? 'text-white' : 'text-[#0D1326]'
                }`}
              >
                Rendering Official PDF Preview...
              </div>
              <div
                className={`text-xs mt-1 ${
                  isFullscreen ? 'text-slate-300' : 'text-[#475569]'
                }`}
              >
                Loading exact A4 Letter of Recommendation layout.
              </div>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="min-h-[280px] flex flex-col items-center justify-center gap-3 text-center px-4 py-8">
            <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="max-w-md space-y-1">
              <div
                className={`text-sm font-bold ${
                  isFullscreen ? 'text-white' : 'text-[#0D1326]'
                }`}
              >
                Could Not Render PDF Preview
              </div>
              <p
                className={`text-xs leading-relaxed ${
                  isFullscreen ? 'text-slate-300' : 'text-[#475569]'
                }`}
              >
                {errorMsg ||
                  'Please retry rendering the preview or download the PDF directly.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9A144A] hover:bg-[#7E103C] text-white text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry Preview
              </button>
              {lor.status === 'approved' && (
                <button
                  type="button"
                  onClick={() => void handleDownloadExactPdf()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0D1326] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#9A144A]" />
                  Download PDF
                </button>
              )}
            </div>
          </div>
        )}

        <div
          ref={pagesHostRef}
          className={`codex-lor-pages-host ${
            status === 'ready' ? 'flex' : 'hidden'
          }`}
        />
      </div>
    </div>
  );
}
