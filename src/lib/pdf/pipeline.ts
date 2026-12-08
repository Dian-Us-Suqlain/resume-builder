/** Browser-side PDF build: render, fit to the page target, and return the final bytes. */
import { findDensity, type FitResult } from "@/lib/layout/autofit";
import { registerFonts } from "./fonts";
import { countPages, renderPdf } from "./render";
import type { Resume } from "@/lib/resume/schema";

export type BuildResult = { bytes: Uint8Array; fit: FitResult; ms: number };

/** The density that fitted last time, so the next build (one more keystroke) starts there. */
let lastDensity = 0;

export async function buildPdf(resume: Resume): Promise<BuildResult> {
  const t0 = performance.now();
  registerFonts(new URL("/fonts", window.location.origin).href);
  const rendered = new Map<number, Uint8Array>();
  const at = async (d: number) => {
    let bytes = rendered.get(d);
    if (!bytes) {
      bytes = await renderPdf(resume, d);
      rendered.set(d, bytes);
    }
    return bytes;
  };
  const fp = resume.meta.settings.fitPages;
  const fit = await findDensity(
    async (d) => countPages(await at(d)),
    fp === "off" ? null : Number(fp),
    undefined,
    lastDensity,
  );
  lastDensity = fit.density;
  const bytes = await at(fit.density);
  return { bytes, fit, ms: Math.round(performance.now() - t0) };
}
