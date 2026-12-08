"use client";
/** Actions shared by the top bar and the landing page. */
import { track } from "@vercel/analytics";
import { buildFor } from "@/lib/pdf/client";
import { downloadName, exportResume, importResume } from "@/lib/resume/io";
import { useResumeStore } from "@/lib/resume/store";
import { undoAction, useToast } from "@/lib/toast";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function downloadPdf(): Promise<void> {
  const resume = useResumeStore.getState().resume;
  const { bytes } = await buildFor(resume);
  save(new Blob([bytes.slice()], { type: "application/pdf" }), downloadName(resume, "pdf"));
  track("pdf_downloaded", { template: resume.meta.settings.template });
}

export function exportJson(): void {
  const resume = useResumeStore.getState().resume;
  save(
    new Blob([exportResume(resume)], { type: "application/json" }),
    downloadName(resume, "json"),
  );
}

/** Reads a chosen file into the editor (undoable). Returns false when it couldn't be read. */
export async function importFile(file: File): Promise<boolean> {
  const toast = useToast.getState().show;
  if (file.size > 2 * 1024 * 1024) {
    toast({ message: "That file is too large to be a resume file." });
    return false;
  }
  const result = importResume(await file.text());
  if (!result.ok) {
    toast({ message: result.error });
    return false;
  }
  useResumeStore.getState().load(result.resume);
  toast({
    message: ["Resume imported.", ...result.notes].join(" "),
    ...undoAction(),
  });
  return true;
}
