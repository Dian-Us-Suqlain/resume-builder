"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  Download,
  FileDown,
  FileUp,
  Loader2,
  MoreHorizontal,
  Redo2,
  RotateCcw,
  Sparkles,
  Undo2,
} from "lucide-react";
import { useResumeStore } from "@/lib/resume/store";
import { undoAction, useToast } from "@/lib/toast";
import { SAMPLES } from "@/fixtures/samples";
import { Button, IconButton } from "@/components/ui/fields";
import { downloadPdf, exportJson, importFile } from "./actions";

export function DownloadButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast((s) => s.show);
  return (
    <Button
      variant="primary"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await downloadPdf();
        } catch (e) {
          console.error(e);
          toast({ message: "The PDF couldn't be made. Please try again." });
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Download className="h-4 w-4" aria-hidden />
      )}
      Download PDF
    </Button>
  );
}

function FileMenu() {
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const load = useResumeStore((s) => s.load);
  const reset = useResumeStore((s) => s.reset);
  const toast = useToast((s) => s.show);
  const item =
    "flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-slate-800 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none";
  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <IconButton
        label="More: import, export, sample, start over"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden />
      </IconButton>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Import a resume file"
        data-testid="import-input"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importFile(f);
          e.target.value = "";
        }}
      />
      {open ? (
        <>
          <div className="fixed inset-0 z-30" aria-hidden onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-1 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
          >
            <button
              role="menuitem"
              className={item}
              onClick={() => {
                setOpen(false);
                fileRef.current?.click();
              }}
            >
              <FileUp className="h-4 w-4" aria-hidden /> Import a resume file (.json)
            </button>
            <button role="menuitem" className={item} onClick={run(exportJson)}>
              <FileDown className="h-4 w-4" aria-hidden /> Export as a file (backup)
            </button>
            <button
              role="menuitem"
              className={item}
              onClick={run(() => {
                load(SAMPLES.junior);
                toast({
                  message: "Sample loaded. Your own resume is one Undo away.",
                  ...undoAction(),
                });
              })}
            >
              <Sparkles className="h-4 w-4" aria-hidden /> Replace with a sample resume
            </button>
            <button
              role="menuitem"
              className={`${item} text-red-700`}
              onClick={run(() => {
                reset();
                toast({ message: "Started over.", ...undoAction() });
              })}
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> Start over (clear everything)
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function TopBar() {
  const canUndo = useResumeStore((s) => s.past.length > 0);
  const canRedo = useResumeStore((s) => s.future.length > 0);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur sm:px-4">
      <Link href="/" className="mr-auto flex items-center gap-2 font-semibold text-slate-900">
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-sm font-bold text-white"
          aria-hidden
        >
          R
        </span>
        <span className="sr-only sm:not-sr-only">Resume Builder</span>
      </Link>
      <span
        className="hidden text-xs text-slate-500 md:inline"
        title="Your resume is saved automatically in this browser. Nothing is uploaded."
      >
        Saved in this browser
      </span>
      <IconButton label="Undo" onClick={undo} disabled={!canUndo}>
        <Undo2 className="h-4 w-4" aria-hidden />
      </IconButton>
      <IconButton label="Redo" onClick={redo} disabled={!canRedo}>
        <Redo2 className="h-4 w-4" aria-hidden />
      </IconButton>
      <FileMenu />
      {/* On phones the Download button lives in the bottom bar instead. */}
      <div className="hidden sm:block">
        <DownloadButton />
      </div>
    </header>
  );
}
