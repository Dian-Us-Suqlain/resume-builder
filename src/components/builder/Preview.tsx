"use client";
/**
 * Shows the real PDF, page by page, drawn with pdf.js onto canvases. The preview and the
 * download come from the same bytes, so what you see is exactly what you get.
 */
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useResumeStore } from "@/lib/resume/store";
import { buildFor } from "@/lib/pdf/client";
import type { FitResult } from "@/lib/layout/autofit";
import { metricsFor } from "@/lib/layout/metrics";
import type { Resume } from "@/lib/resume/schema";

const DEBOUNCE_MS = 350;

export type PreviewState = {
  status: "idle" | "rendering" | "ready" | "error";
  pages: number;
  fit: FitResult | null;
  fontSize: number | null;
  ms: number | null;
};
export const usePreviewState = create<PreviewState>(() => ({
  status: "idle",
  pages: 0,
  fit: null,
  fontSize: null,
  ms: null,
}));

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;
function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    return m;
  });
  return pdfjsPromise;
}

async function drawPages(pdfjs: PdfJs, bytes: Uint8Array, width: number): Promise<HTMLElement[]> {
  const task = pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 });
  const doc = await task.promise;
  try {
    const out: HTMLElement[] = [];
    const pixelWidth = Math.min(1800, Math.max(900, width * (window.devicePixelRatio || 1)));
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: pixelWidth / base.width });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.className = "block h-auto w-full";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", `Page ${i} of ${doc.numPages} of your resume`);
      await page.render({ canvas, viewport }).promise;
      const wrap = document.createElement("div");
      wrap.className =
        "rb-page relative overflow-hidden rounded-sm bg-white shadow-md ring-1 ring-slate-900/5";
      wrap.dataset.page = String(i);
      wrap.appendChild(canvas);
      if (i < doc.numPages) {
        const brk = document.createElement("div");
        brk.className = "rb-break";
        brk.textContent = `Page ${i + 1} starts here`;
        const holder = document.createElement("div");
        holder.append(wrap, brk);
        out.push(holder);
      } else out.push(wrap);
    }
    return out;
  } finally {
    await task.destroy();
  }
}

export function Preview() {
  const resume = useResumeStore((s) => s.resume);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasPages, setHasPages] = useState(false);
  const generation = useRef(0);
  const status = usePreviewState((s) => s.status);

  useEffect(() => {
    const gen = ++generation.current;
    const timer = window.setTimeout(async () => {
      usePreviewState.setState({ status: "rendering" });
      try {
        const [result, pdfjs] = await Promise.all([buildFor(resume), loadPdfJs()]);
        if (gen !== generation.current) return; // a newer edit superseded this one
        const width = pagesRef.current?.clientWidth || 800;
        const nodes = await drawPages(pdfjs, result.bytes, width);
        if (gen !== generation.current) return;
        pagesRef.current?.replaceChildren(...nodes);
        setHasPages(true);
        setError(null);
        usePreviewState.setState({
          status: "ready",
          pages: nodes.length,
          fit: result.fit,
          fontSize: fontSizeAt(resume, result.fit.density),
          ms: result.ms,
        });
      } catch (e) {
        if (gen !== generation.current) return;
        console.error("preview failed", e);
        setError(
          "The preview couldn't be drawn. Your details are safe; try changing the template or reloading the page.",
        );
        usePreviewState.setState({ status: "error" });
      }
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [resume]);

  return (
    <div className="relative">
      <p className="sr-only">This is a picture of your PDF. Download it to read or share it.</p>
      {error ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </div>
      ) : null}
      {!hasPages && !error ? (
        <div className="flex aspect-[210/297] w-full items-center justify-center rounded-sm bg-white text-sm text-slate-500 shadow-md">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> Preparing your preview…
        </div>
      ) : null}
      <div
        ref={pagesRef}
        data-testid="preview-pages"
        className="flex flex-col gap-6"
        aria-busy={status === "rendering"}
      />
    </div>
  );
}

function fontSizeAt(resume: Resume, density: number): number {
  const tight = resume.meta.settings.template === "compact" ? 1 : 0;
  return metricsFor(resume.meta.settings, density + tight).fontSize;
}

export function FitStatus() {
  const { status, pages, fit, fontSize } = usePreviewState();
  if (!fit)
    return <span className="text-slate-700">{status === "rendering" ? "Updating…" : ""}</span>;
  const pageWord = (n: number) => `${n} page${n === 1 ? "" : "s"}`;
  let text: string;
  if (fit.target === null) text = pageWord(pages);
  else if (!fit.fits)
    text = `Needs ${pageWord(pages)}: too long for ${pageWord(fit.target)} even at the smallest readable size. Try shortening it.`;
  else if (fit.density > 0) text = `Fits on ${pageWord(pages)} at ${fontSize} pt`;
  else text = pageWord(pages);
  return (
    <span
      aria-live="polite"
      data-testid="fit-status"
      className={fit.fits ? "text-slate-700" : "text-amber-900"}
    >
      {status === "rendering" ? (
        <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" aria-hidden />
      ) : null}
      {text}
    </span>
  );
}
