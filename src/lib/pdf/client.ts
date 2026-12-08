/**
 * One shared PDF build per resume version, used by both the preview and the Download button,
 * so a download never gets an older PDF than what's on screen (or than what was just typed).
 */
import type { Resume } from "@/lib/resume/schema";
import type { BuildResult } from "./pipeline";

let current: { resume: Resume; promise: Promise<BuildResult> } | null = null;

export function buildFor(resume: Resume): Promise<BuildResult> {
  if (current?.resume === resume) return current.promise;
  const promise = import("./pipeline").then((m) => m.buildPdf(resume));
  current = { resume, promise };
  // A failed build must not be cached.
  promise.catch(() => {
    if (current?.promise === promise) current = null;
  });
  return promise;
}
