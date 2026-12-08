/**
 * Fit-to-N-pages: finds the smallest density level whose PDF fits the target page count.
 * Pure and testable: the caller supplies `pagesAt(density)` (which renders and counts).
 * Uses at most 2 + log2(MAX_DENSITY) renders (4 with MAX_DENSITY = 5); 2 when `hint` is still right.
 */
import { MAX_DENSITY } from "./metrics";

export type FitResult = {
  /** Density level to use. */
  density: number;
  /** Pages at that density. */
  pages: number;
  /** Page target, or null when fitting is off. */
  target: number | null;
  /** False when even the tightest readable layout needs more pages than the target. */
  fits: boolean;
};

export async function findDensity(
  pagesAt: (density: number) => Promise<number>,
  target: number | null,
  max = MAX_DENSITY,
  /** The level that fitted last time. While typing it usually still is the answer, which takes
   *  2 renders to confirm instead of up to 4. Callers should cache renders per level. */
  hint?: number,
): Promise<FitResult> {
  if (target !== null && hint !== undefined && hint > 0 && hint <= max) {
    const pHint = await pagesAt(hint);
    if (pHint <= target && (await pagesAt(hint - 1)) > target) {
      return { density: hint, pages: pHint, target, fits: true };
    }
  }
  const p0 = await pagesAt(0);
  if (target === null || p0 <= target) return { density: 0, pages: p0, target, fits: true };
  const pMax = await pagesAt(max);
  if (pMax > target) return { density: 0, pages: p0, target, fits: false };
  let lo = 0; // known not to fit
  let hi = max; // known to fit
  let pagesHi = pMax;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    const p = await pagesAt(mid);
    if (p <= target) {
      hi = mid;
      pagesHi = p;
    } else lo = mid;
  }
  return { density: hi, pages: pagesHi, target, fits: true };
}
